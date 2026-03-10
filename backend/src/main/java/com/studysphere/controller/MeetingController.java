package com.studysphere.controller;

import com.studysphere.dto.MeetingDto;
import com.studysphere.entity.Meeting;
import com.studysphere.entity.User;
import com.studysphere.repository.MeetingRepository;
import com.studysphere.repository.UserRepository;
import com.studysphere.service.StreamService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/meetings")
@RequiredArgsConstructor
public class MeetingController {

    private final StreamService streamService;
    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;

    @GetMapping("/token")
    public ResponseEntity<Map<String, String>> getToken(
            Authentication authentication,
            @RequestParam(required = false) String userId) {
        String tokenUserId = userId != null ? userId : authentication.getName();
        String token = streamService.generateUserToken(tokenUserId);
        String apiKey = streamService.getApiKey();
        return ResponseEntity.ok(Map.of("token", token, "apiKey", apiKey));
    }

    @PostMapping("/create")
    public ResponseEntity<Map<String, String>> createMeeting(
            @RequestBody(required = false) Map<String, String> request,
            @RequestParam(required = false) String title,
            @RequestParam(required = false) String tutorName,
            @RequestParam(required = false) String tutorType,
            Authentication authentication) {

        String finalTitle = title != null ? title
                : (request != null ? request.getOrDefault("title", "Study Session") : "Study Session");
        String finalTutorName = tutorName != null ? tutorName : (request != null ? request.get("tutorName") : null);
        String finalTutorType = tutorType != null ? tutorType : (request != null ? request.get("tutorType") : null);
        String finalAiInstructions = request != null ? request.get("aiInstructions") : null;

        String callId = streamService.createMeeting(authentication.getName(), finalTitle, finalTutorName,
                finalTutorType, finalAiInstructions);
        return ResponseEntity.ok(Map.of("callId", callId));
    }

    @GetMapping("/history")
    @Transactional(readOnly = true)
    public ResponseEntity<List<MeetingDto>> getHistory(Authentication authentication) {
        User user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<MeetingDto> meetings = meetingRepository
                .findByHostOrderByStartTimeDesc(user)
                .stream()
                .map(MeetingDto::from)
                .collect(Collectors.toList());

        return ResponseEntity.ok(meetings);
    }

    @GetMapping("/{callId}")
    @Transactional(readOnly = true)
    public ResponseEntity<MeetingDto> getByCallId(@PathVariable String callId, Authentication authentication) {
        Meeting meeting = meetingRepository.findByCallId(callId)
                .orElseThrow(() -> new RuntimeException("Meeting not found"));

        // Verify ownership using email — avoids lazy-loaded getId()
        if (!meeting.getHost().getEmail().equals(authentication.getName())) {
            return ResponseEntity.status(403).build();
        }

        return ResponseEntity.ok(MeetingDto.from(meeting));
    }

    @PostMapping("/{callId}/summary")
    public ResponseEntity<Void> updateSummary(@PathVariable String callId, @RequestBody Map<String, String> request) {
        streamService.updateMeetingSummary(callId, request.get("transcript"), request.get("summary"));
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/{callId}/status")
    public ResponseEntity<Void> updateStatus(
            @PathVariable String callId,
            @RequestBody Map<String, String> request) {
        String statusStr = request.get("status");
        System.out.println("Updating meeting " + callId + " status to: " + statusStr);
        try {
            Meeting.MeetingStatus status = Meeting.MeetingStatus.valueOf(statusStr.toUpperCase());
            streamService.updateMeetingStatus(callId, status);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            System.err.println("Failed to update status: " + e.getMessage());
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/{callId}")
    public ResponseEntity<Void> cancelMeeting(@PathVariable String callId, Authentication authentication) {
        streamService.cancelMeeting(callId, authentication.getName());
        return ResponseEntity.ok().build();
    }
}
