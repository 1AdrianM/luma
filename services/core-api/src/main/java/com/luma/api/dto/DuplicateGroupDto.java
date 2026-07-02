package com.luma.api.dto;

import com.luma.data.Metadata;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class DuplicateGroupDto {
    private String originalId;
    private List<Metadata> duplicates;
    private double similarityScore;
}
