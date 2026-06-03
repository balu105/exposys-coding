package com.exposys.securecode.controller;

import com.exposys.securecode.dto.ExecutionRequest;
import com.exposys.securecode.dto.ExecutionResult;
import com.exposys.securecode.service.QuestionService;
import com.exposys.securecode.executor.CodeExecutionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/code")
public class ExecutionController {
    private final QuestionService questionService;
    private final CodeExecutionService executor;

    public ExecutionController(QuestionService questionService, CodeExecutionService executor) {
        this.questionService = questionService;
        this.executor = executor;
    }

    @PostMapping("/run")
    public ResponseEntity<ExecutionResult> run(@RequestBody ExecutionRequest req) {
        var qOpt = questionService.getById(req.getQuestionId());
        String sampleInput = "";
        String sampleOutput = "";
        Integer timeLimit = 5000;
        Integer memoryLimit = 256;

        if (qOpt.isPresent()) {
            var q = qOpt.get();
            sampleInput = q.getSampleInput() == null ? "" : q.getSampleInput();
            sampleOutput = q.getSampleOutput() == null ? "" : q.getSampleOutput();
            timeLimit = q.getTimeLimitMs() == null ? timeLimit : q.getTimeLimitMs();
            memoryLimit = q.getMemoryLimitMb() == null ? memoryLimit : q.getMemoryLimitMb();
        }

        ExecutionResult res = executor.run(req.getLanguage(), req.getCode(), sampleInput, timeLimit, memoryLimit);

        // Map mock outputs to required response shape
        if (res.getError() != null && res.getStatus().toLowerCase().contains("compile")) {
            return ResponseEntity.ok(new ExecutionResult("Compilation Error", sampleInput, sampleOutput, "", "0ms", "0MB", res.getError()));
        }

        if (res.getError() != null && res.getStatus().toLowerCase().contains("runtime")) {
            return ResponseEntity.ok(new ExecutionResult("Runtime Error", sampleInput, sampleOutput, "", res.getExecutionTime(), res.getMemoryUsed(), res.getError()));
        }

        // Compare expected (sampleOutput) with yourOutput (res.yourOutput)
        String status = "Accepted";
        if (sampleOutput == null) sampleOutput = "";
        if (!sampleOutput.trim().equals(res.getYourOutput() == null ? "" : res.getYourOutput().trim())) {
            status = "Wrong Answer";
        }

        ExecutionResult out = new ExecutionResult(status, sampleInput, sampleOutput, res.getYourOutput(), res.getExecutionTime(), res.getMemoryUsed(), null);
        return ResponseEntity.ok(out);
    }
}
