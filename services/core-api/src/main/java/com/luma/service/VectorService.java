package com.luma.service;

import io.qdrant.client.QdrantClient;
import io.qdrant.client.QdrantGrpcClient;
import io.qdrant.client.ValueFactory;
import io.qdrant.client.grpc.Collections;
import io.qdrant.client.grpc.Collections.Distance;
import io.qdrant.client.grpc.Collections.VectorParams;
import io.qdrant.client.grpc.Points;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Service
public class VectorService {

    private static final String COLLECTION_NAME = "images";
    private static final int VECTOR_SIZE = 512; // CLIP ViT-B/32 size
    private static final String HOST = "localhost";
    private static final int PORT = 6334;
    private static final long RECONNECT_DELAY_SECONDS = 5;

    private volatile QdrantClient client;
    private final AtomicBoolean collectionReady = new AtomicBoolean(false);
    private final AtomicBoolean shutdownRequested = new AtomicBoolean(false);
    private ScheduledExecutorService reconnectExecutor;

    @PostConstruct
    public void init() {
        // Defer connection so a missing Qdrant at startup does not abort the
        // Spring context. A background task keeps retrying until it succeeds.
        reconnectExecutor = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "qdrant-reconnect");
            t.setDaemon(true);
            return t;
        });
        reconnectExecutor.scheduleWithFixedDelay(this::tryConnect, 0, RECONNECT_DELAY_SECONDS, TimeUnit.SECONDS);
        log.info("VectorService scheduled background connect to Qdrant {}:{} (every {}s)", HOST, PORT, RECONNECT_DELAY_SECONDS);
    }

    private synchronized void tryConnect() {
        if (shutdownRequested.get() || isAlive()) return;
        try {
            QdrantClient candidate = new QdrantClient(QdrantGrpcClient.newBuilder(HOST, PORT, false).build());
            candidate.listCollectionsAsync().get(); // ping
            this.client = candidate;
            ensureCollection();
            if (collectionReady.compareAndSet(false, true)) {
                log.info("🛰️ Connected to Qdrant at {}:{} and collection '{}' is ready", HOST, PORT, COLLECTION_NAME);
            } else {
                log.debug("Reconnected to Qdrant at {}:{}", HOST, PORT);
            }
        } catch (Exception e) {
            log.warn("Qdrant not reachable at {}:{} — retrying in {}s ({}: {})", HOST, PORT, RECONNECT_DELAY_SECONDS,
                    e.getClass().getSimpleName(), e.getMessage());
        }
    }

    private boolean isAlive() {
        if (client == null) return false;
        try {
            client.listCollectionsAsync().get();
            return true;
        } catch (Exception e) {
            // channel may be stale; drop the client so tryConnect rebuilds it
            safeClose(client);
            this.client = null;
            this.collectionReady.set(false);
            return false;
        }
    }

    private void ensureCollection() throws ExecutionException, InterruptedException {
        List<String> collections = client.listCollectionsAsync().get();
        if (!collections.contains(COLLECTION_NAME)) {
            log.info("Creating Qdrant collection: {}", COLLECTION_NAME);
            client.createCollectionAsync(COLLECTION_NAME,
                VectorParams.newBuilder()
                    .setDistance(Distance.Cosine)
                    .setSize(VECTOR_SIZE)
                    .build()
            ).get();
        }
    }

    private QdrantClient requireClient() {
        QdrantClient c = this.client;
        if (c == null || !collectionReady.get()) {
            // try a synchronous reconnect attempt on demand
            tryConnect();
            c = this.client;
        }
        if (c == null || !collectionReady.get()) {
            throw new QdrantUnavailableException("Qdrant is not reachable at " + HOST + ":" + PORT);
        }
        return c;
    }

    public void upsertVector(String id, List<Float> vector, String path) {
        try {
            QdrantClient c = requireClient();
            Points.PointStruct point = Points.PointStruct.newBuilder()
                    .setId(Points.PointId.newBuilder().setUuid(id).build())
                    .setVectors(Points.Vectors.newBuilder()
                            .setVector(Points.Vector.newBuilder()
                                    .addAllData(vector)
                                    .build())
                            .build())
                    .putPayload("path", ValueFactory.value(path))
                    .build();

            c.upsertAsync(COLLECTION_NAME, List.of(point)).get();
            log.debug("Upserted vector for point: {}", id);
        } catch (QdrantUnavailableException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to upsert vector to Qdrant", e);
        }
    }

    public List<Points.ScoredPoint> search(List<Float> queryVector, int limit) {
        try {
            QdrantClient c = requireClient();
            return c.searchAsync(Points.SearchPoints.newBuilder()
                    .setCollectionName(COLLECTION_NAME)
                    .addAllVector(queryVector)
                    .setLimit(limit)
                    .setWithPayload(Points.WithPayloadSelector.newBuilder().setEnable(true).build())
                    .build()
            ).get();
        } catch (QdrantUnavailableException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to search in Qdrant", e);
            return List.of();
        }
    }

    public List<Points.ScoredPoint> findSimilar(String pointId, int limit, float threshold) {
        try {
            QdrantClient c = requireClient();
            return c.recommendAsync(Points.RecommendPoints.newBuilder()
                    .setCollectionName(COLLECTION_NAME)
                    .addPositive(Points.PointId.newBuilder().setUuid(pointId).build())
                    .setLimit(limit)
                    .setScoreThreshold(threshold)
                    .setWithPayload(Points.WithPayloadSelector.newBuilder().setEnable(true).build())
                    .build()
            ).get();
        } catch (QdrantUnavailableException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to find similar points in Qdrant using recommend API", e);
            return List.of();
        }
    }

    /**
     * Remove a single point from the collection. Safe no-op if Qdrant is down:
     * a soft failure is preferable to losing index consistency once the file
     * has already been trashed and the metadata row deleted.
     */
    public void deletePoint(String pointId) {
        try {
            QdrantClient c = requireClient();
            c.deleteAsync(COLLECTION_NAME,
                    List.of(Points.PointId.newBuilder().setUuid(pointId).build())
            ).get();
            log.debug("Deleted point {} from Qdrant", pointId);
        } catch (QdrantUnavailableException e) {
            log.warn("Qdrant unavailable, leaving point in collection: {}", pointId);
            throw e;
        } catch (Exception e) {
            log.error("Failed to delete point {} from Qdrant", pointId, e);
        }
    }

    @PreDestroy
    public void shutdown() {
        shutdownRequested.set(true);
        if (reconnectExecutor != null) {
            reconnectExecutor.shutdownNow();
        }
        safeClose(client);
    }

    private void safeClose(QdrantClient c) {
        if (c != null) {
            try { c.close(); } catch (Exception ignored) {}
        }
    }
}