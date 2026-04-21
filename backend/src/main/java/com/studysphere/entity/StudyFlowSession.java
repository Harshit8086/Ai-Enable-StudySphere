package com.studysphere.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "study_flow_sessions")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudyFlowSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String subject;

    @ElementCollection
    @CollectionTable(name = "study_flow_session_topics", joinColumns = @JoinColumn(name = "session_id"))
    @Column(name = "topic")
    @Builder.Default
    private List<String> topics = new ArrayList<>();

    private String youtubeUrl;

    @Column(length = 1000)
    private String videoUrl;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String transcript;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String notes;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String quizJson;

    private String pdfPath;

    @CreationTimestamp
    private LocalDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
}
