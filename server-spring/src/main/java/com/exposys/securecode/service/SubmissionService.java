package com.exposys.securecode.service;

import com.exposys.securecode.dto.ExecutionResult;
import com.exposys.securecode.entity.Question;
import com.exposys.securecode.entity.Submission;
import com.exposys.securecode.executor.CodeExecutionService;
import com.exposys.securecode.repository.QuestionRepository;
import com.exposys.securecode.repository.SubmissionRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class SubmissionService {
    private final SubmissionRepository submissionRepository;
    private final QuestionRepository questionRepository;
    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public SubmissionService(SubmissionRepository submissionRepository, QuestionRepository questionRepository, StringRedisTemplate redisTemplate) {
        this.submissionRepository = submissionRepository;
        this.questionRepository = questionRepository;
        this.redisTemplate = redisTemplate;
    }

    public Submission createAndEnqueue(Long questionId, Long userId, String language, String code) throws Exception {
        Submission s = new Submission();
        s.setQuestionId(questionId);
        s.setUserId(userId);
        s.setLanguage(language);
        s.setCode(code);
        s.setStatus("PENDING");
        s.setCreatedAt(LocalDateTime.now());
        s.setUpdatedAt(LocalDateTime.now());
        s.setPassedCount(0);
        s.setFailedCount(0);
        s.setTotalCount(0);

        Submission saved = submissionRepository.save(s);

        // Enqueue job to Redis list
        Map<String, Object> job = new HashMap<>();
        job.put("submissionId", saved.getId());
        job.put("questionId", questionId);
        job.put("language", language);
        job.put("userId", userId);
        String jobJson = objectMapper.writeValueAsString(job);
        redisTemplate.opsForList().leftPush("submission:queue", jobJson);

        return saved;
    }

    public Optional<Submission> get(Long id) {
        return submissionRepository.findById(id);
    }

    public List<Submission> recent(int limit) {
        List<Submission> all = submissionRepository.findTop100ByOrderByCreatedAtDesc();
        if (limit <= 0 || limit >= all.size()) return all;
        return all.subList(0, Math.min(limit, all.size()));
    }

    public List<Submission> byQuestion(Long questionId) {
        return submissionRepository.findByQuestionIdOrderByCreatedAtDesc(questionId);
    }

    public List<Submission> recentForUser(Long userId, int limit) {
        if (userId == null) return List.of();
        List<Submission> all = submissionRepository.findByUserIdOrderByCreatedAtDesc(userId);
        if (limit <= 0 || limit >= all.size()) return all;
        return all.subList(0, Math.min(limit, all.size()));
    }

    public Map<String, Object> statsForQuestion(Long questionId) {
        long total = submissionRepository.countByQuestionId(questionId);
        List<Submission> list = submissionRepository.findByQuestionIdOrderByCreatedAtDesc(questionId);
        long passed = list.stream().filter(s -> s.getPassedCount() != null && s.getPassedCount() > 0 && s.getFailedCount() != null && s.getFailedCount() == 0).count();
        double avgPassRate = 0.0;
        if (!list.isEmpty()) {
            avgPassRate = list.stream().mapToDouble(s -> {
                int tot = s.getTotalCount() == null ? 0 : s.getTotalCount();
                int pass = s.getPassedCount() == null ? 0 : s.getPassedCount();
                return tot == 0 ? 0.0 : (double) pass / tot;
            }).average().orElse(0.0);
        }
        Map<String, Object> out = new HashMap<>();
        out.put("questionId", questionId);
        out.put("totalSubmissions", total);
        out.put("fullyPassedCount", passed);
        out.put("averagePassRate", avgPassRate);
        return out;
    }

    public Submission save(Submission s) {
        s.setUpdatedAt(LocalDateTime.now());
        return submissionRepository.save(s);
    }
}
