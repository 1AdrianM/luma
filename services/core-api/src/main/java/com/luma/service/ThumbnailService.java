package com.luma.service;

import net.coobird.thumbnailator.Thumbnails;
import org.springframework.stereotype.Service;
import lombok.extern.slf4j.Slf4j;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Slf4j
@Service
public class ThumbnailService {

    private final Path cacheDir = Paths.get(System.getProperty("user.home"), ".luma", "thumbnails");

    @PostConstruct
    public void init() throws IOException {
        if (!Files.exists(cacheDir)) {
            Files.createDirectories(cacheDir);
            log.info("Created thumbnail cache directory: {}", cacheDir);
        }
    }

    public String generateThumbnail(Path originalPath) {
        String fileName = originalPath.getFileName().toString();
        String hash = Integer.toHexString(originalPath.toAbsolutePath().toString().hashCode());
        Path thumbPath = cacheDir.resolve(hash + "_" + fileName);

        if (Files.exists(thumbPath)) {
            return thumbPath.toAbsolutePath().toString();
        }

        try {
            Thumbnails.of(originalPath.toFile())
                    .size(256, 256)
                    .outputFormat("jpg")
                    .toFile(thumbPath.toFile());
            
            log.debug("Generated thumbnail for: {}", originalPath);
            return thumbPath.toAbsolutePath().toString();
        } catch (IOException e) {
            log.error("Failed to generate thumbnail for: {}", originalPath, e);
            return null;
        }
    }

    public Path getThumbnailPath(String absolutePath) {
        return Paths.get(absolutePath);
    }
}
