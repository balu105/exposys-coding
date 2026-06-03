package com.exposys.securecode.executor;

import com.exposys.securecode.dto.ExecutionResult;

public interface CodeExecutionService {
    ExecutionResult run(String language, String code, String stdin, Integer timeLimitMs, Integer memoryLimitMb);
}
