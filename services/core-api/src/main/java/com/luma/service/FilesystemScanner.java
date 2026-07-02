package com.luma.service;

import com.luma.data.Metadata;
import com.luma.integration.AIServiceClient;
import com.luma.repository.MetadataRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Sinks;

import java.io.IOException;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Slf4j
@Service
@RequiredArgsConstructor
public class FilesystemScanner {

    private final MetadataRepository repository;
    private final ThumbnailService thumbnailService;
    private final AIServiceClient aiClient;
    private final VectorService vectorService;
    private final ExecutorService virtualThreadExecutor = Executors.newVirtualThreadPerTaskExecutor();
    private final Set<String> SUPPORTED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");

    public Flux<Metadata> scanDirectory(String rootPath) {
        Sinks.Many<Metadata> sink = Sinks.many().unicast().onBackpressureBuffer();

        virtualThreadExecutor.submit(() -> {
            try {
                Path start = Paths.get(rootPath);
                if (!Files.exists(start)) {
                    sink.emitError(new IllegalArgumentException("Path does not exist: " + rootPath), Sinks.EmitFailureHandler.FAIL_FAST);
                    return;
                }

                Files.walkFileTree(start, new SimpleFileVisitor<>() {
                    @Override
                    public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) {
                        if (isSupported(file)) {
                            Metadata metadata = processFile(file, attrs);
                            if (metadata != null) {
                                sink.emitNext(metadata, Sinks.EmitFailureHandler.FAIL_FAST);
                            }
                        }
                        return FileVisitResult.CONTINUE;
                    }

                    @Override
                    public FileVisitResult visitFileFailed(Path file, IOException exc) {
                        log.warn("Failed to access file: {} - {}", file, exc.getMessage());
                        return FileVisitResult.CONTINUE;
                    }
                });
                
                sink.emitComplete(Sinks.EmitFailureHandler.FAIL_FAST);
                log.info("Finished scanning directory: {}", rootPath);
                
            } catch (IOException e) {
                log.error("Error during filesystem traversal", e);
                sink.emitError(e, Sinks.EmitFailureHandler.FAIL_FAST);
            }
        });

        return sink.asFlux();
    }

    public Metadata processFile(Path file, BasicFileAttributes attrs) {
        try {
            String absolutePath = file.toAbsolutePath().toString();
            var existing = repository.findLatestByPath(absolutePath);

            // Check if we should re-process
            LocalDateTime lastModified = LocalDateTime.ofInstant(attrs.lastModifiedTime().toInstant(), ZoneId.systemDefault());

            if (existing.isPresent() && !isModified(existing.get(), attrs, lastModified)) {
                return existing.get();
            }

            // If duplicates existed from earlier runs, delete the stale rows so the UNIQUE
            // constraint surface is restored before re-inserting the canonical copy.
            if (existing.isPresent()) {
                repository.findByPathOrderByModifiedAtDesc(absolutePath).stream()
                        .skip(1)
                        .forEach(repository::delete);
            }

            String thumbPath = thumbnailService.generateThumbnail(file);
            Metadata metadata = saveOrUpdateMetadata(file, attrs, thumbPath, existing.orElse(null));

            if (metadata != null) {
                processAI(file, metadata.getId());
            }
            return metadata;
        } catch (Exception e) {
            log.error("Failed to process file: {}", file, e);
            return null;
        }
    }

    private boolean isModified(Metadata existing, BasicFileAttributes attrs, LocalDateTime currentModified) {
        return existing.getSize() != attrs.size() || 
               !existing.getModifiedAt().isEqual(currentModified);
    }

    private void processAI(Path file, String id) {
        try {
            byte[] bytes = Files.readAllBytes(file);
            aiClient.getImageEmbedding(bytes, file.getFileName().toString())
                    .subscribe(vector -> {
                        vectorService.upsertVector(id, vector, file.toAbsolutePath().toString());
                        log.info("Indexed semantic vector for: {}", file.getFileName());
                    });
        } catch (IOException e) {
            log.error("Failed to read bytes for AI processing: {}", file, e);
        }
    }

    private Metadata saveOrUpdateMetadata(Path file, BasicFileAttributes attrs, String thumbPath, Metadata existing) {
        try {
            Metadata.MetadataBuilder builder = Metadata.builder()
                    .id(existing != null ? existing.getId() : UUID.randomUUID().toString())
                    .path(file.toAbsolutePath().toString())
                    .filename(file.getFileName().toString())
                    .extension(getFileExtension(file))
                    .size(attrs.size())
                    .thumbnailPath(thumbPath)
                    .createdAt(LocalDateTime.ofInstant(attrs.creationTime().toInstant(), ZoneId.systemDefault()))
                    .modifiedAt(LocalDateTime.ofInstant(attrs.lastModifiedTime().toInstant(), ZoneId.systemDefault()));
            
            Metadata saved = repository.save(builder.build());
            log.debug("{} metadata for: {}", existing != null ? "Updated" : "Saved", file);
            return saved;
        } catch (Exception e) {
            log.error("Failed to save metadata for file: {}", file, e);
            return null;
        }
    }

    private boolean isSupported(Path file) {
        String name = file.getFileName().toString().toLowerCase();
        return SUPPORTED_EXTENSIONS.stream().anyMatch(name::endsWith);
    }

    private String getFileExtension(Path file) {
        String name = file.getFileName().toString();
        int lastDot = name.lastIndexOf('.');
        return lastDot > 0 ? name.substring(lastDot + 1) : "";
    }
}
