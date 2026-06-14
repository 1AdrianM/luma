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
                            try {
                                String absolutePath = file.toAbsolutePath().toString();
                                var existing = repository.findFirstByPath(absolutePath);

                                // Check if we should re-process
                                LocalDateTime lastModified = LocalDateTime.ofInstant(attrs.lastModifiedTime().toInstant(), ZoneId.systemDefault());
                                
                                if (existing.isPresent() && !isModified(existing.get(), attrs, lastModified)) {
                                    log.debug("Skipping unchanged file: {}", file);
                                    sink.emitNext(existing.get(), Sinks.EmitFailureHandler.FAIL_FAST);
                                    return FileVisitResult.CONTINUE;
                                }

                                String thumbPath = thumbnailService.generateThumbnail(file);
                                Metadata metadata = saveOrUpdateMetadata(file, attrs, thumbPath, existing.orElse(null));
                                
                                if (metadata != null) {
                                    sink.emitNext(metadata, Sinks.EmitFailureHandler.FAIL_FAST);
                                    processAI(file, metadata.getId());
                                }
                            } catch (Exception e) {
                                log.error("Failed to process file: {}", file, e);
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

    private boolean isModified(Metadata existing, BasicFileAttributes attrs, LocalDateTime currentModified) {
        // Safe check: size or modified date change means we re-process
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
