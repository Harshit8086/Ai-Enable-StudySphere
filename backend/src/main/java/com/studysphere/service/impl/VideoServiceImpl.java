package com.studysphere.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studysphere.dto.VideoResponseDTO;
import com.studysphere.entity.User;
import com.studysphere.entity.Video;
import com.studysphere.entity.VideoSourceType;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.UserRepository;
import com.studysphere.repository.VideoRepository;
import com.studysphere.service.*;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Recover;
import org.springframework.retry.annotation.Retryable;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import java.io.BufferedReader;
import java.io.InputStreamReader;

@Service
@RequiredArgsConstructor
public class VideoServiceImpl implements VideoService {

    private static final Logger logger = LoggerFactory.getLogger(VideoServiceImpl.class);
    private static final String VIDEO_DIR = "uploads/videos";
    private static final String AUDIO_DIR = "uploads/audio";
    private static final String YT_DLP_PATH = "C:\\Users\\Admin\\AppData\\Local\\Programs\\Python\\Python311\\Scripts\\yt-dlp.exe";
    private static final String FFMPEG_PATH = "C:\\Users\\Admin\\AppData\\Local\\Microsoft\\WinGet\\Packages\\yt-dlp.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-N-123074-g4e32fb4c2a-win64-gpl\\bin\\ffmpeg.exe";
    private static final double SIMILARITY_THRESHOLD = 0.6;

    @Value("${groq.api-key}")
    private String groqApiKey;

    @Value("${groq.model:llama-3.1-70b-versatile}")
    private String groqModel;

    private final VideoRepository videoRepository;
    private final UserRepository userRepository;
    private final WhisperTranscriptionService whisperTranscriptionService;
    private final NoteFormatterService noteFormatterService;
    private final PdfGenerationService pdfGenerationService;
    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    @Transactional
    public VideoResponseDTO processVideo(String youtubeUrl, MultipartFile uploadFile, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Video video = new Video();
        video.setUser(user);

        try {
            if (youtubeUrl != null && !youtubeUrl.isEmpty()) {
                video.setSourceType(VideoSourceType.YOUTUBE);
                video.setOriginalUrl(youtubeUrl);
                video.setOriginalName(getYoutubeTitle(youtubeUrl));

                // Delegate caption extraction to Python Whisper Service
                String captions = whisperTranscriptionService.extractCaptions(youtubeUrl);
                if (captions != null) {
                    logger.info("Captions extracted via Python service for URL: {}", youtubeUrl);
                    video.setTranscript(captions);
                } else {
                    logger.info("No captions found, downloading audio for transcription: {}", youtubeUrl);
                    File audioFile = downloadYoutubeAudio(youtubeUrl);
                    video.setAudioPath(audioFile.getAbsolutePath());
                }

                video = videoRepository.save(video);
                return generateNotes(video.getId(), email);
            } else if (uploadFile != null && !uploadFile.isEmpty()) {
                video.setSourceType(VideoSourceType.UPLOAD);
                String originalName = uploadFile.getOriginalFilename();
                video.setOriginalName(originalName);
                logger.info("Processing uploaded file: {}, size: {} bytes", originalName, uploadFile.getSize());

                File savedFile = saveUploadedFile(uploadFile);
                logger.info("File saved to: {}", savedFile.getAbsolutePath());

                String lowerName = originalName != null ? originalName.toLowerCase() : "";
                boolean isVideoFile = lowerName.endsWith(".mp4") || lowerName.endsWith(".mkv")
                        || lowerName.endsWith(".avi") || lowerName.endsWith(".mov")
                        || lowerName.endsWith(".webm");

                logger.info("File extension check: '{}' -> isVideo: {}", lowerName, isVideoFile);

                if (isVideoFile) {
                    video.setVideoPath(savedFile.getAbsolutePath());
                    logger.info("Video file detected, extracting audio...");
                    File audioFile = extractAudio(savedFile);
                    video.setAudioPath(audioFile.getAbsolutePath());
                    logger.info("Audio extracted to: {}", audioFile.getAbsolutePath());
                } else {
                    logger.info("Audio file detected, setting audio path directly");
                    video.setAudioPath(savedFile.getAbsolutePath());
                }

                video = videoRepository.save(video);
                logger.info("Video saved to DB - id: {}, videoPath: {}, audioPath: {}",
                        video.getId(), video.getVideoPath(), video.getAudioPath());

                return generateNotes(video.getId(), email);
            } else {
                throw new RuntimeException("Either YouTube URL or Upload File must be provided");
            }

        } catch (Exception e) {
            logger.error("Video processing failed: {}", e.getMessage(), e);
            throw new RuntimeException("Video processing failed: " + e.getMessage());
        }
    }

