package com.studysphere.dto;

import com.studysphere.entity.Meeting;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class MeetingDto {

    private Long id;
    private String callId;
    private String title;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private String status;
    private String tutorName;
    private String tutorType;
    private String transcript;
    private String summary;
    private String recordingUrl;
    private String aiInstructions;

    public static MeetingDto from(Meeting m) {
        return MeetingDto.builder()
                .id(m.getId())
                .callId(m.getCallId())
                .title(m.getTitle())
                .startTime(m.getStartTime())
                .endTime(m.getEndTime())
                .status(m.getStatus() != null ? m.getStatus().name() : "UPCOMING")
                .tutorName(m.getTutorName())
                .tutorType(m.getTutorType())
                .transcript(m.getTranscript())
                .summary(m.getSummary())
                .recordingUrl(m.getRecordingUrl())
                .aiInstructions(m.getAiInstructions())
                .build();
    }
}
