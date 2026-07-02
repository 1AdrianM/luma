package com.luma.api;

import com.luma.api.dto.IndexRequest;
import com.luma.data.Metadata;
import com.luma.service.FilesystemScanner;
import com.luma.service.FolderWatcherService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

@Slf4j
@RestController
@RequestMapping("/api/index")
@RequiredArgsConstructor
public class IndexingController {

    private final FilesystemScanner scanner;
    private final FolderWatcherService watcherService;

    @PostMapping(value = "/start", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<Metadata> startIndexing(@RequestBody IndexRequest request) {
        log.info("🚀 Starting indexing for path: {}", request.getPath());

        // Register for real-time changes
        watcherService.watchFolder(request.getPath());

        return scanner.scanDirectory(request.getPath())
                .doOnNext(metadata -> log.debug("📡 Emitting discovered file: {}", metadata.getFilename()))
                .doOnComplete(() -> log.info("🏁 Indexing stream completed for: {}", request.getPath()))
                .doOnError(e -> log.error("❌ Error in indexing stream: {}", e.getMessage()));
    }
}
