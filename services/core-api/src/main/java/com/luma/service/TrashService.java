package com.luma.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.stream.Stream;

/**
 * Moves files into {@code ~/.luma/trash/} instead of deleting them, so the
 * user always retains manual control over the disk. The trash directory is
 * the Luma-internal soft-delete staging area: nothing leaves the user's
 * machine, and any file can be restored (by name) or recovered manually
 * from the filesystem.
 *
 * Naming convention inside the trash: {@code <id>__<original-filename>}
 */
@Slf4j
@Service
public class TrashService {

    private static final String TRASH_DIR_NAME = ".luma/trash";

    private Path trashDir;

    @PostConstruct
    public void init() throws IOException {
        this.trashDir = Paths.get(System.getProperty("user.home"), TRASH_DIR_NAME.split("/"));
        if (!Files.exists(trashDir)) {
            Files.createDirectories(trashDir);
            log.info("Created trash directory: {}", trashDir);
        }
    }

    /**
     * Move the file backing a metadata asset into the Luma trash. The original
     * path on disk is left empty, allowing a later index run to drop the row
     * naturally if not restored first.
     *
     * @return the trash name (basename) so callers can offer a restore action.
     */
    public String trash(String sourcePath, String id, String filename) throws IOException {
        Path source = Paths.get(sourcePath);
        if (!Files.exists(source)) {
            throw new IOException("Source file does not exist: " + sourcePath);
        }
        String safeId = id == null ? "unknown" : id;
        String trashName = safeId + "__" + (filename == null ? source.getFileName().toString() : filename);
        // disambiguate if an entry already exists in the trash
        Path target = trashDir.resolve(trashName);
        int suffix = 1;
        while (Files.exists(target)) {
            target = trashDir.resolve(safeId + "__" + suffix + "_" + trashName.substring(safeId.length() + 2));
            suffix++;
        }
        Files.move(source, target, StandardCopyOption.ATOMIC_MOVE);
        log.info("🗑️ Trashed {} -> {}", sourcePath, target);
        return target.getFileName().toString();
    }

    /**
     * Restore a previously trashed asset back to its location. Returns the
     * destination path on success, or null if the trash entry is missing.
     */
    public Path restore(String trashName, String originalPath) throws IOException {
        Path trashEntry = trashDir.resolve(trashName);
        if (!Files.exists(trashEntry)) {
            log.warn("Trash entry not found: {}", trashEntry);
            return null;
        }
        Path destination = Paths.get(originalPath);
        Path parent = destination.getParent();
        if (parent != null && !Files.exists(parent)) {
            Files.createDirectories(parent);
        }
        Files.move(trashEntry, destination, StandardCopyOption.ATOMIC_MOVE);
        log.info("♻️ Restored {} -> {}", trashEntry, destination);
        return destination;
    }

    public Path listTrashEntry(String trashName) {
        Path p = trashDir.resolve(trashName);
        return Files.exists(p) ? p : null;
    }

    public Stream<Path> listTrash() throws IOException {
        return Files.list(trashDir);
    }
}