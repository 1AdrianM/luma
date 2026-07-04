package com.luma.api;

import com.luma.api.dto.SourceDto;
import com.luma.data.Metadata;
import com.luma.repository.MetadataRepository;
import com.luma.service.TrashService;
import com.luma.service.VectorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequestMapping("/api/library")
@RequiredArgsConstructor
public class LibraryController {

    private final MetadataRepository repository;
    private final TrashService trashService;
    private final VectorService vectorService;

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

    /**
     * Trash a single asset (the duplicate). Move the underlying file to
     * {@code ~/.luma/trash/}, drop the Qdrant point, and remove the metadata
     * row. Returns the trash entry name so the UI can offer a restore action.
     */
    @DeleteMapping("/assets/{id}")
    public Mono<ResponseEntity<Map<String, String>>> trashAsset(@PathVariable String id) {
        return Mono.fromCallable(() -> {
            Metadata m = repository.findById(id).orElse(null);
            if (m == null) {
                return ResponseEntity.<java.util.Map<String,String>>notFound().build();
            }
            try {
                String trashName = trashService.trash(m.getPath(), m.getId(), m.getFilename());
                // Best-effort vector removal; if Qdrant is down the row still leaves disk.
                try {
                    vectorService.deletePoint(id);
                } catch (com.luma.service.QdrantUnavailableException ignore) {
                    log.warn("Vector not deleted (Qdrant down): {}", id);
                }
                repository.deleteById(id);
                log.info("Trashed asset {} -> {}", id, trashName);
                return ResponseEntity.ok(Map.of(
                    "status", "trashed",
                    "id", id,
                    "trashName", trashName,
                    "originalPath", m.getPath()
                ));
            } catch (Exception e) {
                log.error("Failed to trash asset {}", id, e);
                return (ResponseEntity<Map<String, String>>) ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
            }
        });
    }

    /**
     * Restore a previously trashed asset. The metadata row is NOT recreated
     * automatically; a re-index of the source folder will pick it up again.
     */
    @PostMapping("/trash/{trashName}/restore")
    public Mono<ResponseEntity<Map<String, String>>> restoreAsset(
            @PathVariable String trashName,
            @RequestParam String originalPath) {
        return Mono.fromCallable(() -> {
            try {
                java.nio.file.Path dest = trashService.restore(trashName, originalPath);
                if (dest == null) {
                    return ResponseEntity.<java.util.Map<String,String>>notFound().build();
                }
                return ResponseEntity.ok(Map.of(
                    "status", "restored",
                    "trashName", trashName,
                    "path", dest.toString()
                ));
            } catch (Exception e) {
                log.error("Failed to restore trash entry {}", trashName, e);
                return (ResponseEntity<Map<String, String>>) ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
            }
        });
    }
}