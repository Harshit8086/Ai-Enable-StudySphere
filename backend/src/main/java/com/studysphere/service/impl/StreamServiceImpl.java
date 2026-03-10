package com.studysphere.service.impl;

import com.studysphere.entity.Meeting;
import com.studysphere.entity.User;
import com.studysphere.repository.MeetingRepository;
import com.studysphere.repository.UserRepository;
import com.studysphere.service.StreamService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class StreamServiceImpl implements StreamService {

    @Value("${stream.api-key}")
    private String apiKey;

    @Value("${stream.api-secret}")
    private String apiSecret;

    private final MeetingRepository meetingRepository;
    private final UserRepository userRepository;

    @Override
    public String generateUserToken(String userId) {
        try {
            SecretKey key = Keys.hmacShaKeyFor(apiSecret.getBytes());
            return Jwts.builder()
                    .subject(userId)
                    .claim("user_id", userId)
                    .claim("api_key", apiKey)
                    .issuedAt(new Date())
                    .expiration(new Date(System.currentTimeMillis() + 3600 * 1000))
                    .signWith(key, Jwts.SIG.HS256)
                    .compact();
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate Stream token: " + e.getMessage());
        }
    }

    @Override
    public String createMeeting(String userEmail, String title, String tutorName, String tutorType,
            String aiInstructions) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        String callId = "meeting_" + UUID.randomUUID().toString().substring(0, 8);

        Meeting meeting = Meeting.builder()
                .callId(callId)
                .title(title)
                .host(user)
                .status(Meeting.MeetingStatus.UPCOMING)
                .tutorName(tutorName)
                .tutorType(tutorType)
                .aiInstructions(aiInstructions)
                .build();

        meetingRepository.save(meeting);
        return callId;
    }

    @Override
    @Transactional
    public void updateMeetingStatus(String callId, Meeting.MeetingStatus status) {
        Meeting meeting = meetingRepository.findByCallId(callId)
                .orElseThrow(() -> new RuntimeException("Meeting not found"));
        meeting.setStatus(status);
        meetingRepository.save(meeting);
    }

    @Override
    @Transactional
    public void updateMeetingSummary(String callId, String transcript, String summary) {
        Meeting meeting = meetingRepository.findByCallId(callId)
                .orElseThrow(() -> new RuntimeException("Meeting not found"));

        meeting.setTranscript(transcript);
        meeting.setSummary(summary);
        meeting.setStatus(Meeting.MeetingStatus.COMPLETED);

        meetingRepository.save(meeting);
    }

    @Override
    @Transactional
    public void cancelMeeting(String callId, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Meeting meeting = meetingRepository.findByCallId(callId)
                .orElseThrow(() -> new RuntimeException("Meeting not found"));
        // Access host within the same transaction — no LazyInitializationException
        if (!meeting.getHost().getEmail().equals(userEmail)) {
            throw new RuntimeException("Not authorized to cancel this meeting");
        }
        meeting.setStatus(Meeting.MeetingStatus.CANCELLED);
        meetingRepository.save(meeting);
    }

    @Override
    public String getApiKey() {
        return apiKey;
    }
}
