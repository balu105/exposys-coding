package com.exposys.securecode.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class QuestionDto {
    private Long id;
    private String title;
    private String slug;
    private String description;
    private String constraints;
    private String inputFormat;
    private String outputFormat;
    private String sampleInput;
    private String sampleOutput;
    private String explanation;
    private Map<String, String> starterCode; // parsed JSON map
    private String difficulty;
    private String tags; // JSON string
    private Integer timeLimitMs;
    private Integer memoryLimitMb;
}
