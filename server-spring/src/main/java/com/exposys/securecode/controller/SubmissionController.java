package com.exposys.securecode.controller;

import com.exposys.securecode.dto.ExecutionRequest;
import com.exposys.securecode.dto.SubmitResponse;
import com.exposys.securecode.entity.Submission;
import com.exposys.securecode.service.SubmissionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/code")
public class SubmissionController {
    private final SubmissionService submissionService;

    public SubmissionController(SubmissionService submissionService) {
        this.submissionService = submissionService;
    }

    @PostMapping("/submit")
    public ResponseEntity<SubmitResponse> submit(@RequestBody ExecutionRequest req) throws Exception {
        // Extract userId from security context (mock Bearer token contains user id)
        String principal = null;
        if (org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication() != null) {
            Object p = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getPrincipal();
            principal = p == null ? null : String.valueOf(p);
        }
        Long userId = null;
        try { if (principal != null) userId = Long.valueOf(principal); } catch (NumberFormatException ignored) {}

        Submission s = submissionService.createAndEnqueue(req.getQuestionId(), userId, req.getLanguage(), req.getCode());
        return ResponseEntity.ok(new SubmitResponse(s.getId(), s.getStatus()));
    }

    @GetMapping("/submission/{id}")
    public ResponseEntity<?> getSubmission(@PathVariable Long id) {
        return submissionService.get(id).map(s -> {
            // enforce owner-only access
            String principal = null;
            if (org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication() != null) {
                Object p = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getPrincipal();
                principal = p == null ? null : String.valueOf(p);
            }
            Long userId = null;
            try { if (principal != null) userId = Long.valueOf(principal); } catch (NumberFormatException ignored) {}

            if (s.getUserId() != null && userId != null && !s.getUserId().equals(userId)) {
                return ResponseEntity.status(403).build();
            }
            return ResponseEntity.ok(s);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/submissions")
    public ResponseEntity<?> recentSubmissions(@RequestParam(required = false, defaultValue = "50") int limit) {
        // return submissions belonging to the authenticated user
        String principal = null;
        if (org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication() != null) {
            Object p = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getPrincipal();
            principal = p == null ? null : String.valueOf(p);
        }
        Long userId = null;
        try { if (principal != null) userId = Long.valueOf(principal); } catch (NumberFormatException ignored) {}

        return ResponseEntity.ok(submissionService.recentForUser(userId, limit));
    }

    @GetMapping("/submissions/question/{questionId}")
    public ResponseEntity<?> submissionsByQuestion(@PathVariable Long questionId) {
        // keep this open but authenticated; in future restrict to admins
        return ResponseEntity.ok(submissionService.byQuestion(questionId));
    }

    @GetMapping("/stats/question/{questionId}")
    public ResponseEntity<?> statsForQuestion(@PathVariable Long questionId) {
        return ResponseEntity.ok(submissionService.statsForQuestion(questionId));
    }
}
