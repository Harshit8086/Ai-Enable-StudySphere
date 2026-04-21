package com.studysphere.service.impl;

import com.studysphere.service.NoteFormatterService;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class NoteFormatterServiceImpl implements NoteFormatterService {

    @Override
    public String formatTranscript(String transcript, String title) {
        if (transcript == null || transcript.isEmpty()) {
            return "No transcript available.";
        }

        StringBuilder sb = new StringBuilder();
        sb.append("# ").append(title).append("\n\n");

        // Clean transcript
        String cleanText = transcript.trim().replaceAll("\\s+", " ");

        // Extract sentences
        List<String> sentences = splitIntoSentences(cleanText);
        
        // Filter out very short sentences and noise
        sentences = sentences.stream()
            .filter(s -> s.length() > 20)
            .collect(Collectors.toList());

        // 1. Key Points - First few meaningful sentences
        sb.append("## Key Points\n");
        int keyPointsCount = Math.min(6, sentences.size());
        for (int i = 0; i < keyPointsCount; i++) {
            sb.append("- ").append(sentences.get(i)).append("\n");
        }
        sb.append("\n");

        // 2. Bullet Summary - Group remaining content
        sb.append("## Bullet Summary\n");
        for (int i = keyPointsCount; i < sentences.size(); i += 2) {
            int end = Math.min(i + 2, sentences.size());
            String chunk = String.join(" ", sentences.subList(i, end));
            if (chunk.length() > 30) {
                sb.append("- ").append(chunk).append("\n");
            }
        }
        sb.append("\n");

        // 3. Important Definitions - Extract technical terms with context
        sb.append("## Important Definitions\n");
        List<String> keywords = extractKeywords(cleanText, sentences);
        if (keywords.isEmpty()) {
            sb.append("- No specific terms identified.\n");
        } else {
            for (String kw : keywords) {
                sb.append(kw).append("\n");
            }
        }
        sb.append("\n");

        // 4. Short Revision Section - Generate actual questions from content
        sb.append("## Quick Revision Questions\n");
        List<String> questions = generateQuestions(sentences);
        for (int i = 0; i < questions.size(); i++) {
            sb.append(i + 1).append(". ").append(questions.get(i)).append("\n");
        }

        return sb.toString();
    }

    private List<String> splitIntoSentences(String text) {
        List<String> sentences = new ArrayList<>();
        // Better sentence splitter
        Pattern re = Pattern.compile("[^.!?\\s][^.!?]*(?:[.!?](?!['\"]?\\s|$)[^.!?]*)*[.!?]?['\"]?(?=\\s|$)");
        Matcher reMatcher = re.matcher(text);
        while (reMatcher.find()) {
            sentences.add(reMatcher.group().trim());
        }
        return sentences;
    }

    private List<String> extractKeywords(String text, List<String> sentences) {
        Set<String> keywords = new LinkedHashSet<>();
        
        // Pattern for technical terms: CAPS acronyms (LAN, WAN, MAN, TCP, IP, etc.)
        Pattern acronymPattern = Pattern.compile("\\b([A-Z]{2,6})\\b");
        Matcher acronymMatcher = acronymPattern.matcher(text);
        while (acronymMatcher.find() && keywords.size() < 5) {
            String term = acronymMatcher.group(1);
            if (!isCommonWord(term)) {
                // Find context for this term
                String context = findContextForTerm(term, sentences);
                keywords.add("**" + term + "**: " + context);
            }
        }
        
        // If not enough acronyms, extract important words
        if (keywords.size() < 3) {
            String[] words = text.split("\\s+");
            for (String word : words) {
                word = word.replaceAll("[^a-zA-Z]", "");
                if (word.length() > 4 && Character.isUpperCase(word.charAt(0)) && !isCommonWord(word)) {
                    String context = findContextForTerm(word, sentences);
                    keywords.add("**" + word + "**: " + context);
                    if (keywords.size() >= 5) break;
                }
            }
        }
        
        return new ArrayList<>(keywords);
    }

    private String findContextForTerm(String term, List<String> sentences) {
        for (String sentence : sentences) {
            if (sentence.contains(term)) {
                // Extract a brief definition-like phrase
                String[] parts = sentence.split("[,.]");
                for (String part : parts) {
                    if (part.contains(term) && part.length() > 10 && part.length() < 150) {
                        return part.trim();
                    }
                }
                return sentence.length() > 100 ? sentence.substring(0, 100) + "..." : sentence;
            }
        }
        return "Refer to the notes above for context.";
    }

    private boolean isCommonWord(String word) {
        Set<String> common = new HashSet<>(Arrays.asList(
            "THE", "AND", "FOR", "ARE", "BUT", "NOT", "YOU", "ALL", "CAN", "HAD",
            "HER", "WAS", "ONE", "OUR", "OUT", "DAY", "GET", "HAS", "HIM", "HIS",
            "HOW", "ITS", "LET", "MAY", "NEW", "NOW", "OLD", "SEE", "WAY", "WHO",
            "BOY", "DID", "SAY", "SHE", "TOO", "USE", "THAT", "THIS", "WITH",
            "THEY", "WHAT", "WHEN", "YOUR", "WHICH", "THEIR", "WOULD", "THERE"
        ));
        return common.contains(word.toUpperCase());
    }

    private List<String> generateQuestions(List<String> sentences) {
        List<String> questions = new ArrayList<>();
        
        if (sentences.isEmpty()) {
            questions.add("What is the main topic?");
            questions.add("List three key points.");
            questions.add("Explain the significance.");
            return questions;
        }
        
        // Generate questions based on content patterns
        String firstSentence = sentences.get(0).toLowerCase();
        
        if (firstSentence.contains("introduction") || firstSentence.contains("welcome")) {
            questions.add("What is the main topic of this video?");
        }
        
        if (firstSentence.contains("today") || firstSentence.contains("going to")) {
            questions.add("What will you learn in this video?");
        }
        
        // Extract key terms for questions
        Pattern p = Pattern.compile("\\b([A-Z]{2,})\\b");
        Matcher m = p.matcher(sentences.stream().collect(Collectors.joining(" ")));
        List<String> terms = new ArrayList<>();
        while (m.find() && terms.size() < 3) {
            String term = m.group(1);
            if (!isCommonWord(term)) {
                terms.add(term);
            }
        }
        
        for (String term : terms) {
            questions.add("What is " + term + " and why is it important?");
        }
        
        // Add generic questions if needed
        if (questions.size() < 3) {
            questions.add("What are the main concepts covered?");
        }
        
        if (questions.size() < 5) {
            questions.add("What are the key takeaways from this content?");
        }
        
        return questions.stream().limit(5).collect(Collectors.toList());
    }
}
