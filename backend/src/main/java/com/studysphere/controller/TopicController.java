package com.studysphere.controller;

import com.studysphere.dto.TopicDto;
import com.studysphere.service.TopicService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/topics")
public class TopicController {

    private final TopicService topicService;

    public TopicController(TopicService topicService) {
        this.topicService = topicService;
    }

    @PostMapping("/subject/{subjectId}")
    public ResponseEntity<TopicDto> addTopic(@PathVariable Long subjectId, @RequestBody TopicDto topicDto,
            Authentication authentication) {
        return ResponseEntity.ok(topicService.addTopic(subjectId, topicDto, authentication.getName()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TopicDto> updateTopic(@PathVariable Long id, @RequestBody TopicDto topicDto,
            Authentication authentication) {
        return ResponseEntity.ok(topicService.updateTopic(id, topicDto, authentication.getName()));
    }

    @PatchMapping("/{id}/complete")
    public ResponseEntity<TopicDto> markComplete(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(topicService.markComplete(id, authentication.getName()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTopic(@PathVariable Long id, Authentication authentication) {
        topicService.deleteTopic(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/subject/{subjectId}")
    public ResponseEntity<List<TopicDto>> getTopicsBySubject(@PathVariable Long subjectId,
            Authentication authentication) {
        return ResponseEntity.ok(topicService.getTopicsBySubject(subjectId, authentication.getName()));
    }
}
