package com.studysphere.service;

import java.io.File;

public interface WhisperTranscriptionService {
    String transcribe(File audioFile);

    String extractCaptions(String youtubeUrl);
}
