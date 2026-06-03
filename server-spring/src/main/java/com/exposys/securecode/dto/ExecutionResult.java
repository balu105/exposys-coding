package com.exposys.securecode.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExecutionResult {
    private String status;
    private String input;
    private String expectedOutput;
    private String yourOutput;
    private String executionTime;
    private String memoryUsed;
    private String error;
}
