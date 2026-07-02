package com.luma.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.io.IOException;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

import static java.nio.file.StandardWatchEventKinds.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class FolderWatcherService {

    private static final Duration DEBOUNCE = Duration.ofMillis(500);

    private final FilesystemScanner scanner;
    private final ExecutorService watcherExecutor = Executors.newVirtualThreadPerTaskExecutor();
    private final ScheduledExecutorService debounceScheduler = Executors.newSingleThreadScheduledExecutor();
    private final Map<Path, WatchKey> watchedPaths = new ConcurrentHashMap<>();
    private final Map<Path, ScheduledFuture<?>> pendingTasks = new ConcurrentHashMap<>();
    private WatchService watchService;

    @PostConstruct
    public void init() throws IOException {
        this.watchService = FileSystems.getDefault().newWatchService();
        startWatcherThread();
    }

    public void watchFolder(String pathStr) {
        Path path = Paths.get(pathStr);
        if (watchedPaths.containsKey(path)) return;

        try {
            WatchKey key = path.register(watchService, ENTRY_CREATE, ENTRY_MODIFY);
            watchedPaths.put(path, key);
            log.info("🛰️ Now watching for changes in: {}", pathStr);
        } catch (IOException e) {
            log.error("Failed to register watcher for path: {}", pathStr, e);
        }
    }

    private void startWatcherThread() {
        watcherExecutor.submit(() -> {
            try {
                while (true) {
                    WatchKey key = watchService.take();
                    Path dir = (Path) key.watchable();

                    for (WatchEvent<?> event : key.pollEvents()) {
                        WatchEvent.Kind<?> kind = event.kind();
                        if (kind == OVERFLOW) continue;

                        Path name = (Path) event.context();
                        Path child = dir.resolve(name);

                        if (Files.isRegularFile(child)) {
                            scheduleDebounced(child);
                        }
                    }

                    if (!key.reset()) {
                        watchedPaths.remove(dir);
                        if (watchedPaths.isEmpty()) {
                            log.warn("All watch keys invalidated.");
                        }
                    }
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            } catch (Exception e) {
                log.error("Error in FolderWatcher loop", e);
            }
        });
    }

    /**
     * Collapse rapid ENTRY_CREATE + ENTRY_MODIFY bursts into a single process invocation
     * per path. Photos that finish writing in < 500ms would otherwise trigger two
     * scanner passes and re-trigger the non-unique path lookup.
     */
    private void scheduleDebounced(Path child) {
        ScheduledFuture<?> existing = pendingTasks.get(child);
        if (existing != null) {
            existing.cancel(false);
        }
        ScheduledFuture<?> future = debounceScheduler.schedule(() -> {
            pendingTasks.remove(child);
            processWatched(child);
        }, DEBOUNCE.toMillis(), TimeUnit.MILLISECONDS);
        pendingTasks.put(child, future);
    }

    private void processWatched(Path child) {
        try {
            BasicFileAttributes attrs = Files.readAttributes(child, BasicFileAttributes.class);
            scanner.processFile(child, attrs);
            log.info("🔔 Indexed watched file: {}", child);
        } catch (IOException e) {
            log.error("Failed to process watched file: {}", child, e);
        }
    }

    @PreDestroy
    public void shutdown() throws IOException {
        pendingTasks.values().forEach(f -> f.cancel(false));
        if (watchService != null) {
            watchService.close();
        }
        watcherExecutor.shutdown();
        debounceScheduler.shutdown();
    }
}