CREATE TABLE IF NOT EXISTS metadata (
    id VARCHAR(36) PRIMARY KEY,
    path TEXT NOT NULL UNIQUE,
    filename TEXT NOT NULL,
    extension TEXT NOT NULL,
    size BIGINT NOT NULL,
    created_at TIMESTAMP,
    modified_at TIMESTAMP,
    width INTEGER,
    height INTEGER,
    thumbnail_path TEXT
);
