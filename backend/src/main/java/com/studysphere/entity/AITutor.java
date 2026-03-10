package com.studysphere.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "ai_tutors")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AITutor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String userEmail;

    @Column(nullable = false)
    private String name;

    @Builder.Default
    private String emoji = "🤖";

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String instructions;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