    @Override
    @Transactional
    @Retryable(retryFor = {
            HttpClientErrorException.class }, maxAttempts = 3, backoff = @Backoff(delay = 60000))
    public VideoResponseDTO generateNotes(Long videoId, String email) {
        Video video = videoRepository.findById(videoId)
                .orElseThrow(() -> new ResourceNotFoundException("Video not found"));

        try {
            if (video.getTranscript() == null || video.getTranscript().isEmpty()) {
                if (video.getAudioPath() == null) {
                    throw new RuntimeException("Audio path missing for transcription");
                }
                String transcript = whisperTranscriptionService.transcribe(new File(video.getAudioPath()));
                video.setTranscript(transcript);
            }

            // Generate proper AI notes using Groq
            String notes = generateAiNotes(video.getTranscript(), video.getOriginalName());
            video.setNotes(notes);

            File pdfFile = pdfGenerationService.generateStudyNotesPdf(notes, video.getId().toString());
            video.setPdfPath(pdfFile.getAbsolutePath());

            video = videoRepository.save(video);
            return mapToDTO(video);

        } catch (HttpClientErrorException e) {
            if (e.getStatusCode().value() == 429) {
                throw e;
            }
            logger.error("Note generation failed ({}): {}", e.getStatusCode(), e.getMessage());
            throw new RuntimeException("AI service error during note generation: " + e.getMessage());
        } catch (Exception e) {
            logger.error("Note generation failed: {}", e.getMessage());
            throw new RuntimeException("Note generation error: " + e.getMessage());
        }
    }

    private String generateAiNotes(String transcript, String title) {
        try {
            String prompt = String.format(
                    """
                            Convert the following transcript into well-structured study notes in markdown format.

                            Requirements:
                            1. Start with a title based on the content
                            2. Create a "Key Points" section with the main takeaways
                            3. Create a "Detailed Summary" section with thorough explanations
                            4. Create an "Important Terms & Definitions" section with technical terms and their meanings
                            5. Create "Quick Revision Questions" with 5 relevant questions based on the content

                            Make the notes comprehensive, educational, and easy to review. Use markdown formatting (## for sections, ** for bold, - for bullets).

                            Transcript:
                            %s
                            """,
                    transcript);

            String requestBody = String.format("""
                    {
                        "model": "%s",
                        "messages": [
                            {"role": "user", "content": %s}
                        ],
                        "temperature": 0.3,
                        "max_tokens": 4000
                    }
                    """, groqModel, objectMapper.writeValueAsString(prompt));

            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
            headers.set("Authorization", "Bearer " + groqApiKey);

            org.springframework.http.HttpEntity<String> entity = new org.springframework.http.HttpEntity<>(requestBody,
                    headers);

            String response = restTemplate.postForObject(
                    "https://api.groq.com/openai/v1/chat/completions",
                    entity,
                    String.class);

            JsonNode jsonNode = objectMapper.readTree(response);
            String notes = jsonNode.path("choices").get(0).path("message").path("content").asText();

            logger.info("Generated AI notes successfully, length: {} chars", notes.length());
            return notes;

        } catch (HttpClientErrorException e) {
            if (e.getStatusCode().value() == 429) {
                throw e;
            }
            logger.error("Groq API call failed ({}): {}", e.getStatusCode(), e.getMessage());
            return noteFormatterService.formatTranscript(transcript, title);
        } catch (Exception e) {
            logger.error("Groq API call failed, falling back to basic formatter: {}", e.getMessage());
            return noteFormatterService.formatTranscript(transcript, title);
        }
    }

    @Override
    public byte[] downloadPdf(Long videoId, String email) {
        Video video = videoRepository.findById(videoId)
                .orElseThrow(() -> new ResourceNotFoundException("Video not found"));

        String pdfPath = video.getPdfPath();
        if (pdfPath == null || pdfPath.isEmpty()) {
            throw new IllegalArgumentException("PDF not yet generated for this video");
        }

        try {
            Path path = Paths.get(pdfPath);
            if (!Files.exists(path)) {
                logger.error("PDF file not found on disk at: {}", pdfPath);
                throw new ResourceNotFoundException("PDF file not found on server");
            }
            return Files.readAllBytes(path);
        } catch (IOException e) {
            logger.error("Error reading PDF file: {}", e.getMessage());
            throw new RuntimeException("Error reading PDF file");
        }
    }

