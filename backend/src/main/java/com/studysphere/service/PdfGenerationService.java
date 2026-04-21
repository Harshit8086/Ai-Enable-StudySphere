package com.studysphere.service;

import java.io.File;

public interface PdfGenerationService {
    File generateStudyNotesPdf(String notes, String videoId);
}
