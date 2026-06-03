package com.exposys.securecode.repository;

import com.exposys.securecode.entity.Submission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SubmissionRepository extends JpaRepository<Submission, Long> {
	List<Submission> findTop100ByOrderByCreatedAtDesc();
	List<Submission> findByQuestionIdOrderByCreatedAtDesc(Long questionId);
	long countByQuestionId(Long questionId);
	List<Submission> findByUserIdOrderByCreatedAtDesc(Long userId);
}
