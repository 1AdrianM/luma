package com.luma.api;

import com.luma.service.ThumbnailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Slf4j
@RestController
@RequestMapping("/api/media")
@RequiredArgsConstructor
public class MediaController {

    private final ThumbnailService thumbnailService;

    @GetMapping("/thumbnail")
    public Mono<ResponseEntity<Resource>> getThumbnail(@RequestParam String path) {
        log.info("📥 Request to serve thumbnail: {}", path);
        return Mono.fromCallable(() -> {
            try {
                Path thumbPath = Paths.get(path);
                if (!Files.exists(thumbPath)) {
                    log.warn("⚠️ Thumbnail not found on disk: {}", path);
                    return ResponseEntity.notFound().build();
                }

                Resource resource = new UrlResource(thumbPath.toUri());
                log.debug("✅ Serving thumbnail: {}", path);
                
                return ResponseEntity.ok()
                        .contentType(MediaType.IMAGE_JPEG)
                        .body(resource);
            } catch (MalformedURLException e) {
                log.error("❌ Invalid thumbnail path: {}", path, e);
                return ResponseEntity.notFound().build();
            }
        });
    }
}
