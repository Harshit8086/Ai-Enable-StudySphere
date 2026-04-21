package com.studysphere.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.web.multipart.MultipartFile;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProcessVideoRequest {
    private String youtubeUrl;
    private MultipartFile uploadFile;
}