    public byte[] generatePdfFromContext(String notes) {
        try {
            String tempId = "temp_" + UUID.randomUUID().toString().substring(0, 8);
            File pdfFile = pdfGenerationService.generateStudyNotesPdf(notes, tempId);
            byte[] content = Files.readAllBytes(pdfFile.toPath());
            
            // Clean up the temp file
            if (pdfFile.exists()) {
                pdfFile.delete();
            }
            
            return content;
        } catch (Exception e) {
            logger.error("Error generating dynamic PDF: {}", e.getMessage());
            throw new RuntimeException("Error generating dynamic PDF: " + e.getMessage());
        }
    }


    @Override
    public VideoResponseDTO getVideoById(Long videoId, String email) {
        Video video = videoRepository.findById(videoId)
                .orElseThrow(() -> new ResourceNotFoundException("Video not found"));
        return mapToDTO(video);
    }

    @Override
    public List<VideoResponseDTO> getUserVideos(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return videoRepository.findByUserId(user.getId()).stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Retryable(retryFor = {
            HttpStatusCodeException.class }, maxAttempts = 3, backoff = @Backoff(delay = 60000))
    public String generateQuizFromNotes(Long videoId, List<String> existingQuestions, String email) {
        Video video = videoRepository.findById(videoId)
                .orElseThrow(() -> new ResourceNotFoundException("Video not found with id: " + videoId));

        String notes = video.getNotes();
        if (notes == null || notes.isEmpty()) {
            logger.warn("Attempted to generate quiz for video {} but no notes found", videoId);
            return "No study notes available to generate a quiz. Please generate notes first.";
        }

        return generateQuizFromContent(notes, existingQuestions);
    }

    public String generateQuizFromContent(String content, List<String> existingQuestions) {
        try {
            String uniqueId = UUID.randomUUID().toString().substring(0, 8);

            StringBuilder exclusionList = new StringBuilder();
            if (existingQuestions != null && !existingQuestions.isEmpty()) {
                exclusionList.append("\nDO NOT generate any of the following questions as they already exist:\n");
                for (String q : existingQuestions) {
                    exclusionList.append("- ").append(q).append("\n");
                }
            }

            String prompt = String.format(
                    """
                            Generate a quiz with 5 different multiple choice questions based on the following study notes.
                            CRITICAL: Generate completely NEW and UNIQUE questions that are different from any previously generated quizzes.
                            NEVER repeat questions or generate similar ones to those listed below.

                            %s

                            Requirements:
                            - Each question: 4 options (A, B, C, D)
                            - Correct answer format Exactly: Correct Answer: [LETTER] (e.g., Correct Answer: B)
                            - Questions should be varied and challenging.

                            Format Reference:
                            Q1. [Question]
                            A) [Option A]
                            B) [Option B]
                            C) [Option C]
                            D) [Option D]
                            Correct Answer: [Letter]

                            Variation Context: %s

                            Study Notes:
                            %s
                            """,
                    exclusionList.toString(), uniqueId, content);

            String requestBody = String.format(
                    """
                            {
                                "model": "%s",
                                "messages": [
                                    {"role": "system", "content": "You are a helpful study assistant. Always provide unique content. Variation ID: %s"},
                                    {"role": "user", "content": %s}
                                ],
                                "temperature": 0.7,
                                "max_tokens": 2000
                            }
                            """,
                    groqModel, uniqueId, objectMapper.writeValueAsString(prompt));

            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
            headers.set("Authorization", "Bearer " + groqApiKey);

            org.springframework.http.HttpEntity<String> entity = new org.springframework.http.HttpEntity<>(requestBody,
                    headers);

            String response = restTemplate.postForObject(
                    "https://api.groq.com/openai/v1/chat/completions",
                    entity,
                    String.class);

            JsonNode jsonNode = objectMapper.readTree(response);
            JsonNode contentNode = jsonNode.path("choices").path(0).path("message").path("content");

            if (contentNode.isMissingNode()) {
                logger.error("Invalid AI response structure: {}", response);
                return "AI failed to generate a valid quiz response. Please try again.";
            }

            String quiz = contentNode.asText();
            logger.info("Generated quiz successfully, length: {} chars", quiz.length());
            
            String filteredQuiz = filterDuplicateQuestions(quiz, existingQuestions);
            return filteredQuiz;

        } catch (HttpStatusCodeException e) {
            if (e.getStatusCode().value() == 429) {
                // Let @Retryable handle it
                throw e;
            }
            logger.error("Groq API returned error ({}) for quiz: {}", e.getStatusCode(), e.getResponseBodyAsString());
            return "AI service returned an error. Please try again later. (Error: " + e.getStatusCode() + ")";
        } catch (Exception e) {
            logger.error("Quiz generation error: {}", e.getMessage(), e);
            return "An unexpected error occurred while generating the quiz. Please try again.";
        }
    }

    private File downloadYoutubeAudio(String url) throws IOException, InterruptedException {
        String fileName = UUID.randomUUID().toString() + ".wav";
        Path audioPath = Paths.get(AUDIO_DIR).toAbsolutePath().normalize();
        Files.createDirectories(audioPath);
        File outputFile = new File(audioPath.toFile(), fileName);

        ProcessBuilder pb = new ProcessBuilder(getExecutable(YT_DLP_PATH, "yt-dlp"), "--ffmpeg-location", FFMPEG_PATH, "-x", "--audio-format", "wav",
                "-o", outputFile.getAbsolutePath(), url);
        pb.redirectErrorStream(true);
        Process process = pb.start();

        String output = new String(process.getInputStream().readAllBytes());
        int exitCode = process.waitFor();

        if (exitCode != 0) {
            logger.error("yt-dlp failed to download audio. Exit code: {}, Output: {}", exitCode, output);
            throw new RuntimeException("YouTube audio download failed: " + output);
        }

        if (!outputFile.exists() || outputFile.length() == 0) {
            throw new RuntimeException("Audio file was not created for URL: " + url);
        }

        return outputFile;
    }

    private File saveUploadedFile(MultipartFile file) throws IOException {
        Path videoPath = Paths.get(VIDEO_DIR).toAbsolutePath().normalize();
        Files.createDirectories(videoPath);
        String uniqueName = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
        File dest = new File(videoPath.toFile(), uniqueName);
        file.transferTo(dest);
        return dest;
    }

    private File extractAudio(File videoFile) throws IOException, InterruptedException {
        String audioFileName = UUID.randomUUID().toString() + ".wav";
        Path audioPath = Paths.get(AUDIO_DIR).toAbsolutePath().normalize();
        Files.createDirectories(audioPath);
        File audioFile = new File(audioPath.toFile(), audioFileName);

        String ffmpegExe = getExecutable(FFMPEG_PATH, "ffmpeg");
        logger.info("Using FFmpeg: {}", ffmpegExe);

        ProcessBuilder pb = new ProcessBuilder(ffmpegExe, "-y", "-i",
                videoFile.getAbsolutePath(),
                "-vn", "-acodec", "pcm_s16le", "-ar", "44100", "-ac", "2", audioFile.getAbsolutePath());
        pb.redirectErrorStream(true);
        Process process = pb.start();

        int exitCode = process.waitFor();
        if (exitCode != 0) {
            String errorOutput = new String(process.getInputStream().readAllBytes());
            logger.error("FFmpeg extraction failed with exit code {}: {}", exitCode, errorOutput);
            throw new RuntimeException("Audio extraction failed. FFmpeg output: " + errorOutput);
        }
        return audioFile;
    }

    private String getYoutubeTitle(String url) throws IOException, InterruptedException {
        ProcessBuilder pb = new ProcessBuilder(getExecutable(YT_DLP_PATH, "yt-dlp"), "--get-title", url);
        Process process = pb.start();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
            String title = reader.readLine();
            if (process.waitFor() == 0 && title != null)
                return title;
        }
        return "YouTube Video " + UUID.randomUUID().toString().substring(0, 8);
    }

