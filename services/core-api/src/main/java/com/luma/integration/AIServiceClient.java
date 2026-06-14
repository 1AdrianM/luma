package com.luma.integration;

import com.google.common.util.concurrent.ListenableFuture;
import com.luma.ai.grpc.AIServiceGrpc;
import com.luma.ai.grpc.EmbeddingResponse;
import com.luma.ai.grpc.ImageRequest;
import com.luma.ai.grpc.TextRequest;
import com.google.protobuf.ByteString;
import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.util.List;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;

@Service
public class AIServiceClient {

    private ManagedChannel channel;
    private AIServiceGrpc.AIServiceFutureStub futureStub;
    private final Executor grpcExecutor = Executors.newVirtualThreadPerTaskExecutor();

    @PostConstruct
    public void init() {
        this.channel = ManagedChannelBuilder.forAddress("localhost", 50051)
                .usePlaintext()
                .build();
        this.futureStub = AIServiceGrpc.newFutureStub(channel);
    }

    public Mono<List<Float>> getTextEmbedding(String text) {
        TextRequest request = TextRequest.newBuilder().setText(text).build();
        ListenableFuture<EmbeddingResponse> future = futureStub.getTextEmbedding(request);
        return Mono.fromFuture(toCompletableFuture(future))
                .map(EmbeddingResponse::getValuesList);
    }

    public Mono<List<Float>> getImageEmbedding(byte[] imageData, String filename) {
        ImageRequest request = ImageRequest.newBuilder()
                .setImageData(ByteString.copyFrom(imageData))
                .setFilename(filename)
                .build();
        ListenableFuture<EmbeddingResponse> future = futureStub.getImageEmbedding(request);
        return Mono.fromFuture(toCompletableFuture(future))
                .map(EmbeddingResponse::getValuesList);
    }

    private <T> java.util.concurrent.CompletableFuture<T> toCompletableFuture(ListenableFuture<T> listenableFuture) {
        java.util.concurrent.CompletableFuture<T> completableFuture = new java.util.concurrent.CompletableFuture<>();
        listenableFuture.addListener(() -> {
            try {
                completableFuture.complete(listenableFuture.get());
            } catch (Exception e) {
                completableFuture.completeExceptionally(e);
            }
        }, grpcExecutor);
        return completableFuture;
    }

    @PreDestroy
    public void shutdown() {
        if (channel != null) {
            channel.shutdown();
        }
    }
}
