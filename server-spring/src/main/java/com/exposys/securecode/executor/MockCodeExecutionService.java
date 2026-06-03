package com.exposys.securecode.executor;

import com.exposys.securecode.dto.ExecutionResult;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

/**
 * Mock executor for initial scaffolding.
 * Real Docker sandbox will be implemented in executor/docker package.
 */
@Service
public class MockCodeExecutionService implements CodeExecutionService {
    @Override
    public ExecutionResult run(String language, String code, String stdin, Integer timeLimitMs, Integer memoryLimitMb) {
        // Very simple mock: pretend execution succeeds and echoes expected input if code contains 'print' or 'console.log'
        Instant start = Instant.now();
        String yourOutput = "";
        String error = null;

        try {
            if (code == null || code.trim().isEmpty()) {
                error = "No code provided";
                return new ExecutionResult("Compilation Error", stdin, "", "", "0ms", "0MB", error);
            }

            // Heuristic mock: if sample input present, return it trimmed; otherwise echo nothing
            yourOutput = stdin == null ? "" : stdin.trim();

            // Simulate tiny execution time
            Thread.sleep(20);
        } catch (InterruptedException e) {
            error = e.getMessage();
        }

        String time = Duration.between(start, Instant.now()).toMillis() + "ms";
        String memory = "16MB";

        return new ExecutionResult("Accepted", stdin == null ? "" : stdin, stdin == null ? "" : stdin, yourOutput, time, memory, null);
    }
}
