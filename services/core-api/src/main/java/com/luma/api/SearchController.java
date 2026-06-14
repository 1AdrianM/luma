package com.luma.api;

import com.luma.data.Metadata;
import com.luma.integration.AIServiceClient;
import com.luma.repository.MetadataRepository;
import com.luma.service.VectorService;
import io.qdrant.client.grpc.Points;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class SearchController {

    private final AIServiceClient aiClient;
    private final VectorService vectorService;
    private final MetadataRepository metadataRepository;

    @GetMapping
    public Flux<Metadata> search(@RequestParam String query, @RequestParam(defaultValue = "20") int limit) {
        log.info("🔍 Received semantic search query: '{}'", query);
        return aiClient.getTextEmbedding(query)
                .flatMapMany(vector -> {
                    log.debug("📡 Querying Qdrant with semantic vector...");
                    List<Points.ScoredPoint> results = vectorService.search(vector, limit);
                    log.info("🎯 Qdrant returned {} potential matches", results.size());
                    
                    if (results.isEmpty()) return Flux.empty();

                    // Extract IDs and scores from Qdrant results
                    Map<String, Double> scores = results.stream()
                            .collect(Collectors.toMap(
                                p -> p.getId().getUuid(),
                                p -> (double) p.getScore(),
                                (s1, s2) -> s1 
                            ));
                    
                    List<String> ids = results.stream()
                            .map(p -> p.getId().getUuid())
                            .collect(Collectors.toList());

                    // Fetch metadata from SQLite
                    List<Metadata> metadataList = metadataRepository.findAllById(ids);
                    
                    // Map by ID for quick lookup and attach confidence
                    Map<String, Metadata> metadataMap = metadataList.stream()
                            .peek(m -> m.setConfidence(scores.getOrDefault(m.getId(), 0.0)))
                            .collect(Collectors.toMap(Metadata::getId, m -> m));
                    
                    // Emit in the order of Qdrant results
                    return Flux.fromIterable(ids)
                            .flatMap(id -> {
                                Metadata m = metadataMap.get(id);
                                if (m != null) {
                                    return Mono.just(m);
                                } else {
                                    log.warn("⚠️ Metadata not found in SQLite for Qdrant ID: {}", id);
                                    return Mono.empty();
                                }
                            })
                            .cast(Metadata.class)
                            .doOnNext(m -> log.debug("📎 Match found: {} (Score: {})", m.getFilename(), m.getConfidence()));
                });
    }
}
