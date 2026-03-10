package com.studysphere.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ai_call_sessions")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiCallSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String sessionId;

    @Column(nullable = false)
    private String userEmail;

    private String videoTitle;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String notes;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String quizJson;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String tutorInstructions;

    @CreationTimestamp
    private LocalDateTime createdAt;

    @OneToMany(mappedBy = "session", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<AiCallMessage> messages = new ArrayList<>();
}
