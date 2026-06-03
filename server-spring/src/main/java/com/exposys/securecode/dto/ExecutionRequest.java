package com.exposys.securecode.dto;

import lombok.Data;

@Data
public class ExecutionRequest {
    private Long questionId;
    private String language;
    private String code;
}
