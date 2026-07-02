package com.luma.api;

import com.luma.api.dto.DuplicateGroupDto;
import com.luma.data.Metadata;
import com.luma.repository.MetadataRepository;
import com.luma.service.VectorService;
import io.qdrant.client.grpc.Points;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequestMapping("/api/duplicates")
@RequiredArgsConstructor
public class DuplicateController {

    private final VectorService vectorService;
    private final MetadataRepository metadataRepository;

    @GetMapping
    public Flux<DuplicateGroupDto> findDuplicates(@RequestParam(defaultValue = "0.98") float threshold) {
        return Flux.defer(() -> {
            List<Metadata> all = metadataRepository.findAll();
            List<DuplicateGroupDto> groups = new ArrayList<>();
            Set<String> processedIds = new HashSet<>();

            for (Metadata m : all) {
                if (processedIds.contains(m.getId())) continue;

                // Find items very similar to this one (>98% match)
                List<Points.ScoredPoint> similar = vectorService.findSimilar(m.getId(), 5, threshold);
                
                // Exclude itself
                List<Points.ScoredPoint> actualDuplicates = similar.stream()
                        .filter(p -> !p.getId().getUuid().equals(m.getId()))
                        .collect(Collectors.toList());

                if (!actualDuplicates.isEmpty()) {
                    List<String> dupIds = actualDuplicates.stream()
                            .map(p -> p.getId().getUuid())
                            .collect(Collectors.toList());
                    
                    List<Metadata> dupMetadata = metadataRepository.findAllById(dupIds);
                    
                    groups.add(DuplicateGroupDto.builder()
                            .originalId(m.getId())
                            .duplicates(dupMetadata)
                            .similarityScore(actualDuplicates.get(0).getScore())
                            .build());
                    
                    processedIds.add(m.getId());
                    processedIds.addAll(dupIds);
                }
            }
            return Flux.fromIterable(groups);
        });
    }
}
