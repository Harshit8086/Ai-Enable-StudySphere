package com.studysphere.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "ai_call_messages")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiCallMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false)
    private AiCallSession session;

    @Column(nullable = false)
    private String role; // USER or ASSISTANT

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String transcriptText;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String answerText;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String audioBase64;

    private String audioFormat;

    @CreationTimestamp
    private LocalDateTime timestamp;
}