    private String getExecutable(String absolutePath, String command) {
        File file = new File(absolutePath);
        if (file.exists()) {
            return absolutePath;
        }
        return command;
    }

    private VideoResponseDTO mapToDTO(Video video) {
        VideoResponseDTO dto = new VideoResponseDTO();
        dto.setId(video.getId());
        dto.setOriginalName(video.getOriginalName());
        dto.setOriginalUrl(video.getOriginalUrl());
        dto.setTranscript(video.getTranscript());
        dto.setNotes(video.getNotes());
        dto.setVideoPath(video.getVideoPath() != null ? new File(video.getVideoPath()).getName() : null);
        dto.setPdfUrl("/api/video/" + video.getId() + "/download-pdf");
        dto.setNoteId(video.getId().toString());
        return dto;
    }

    @Recover
    public VideoResponseDTO recoverNotes(HttpStatusCodeException e, Long videoId, String email) {
        logger.error("All retry attempts failed for notes generation: {}", e.getMessage());
        throw new RuntimeException(
                "AI note generation is temporarily unavailable due to rate limits. Please try again in 3 minutes.");
    }

    @Recover
    public String recoverQuiz(HttpStatusCodeException e, Long videoId, List<String> existingQuestions, String email) {
        logger.error("All retry attempts failed for quiz generation: {}", e.getMessage());
        return "Quiz generation reached rate limits. Please try again in 3 minutes.";
    }

