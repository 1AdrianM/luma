package com.luma.repository;

import com.luma.data.Metadata;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface MetadataRepository extends JpaRepository<Metadata, String> {
    Optional<Metadata> findFirstByPath(String path);
}
