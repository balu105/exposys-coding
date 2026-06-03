package com.exposys.securecode.service;

import com.exposys.securecode.dto.QuestionDto;
import com.exposys.securecode.entity.Question;
import com.exposys.securecode.repository.QuestionRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class QuestionService {
    private final QuestionRepository repo;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public QuestionService(QuestionRepository repo) {
        this.repo = repo;
    }

    public List<QuestionDto> getAll() {
        return repo.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    public Optional<QuestionDto> getById(Long id) {
        return repo.findById(id).map(this::toDto);
    }

    public QuestionDto create(QuestionDto dto) throws Exception {
        Question q = fromDto(dto);
        Question saved = repo.save(q);
        return toDto(saved);
    }

    public Optional<QuestionDto> update(Long id, QuestionDto dto) throws Exception {
        return repo.findById(id).map(existing -> {
            existing.setTitle(dto.getTitle());
            existing.setSlug(dto.getSlug());
            existing.setDescription(dto.getDescription());
            existing.setConstraints(dto.getConstraints());
            existing.setInputFormat(dto.getInputFormat());
            existing.setOutputFormat(dto.getOutputFormat());
            existing.setSampleInput(dto.getSampleInput());
            existing.setSampleOutput(dto.getSampleOutput());
            existing.setExplanation(dto.getExplanation());
            try {
                existing.setStarterCode(objectMapper.writeValueAsString(dto.getStarterCode()));
            } catch (Exception e) {
                existing.setStarterCode(null);
            }
            existing.setDifficulty(dto.getDifficulty());
            existing.setTags(dto.getTags());
            existing.setTimeLimitMs(dto.getTimeLimitMs());
            existing.setMemoryLimitMb(dto.getMemoryLimitMb());
            return toDto(repo.save(existing));
        });
    }

    public void delete(Long id) {
        repo.deleteById(id);
    }

    private QuestionDto toDto(Question q) {
        Map<String, String> starter = null;
        try {
            if (q.getStarterCode() != null) {
                starter = objectMapper.readValue(q.getStarterCode(), new TypeReference<>() {});
            }
        } catch (Exception ignored) {}

        return new QuestionDto(
                q.getId(), q.getTitle(), q.getSlug(), q.getDescription(), q.getConstraints(),
                q.getInputFormat(), q.getOutputFormat(), q.getSampleInput(), q.getSampleOutput(),
                q.getExplanation(), starter, q.getDifficulty(), q.getTags(), q.getTimeLimitMs(), q.getMemoryLimitMb()
        );
    }

    private Question fromDto(QuestionDto dto) throws Exception {
        Question q = new Question();
        q.setTitle(dto.getTitle());
        q.setSlug(dto.getSlug());
        q.setDescription(dto.getDescription());
        q.setConstraints(dto.getConstraints());
        q.setInputFormat(dto.getInputFormat());
        q.setOutputFormat(dto.getOutputFormat());
        q.setSampleInput(dto.getSampleInput());
        q.setSampleOutput(dto.getSampleOutput());
        q.setExplanation(dto.getExplanation());
        if (dto.getStarterCode() != null) q.setStarterCode(objectMapper.writeValueAsString(dto.getStarterCode()));
        q.setDifficulty(dto.getDifficulty());
        q.setTags(dto.getTags());
        q.setTimeLimitMs(dto.getTimeLimitMs());
        q.setMemoryLimitMb(dto.getMemoryLimitMb());
        q.setIsActive(true);
        return q;
    }
}
