package com.studysphere.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studysphere.service.WhisperTranscriptionService;
import okhttp3.MediaType;
import okhttp3.MultipartBody;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.io.File;
import java.time.Duration;
import java.util.concurrent.TimeUnit;

@Service
public class WhisperTranscriptionServiceImpl implements WhisperTranscriptionService {

    private static final Logger logger = LoggerFactory.getLogger(WhisperTranscriptionServiceImpl.class);
    private static final String WHISPER_SERVICE_URL = "http://localhost:8000/transcribe";
    private static final String CAPTION_SERVICE_URL = "http://localhost:8000/extract-captions";

    private final OkHttpClient okHttpClient;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    public WhisperTranscriptionServiceImpl(RestTemplateBuilder restTemplateBuilder) {
        this.okHttpClient = new OkHttpClient.Builder()
                .connectTimeout(2, TimeUnit.MINUTES)
                .readTimeout(15, TimeUnit.MINUTES)
                .writeTimeout(15, TimeUnit.MINUTES)
                .build();
        this.restTemplate = restTemplateBuilder
                .connectTimeout(Duration.ofMinutes(2))
                .readTimeout(Duration.ofMinutes(15))
                .build();
        this.objectMapper = new ObjectMapper();
    }

    @Override
    public String transcribe(File audioFile) {
        logger.info("Sending audio file to local Whisper service: {}", audioFile.getAbsolutePath());
        logger.info("Audio file size: {} bytes", audioFile.length());

        try {
            logger.info("Calling Whisper transcription service with OkHttpClient...");

            RequestBody requestBody = new MultipartBody.Builder()
                    .setType(MultipartBody.FORM)
                    .addFormDataPart("file", audioFile.getName(),
                            RequestBody.create(MediaType.parse("audio/wav"), audioFile))
                    .build();

            Request request = new Request.Builder()
                    .url(WHISPER_SERVICE_URL)
                    .post(requestBody)
                    .build();

            try (Response response = okHttpClient.newCall(request).execute()) {
                if (!response.isSuccessful()) {
                    throw new RuntimeException("Whisper service returned: " + response);
                }

                String responseBody = response.body() != null ? response.body().string() : "";
                logger.info("Whisper response received: {} chars", responseBody.length());

                if (responseBody.isEmpty()) {
                    throw new RuntimeException("Empty response from Whisper service");
                }

                JsonNode jsonNode = objectMapper.readTree(responseBody);
                if (jsonNode.has("text")) {
                    String text = jsonNode.get("text").asText();
                    logger.info("Transcription completed, text length: {}", text.length());
                    return text;
                } else if (jsonNode.has("error")) {
                    throw new RuntimeException("Whisper service error: " + jsonNode.get("error").asText());
                } else {
                    throw new RuntimeException("Unexpected response from Whisper service: " + responseBody);
                }
            }
        } catch (Exception e) {
            logger.error("Failed to call Whisper service: {}", e.getMessage(), e);
            throw new RuntimeException("Transcription failed: " + e.getMessage());
        }
    }

    @Override
    public String extractCaptions(String youtubeUrl) {
        logger.info("Requesting caption extraction for URL: {}", youtubeUrl);
        try {
            YouTubeRequest request = new YouTubeRequest(youtubeUrl);
            String response = restTemplate.postForObject(
                    CAPTION_SERVICE_URL,
                    request,
                    String.class);

            JsonNode jsonNode = objectMapper.readTree(response);
            if (jsonNode.has("captionsFound") && jsonNode.get("captionsFound").asBoolean()) {
                return jsonNode.get("text").asText();
            }
            return null;
        } catch (Exception e) {
            logger.error("Failed to extract captions: {}", e.getMessage());
            return null;
        }
    }

    private record YouTubeRequest(String youtubeUrl) {
    }
}
