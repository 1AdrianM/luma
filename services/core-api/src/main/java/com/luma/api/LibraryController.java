package com.luma.api;

import com.luma.api.dto.SourceDto;
import com.luma.data.Metadata;
import com.luma.repository.MetadataRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/library")
@RequiredArgsConstructor
public class LibraryController {

    private final MetadataRepository repository;

    @GetMapping("/sources")
    public Mono<List<SourceDto>> getSources() {
        return Mono.fromCallable(() -> {
            List<Metadata> all = repository.findAll();
            
            // Group by parent directory to simulate "Sources"
            Map<String, List<Metadata>> grouped = all.stream()
                .collect(Collectors.groupingBy(m -> {
                    try {
                        return Paths.get(m.getPath()).getParent().toString();
                    } catch (Exception e) {
                        return "Unknown";
                    }
                }));

            return grouped.entrySet().stream()
                .map(entry -> SourceDto.builder()
                    .path(entry.getKey())
                    .name(Paths.get(entry.getKey()).getFileName().toString())
                    .assetCount(entry.getValue().size())
                    .lastScan("Recent")
                    .build())
                .collect(Collectors.toList());
        });
    }

    @GetMapping("/assets")
    public Flux<Metadata> getAllAssets(@RequestParam(defaultValue = "0") int page, 
                                      @RequestParam(defaultValue = "50") int size) {
        return Mono.fromCallable(() -> repository.findAll(
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))
            ).getContent())
            .flatMapMany(Flux::fromIterable);
    }
}
