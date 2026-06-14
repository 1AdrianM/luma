package com.luma.data;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "metadata")
public class Metadata {
    @Id
    private String id;
    private String path;
    private String filename;
    private String extension;
    private long size;
    private LocalDateTime createdAt;
    private LocalDateTime modifiedAt;
    private Integer width;
    private Integer height;
    private String thumbnailPath;

    @Transient
    private Double confidence;
}
