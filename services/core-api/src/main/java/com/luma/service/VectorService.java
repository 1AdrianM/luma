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

@Slf4j
@Service
public class VectorService {

    private static final String COLLECTION_NAME = "images";
    private static final int VECTOR_SIZE = 512; // CLIP ViT-B/32 size

    private QdrantClient client;

    @PostConstruct
    public void init() throws ExecutionException, InterruptedException {
        this.client = new QdrantClient(QdrantGrpcClient.newBuilder("localhost", 6334, false).build());
        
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

    public void upsertVector(String id, List<Float> vector, String path) {
        Points.PointStruct point = Points.PointStruct.newBuilder()
                .setId(Points.PointId.newBuilder().setUuid(id).build())
                .setVectors(Points.Vectors.newBuilder()
                        .setVector(Points.Vector.newBuilder()
                                .addAllData(vector)
                                .build())
                        .build())
                .putPayload("path", ValueFactory.value(path))
                .build();

        try {
            client.upsertAsync(COLLECTION_NAME, List.of(point)).get();
            log.debug("Upserted vector for point: {}", id);
        } catch (Exception e) {
            log.error("Failed to upsert vector to Qdrant", e);
        }
    }

    public List<Points.ScoredPoint> search(List<Float> queryVector, int limit) {
        try {
            return client.searchAsync(Points.SearchPoints.newBuilder()
                    .setCollectionName(COLLECTION_NAME)
                    .addAllVector(queryVector)
                    .setLimit(limit)
                    .setWithPayload(Points.WithPayloadSelector.newBuilder().setEnable(true).build())
                    .build()
            ).get();
        } catch (Exception e) {
            log.error("Failed to search in Qdrant", e);
            return List.of();
        }
    }

    public List<Points.ScoredPoint> findSimilar(String pointId, int limit, float threshold) {
        try {
            // Using recommend API to find points similar to an existing point ID
            return client.recommendAsync(Points.RecommendPoints.newBuilder()
                    .setCollectionName(COLLECTION_NAME)
                    .addPositive(Points.PointId.newBuilder().setUuid(pointId).build())
                    .setLimit(limit)
                    .setScoreThreshold(threshold)
                    .setWithPayload(Points.WithPayloadSelector.newBuilder().setEnable(true).build())
                    .build()
            ).get();
        } catch (Exception e) {
            log.error("Failed to find similar points in Qdrant using recommend API", e);
            return List.of();
        }
    }

    @PreDestroy
    public void shutdown() {
        if (client != null) {
            client.close();
        }
    }
}
