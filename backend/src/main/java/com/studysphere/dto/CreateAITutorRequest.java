package com.studysphere.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateAITutorRequest {
    private String name;
    private String emoji;
    private String instructions;
}
