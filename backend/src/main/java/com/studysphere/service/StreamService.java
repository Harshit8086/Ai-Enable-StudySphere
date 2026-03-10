package com.studysphere.service;

import com.studysphere.entity.Meeting;

public interface StreamService {
    String generateUserToken(String userId);

    String createMeeting(String userId, String title, String tutorName, String tutorType, String aiInstructions);

    void updateMeetingStatus(String callId, Meeting.MeetingStatus status);

    void cancelMeeting(String callId, String userEmail);

    String getApiKey();
}
