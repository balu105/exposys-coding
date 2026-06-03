package com.exposys.securecode.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Table(name = "submissions")
@Data
public class Submission {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long questionId;
    private Long userId;
    private String language;

    @Column(columnDefinition = "LONGTEXT")
    private String code;

    private String status; // PENDING, RUNNING, COMPLETED, FAILED

    private Integer passedCount;
    private Integer failedCount;
    private Integer totalCount;

    @Column(columnDefinition = "LONGTEXT")
    private String resultsJson; // JSON of per-test results

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
