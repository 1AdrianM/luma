package com.luma.repository;

import com.luma.data.Metadata;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MetadataRepository extends JpaRepository<Metadata, String> {
    List<Metadata> findByPathOrderByModifiedAtDesc(String path);

    default Optional<Metadata> findLatestByPath(String path) {
        List<Metadata> rows = findByPathOrderByModifiedAtDesc(path);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }
}