    private String filterDuplicateQuestions(String quizResponse, List<String> existingQuestions) {
        if (existingQuestions == null || existingQuestions.isEmpty()) {
            return quizResponse;
        }

        List<String> newQuestions = extractQuestions(quizResponse);
        List<String> filteredNew = newQuestions.stream()
                .filter(q -> !isSimilarToAny(q, existingQuestions))
                .collect(Collectors.toList());

        if (filteredNew.size() == newQuestions.size()) {
            return quizResponse;
        }

        logger.info("Filtered out {} duplicate questions", newQuestions.size() - filteredNew.size());
        return buildQuizFromQuestions(filteredNew, quizResponse);
    }

    private List<String> extractQuestions(String quiz) {
        List<String> questions = new ArrayList<>();
        String[] lines = quiz.split("\n");
        StringBuilder currentQuestion = new StringBuilder();

        for (String line : lines) {
            if (line.matches("^Q\\d+[\\.\\)].*") || line.matches("^\\d+[\\.\\)].*")) {
                if (currentQuestion.length() > 0) {
                    questions.add(currentQuestion.toString().trim());
                }
                currentQuestion = new StringBuilder(line);
            } else if (currentQuestion.length() > 0) {
                currentQuestion.append(" ").append(line);
            }
        }
        if (currentQuestion.length() > 0) {
            questions.add(currentQuestion.toString().trim());
        }
        return questions;
    }

    private boolean isSimilarToAny(String question, List<String> existingQuestions) {
        String normalizedQ = normalizeText(question);
        for (String existing : existingQuestions) {
            String normalizedE = normalizeText(existing);
            if (calculateSimilarity(normalizedQ, normalizedE) > SIMILARITY_THRESHOLD) {
                return true;
            }
        }
        return false;
    }

    private String normalizeText(String text) {
        return text.toLowerCase()
                .replaceAll("[^a-z0-9\\s]", "")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private double calculateSimilarity(String s1, String s2) {
        if (s1.isEmpty() || s2.isEmpty()) return 0.0;
        if (s1.equals(s2)) return 1.0;

        int[] prev = new int[s2.length() + 1];
        int[] curr = new int[s2.length() + 1];

        for (int i = 0; i <= s2.length(); i++) {
            prev[i] = i;
        }

        for (int i = 1; i <= s1.length(); i++) {
            curr[0] = i;
            for (int j = 1; j <= s2.length(); j++) {
                int cost = s1.charAt(i - 1) == s2.charAt(j - 1) ? 0 : 1;
                curr[j] = Math.min(Math.min(curr[j - 1] + 1, prev[j] + 1), prev[j - 1] + cost);
            }
            int[] temp = prev;
            prev = curr;
            curr = temp;
        }

        int levenshtein = prev[s2.length()];
        return 1.0 - (double) levenshtein / Math.max(s1.length(), s2.length());
    }

    private String buildQuizFromQuestions(List<String> questions, String originalQuiz) {
        if (questions.isEmpty()) {
            return "Could not generate unique questions. Please try again.";
        }
        
        StringBuilder result = new StringBuilder();
        int qNum = 1;
        String[] lines = originalQuiz.split("\n");
        boolean inQuestion = false;

        for (String line : lines) {
            if (line.matches("^Q\\d+[\\.\\)].*") || line.matches("^\\d+[\\.\\)].*")) {
                inQuestion = questions.stream().anyMatch(q -> q.contains(line.replaceAll("^[Q\\d]+[\\.\\)]\\s*", "")));
            }
            if (inQuestion) {
                if (line.matches("^Q\\d+[\\.\\)].*") || line.matches("^\\d+[\\.\\)].*")) {
                    result.append("Q").append(qNum).append(line.replaceAll("^[Q\\d]+[\\.\\)]\\s*", ""));
                    qNum++;
                } else {
                    result.append(line);
                }
                result.append("\n");
            }
        }
        
        return result.length() > 0 ? result.toString() : originalQuiz;
    }
}
