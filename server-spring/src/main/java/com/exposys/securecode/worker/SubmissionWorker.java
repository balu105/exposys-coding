package com.exposys.securecode.worker;

import com.exposys.securecode.entity.Question;
import com.exposys.securecode.entity.Submission;
import com.exposys.securecode.executor.CodeExecutionService;
import com.exposys.securecode.repository.QuestionRepository;
import com.exposys.securecode.repository.SubmissionRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.CommandLineRunner;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.TimeUnit;

@Component
public class SubmissionWorker implements CommandLineRunner {
    private final StringRedisTemplate redisTemplate;
    private final SubmissionRepository submissionRepository;
    private final QuestionRepository questionRepository;
    private final CodeExecutionService executor;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public SubmissionWorker(StringRedisTemplate redisTemplate, SubmissionRepository submissionRepository, QuestionRepository questionRepository, CodeExecutionService executor) {
        this.redisTemplate = redisTemplate;
        this.submissionRepository = submissionRepository;
        this.questionRepository = questionRepository;
        this.executor = executor;
    }

    @Override
    public void run(String... args) {
        // Start a thread that continuously listens for submission jobs
        Thread t = new Thread(this::processLoop, "submission-worker");
        t.setDaemon(true);
        t.start();
    }

    private void processLoop() {
        while (true) {
            try {
                // Block until a job is available (timeout 0 means block indefinitely)
                String jobJson = redisTemplate.opsForList().rightPop("submission:queue", 0, TimeUnit.SECONDS);
                if (jobJson == null) continue;

                Map<String, Object> job = objectMapper.readValue(jobJson, new TypeReference<>() {});
                Long submissionId = Long.valueOf(String.valueOf(job.get("submissionId")));

                Optional<Submission> sOpt = submissionRepository.findById(submissionId);
                if (sOpt.isEmpty()) continue;
                Submission s = sOpt.get();
                s.setStatus("RUNNING");
                s.setUpdatedAt(LocalDateTime.now());
                submissionRepository.save(s);

                // Load question and hidden test cases
                Optional<Question> qOpt = questionRepository.findById(s.getQuestionId());
                if (qOpt.isEmpty()) {
                    s.setStatus("FAILED");
                    submissionRepository.save(s);
                    continue;
                }
                Question q = qOpt.get();
                String hiddenJson = q.getHiddenTestCases();
                List<Map<String, String>> tests = objectMapper.readValue(hiddenJson == null ? "[]" : hiddenJson, new TypeReference<>() {});

                List<Map<String, Object>> results = new ArrayList<>();
                int passed = 0;
                int total = tests.size();

                for (Map<String, String> tc : tests) {
                    String input = tc.getOrDefault("input", "");
                    String expected = tc.getOrDefault("output", "");

                    // Execute code for each hidden test
                    var execRes = executor.run(s.getLanguage(), s.getCode(), input, q.getTimeLimitMs() == null ? 5000 : q.getTimeLimitMs(), q.getMemoryLimitMb() == null ? 256 : q.getMemoryLimitMb());

                    boolean passedCase = expected.trim().equals(execRes.getYourOutput() == null ? "" : execRes.getYourOutput().trim());
                    if (passedCase) passed++;

                    Map<String, Object> r = new HashMap<>();
                    r.put("input", "****");
                    r.put("expectedOutput", expected);
                    r.put("yourOutput", execRes.getYourOutput());
                    r.put("status", passedCase ? "Passed" : "Failed");
                    results.add(r);
                }

                s.setPassedCount(passed);
                s.setFailedCount(total - passed);
                s.setTotalCount(total);
                s.setResultsJson(objectMapper.writeValueAsString(results));
                s.setStatus("COMPLETED");
                s.setUpdatedAt(LocalDateTime.now());
                submissionRepository.save(s);
            } catch (Exception e) {
                try { Thread.sleep(1000); } catch (InterruptedException ignored) {}
            }
        }
    }
}
