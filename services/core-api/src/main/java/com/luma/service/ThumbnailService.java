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
        // Use a hash of the full path to avoid collisions
        String hash = Integer.toHexString(originalPath.toAbsolutePath().toString().hashCode());
        String thumbName = hash + "_" + fileName + ".jpg";
        Path thumbPath = cacheDir.resolve(thumbName);

        if (Files.exists(thumbPath)) {
            return thumbPath.toAbsolutePath().toString();
        }

        try {
            log.debug("🔨 Generating thumbnail for: {}", fileName);
            
            // Ensure we can read the file
            if (!Files.isReadable(originalPath)) {
                log.warn("⚠️ File not readable: {}", originalPath);
                return null;
            }

            Thumbnails.of(originalPath.toFile())
                    .size(256, 256)
                    .outputFormat("jpg")
                    .outputQuality(0.8) // Reduce size, increase speed
                    .toFile(thumbPath.toFile());
            
            return thumbPath.toAbsolutePath().toString();
        } catch (Exception e) {
            log.error("❌ Thumbnailator failed for {}: {}", fileName, e.getMessage());
            // If it fails, we try to create an empty file or mark it to avoid re-trying constantly
            return null;
        }
    }

    public Path getThumbnailPath(String absolutePath) {
        return Paths.get(absolutePath);
    }
}
