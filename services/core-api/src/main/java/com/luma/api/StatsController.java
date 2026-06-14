package com.luma.api;

import com.luma.repository.MetadataRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/stats")
@RequiredArgsConstructor
public class StatsController {

    private final MetadataRepository repository;

    @GetMapping
    public Mono<Map<String, Object>> getStats() {
        return Mono.fromCallable(() -> {
            long count = repository.count();
            // In a real app, we would query unique parent directories
            return Map.of(
                "totalImages", count,
                "totalFolders", 1, // Simplified for MVP
                "lastScan", "Recently"
            );
        });
    }
}
