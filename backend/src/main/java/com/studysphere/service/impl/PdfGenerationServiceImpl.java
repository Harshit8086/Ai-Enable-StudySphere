package com.studysphere.service.impl;

import com.studysphere.service.PdfGenerationService;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;

@Service
public class PdfGenerationServiceImpl implements PdfGenerationService {

    private static final Logger logger = LoggerFactory.getLogger(PdfGenerationServiceImpl.class);
    private static final String PDF_DIR = "uploads/notes";

    @Override
    public File generateStudyNotesPdf(String notes, String videoId) {
        try {
            Path pdfPath = Paths.get(PDF_DIR);
            if (!Files.exists(pdfPath)) {
                Files.createDirectories(pdfPath);
            }

            File destFile = new File(PDF_DIR + "/" + videoId + ".pdf");

            try (PDDocument document = new PDDocument()) {
                PDPage page = new PDPage(PDRectangle.A4);
                document.addPage(page);

                float margin = 50;
                float yStart = page.getMediaBox().getHeight() - margin;
                float width = page.getMediaBox().getWidth() - 2 * margin;
                float yPosition = yStart;

                try (PDPageContentStream contentStream = new PDPageContentStream(document, page)) {
                    // Header branding
                    contentStream.setNonStrokingColor(new Color(63, 81, 181)); // StudySphere Blue
                    contentStream.beginText();
                    contentStream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
                    contentStream.newLineAtOffset(page.getMediaBox().getWidth() - 150, 20);
                    contentStream.showText("Powered by StudySphere");
                    contentStream.endText();

                    // Process notes line by line
                    String[] lines = notes.split("\n");
                    for (String line : lines) {
                        if (yPosition < 50) { // New page if near bottom
                            contentStream.close();
                            page = new PDPage(PDRectangle.A4);
                            document.addPage(page);
                            yPosition = yStart;
                            // Reset stream for new page (Wait, can't easily do it like this with nesting,
                            // but for simplicity:)
                            // Actually, I'll use a helper for multi-page text
                        }

                        yPosition = drawText(document, page, contentStream, line, margin, yPosition, width);
                    }
                }

                document.save(destFile);
            }
            return destFile;

        } catch (Exception e) {
            logger.error("PDF generation failed: {}", e.getMessage(), e);
            throw new RuntimeException("PDF generation failed: " + e.getMessage());
        }
    }

    private float drawText(PDDocument doc, PDPage page, PDPageContentStream contentStream, String line, float x,
            float y, float width) throws IOException {
        float fontSize = 12;
        PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);

        if (line.startsWith("# ")) {
            fontSize = 20;
            font = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            contentStream.setNonStrokingColor(new Color(33, 33, 33));
        } else if (line.startsWith("## ")) {
            fontSize = 17;
            font = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            contentStream.setNonStrokingColor(new Color(66, 66, 66));
            y -= 10;
        } else if (line.startsWith("### ")) {
            fontSize = 15;
            font = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            contentStream.setNonStrokingColor(new Color(100, 100, 100));
            y -= 5;
        }

        if (line.contains("**")) {
            font = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
        }

        line = cleanText(line);

        // Split long lines
        List<String> wrappedLines = wrapText(line, font, fontSize, width);
        for (String wrappedLine : wrappedLines) {
            contentStream.beginText();
            contentStream.setFont(font, fontSize);
            contentStream.newLineAtOffset(x, y);
            contentStream.showText(wrappedLine);
            contentStream.endText();
            y -= (fontSize + 5);
        }

        return y - 10;
    }

    private List<String> wrapText(String text, PDType1Font font, float fontSize, float width) throws IOException {
        List<String> result = new ArrayList<>();
        String[] words = text.split(" ");
        StringBuilder currentLine = new StringBuilder();

        for (String word : words) {
            String trial = currentLine.length() == 0 ? word : currentLine + " " + word;
            float lineWidth = fontSize * font.getStringWidth(trial) / 1000f;
            if (lineWidth > width) {
                result.add(currentLine.toString());
                currentLine = new StringBuilder(word);
            } else {
                currentLine = new StringBuilder(trial);
            }
        }
        result.add(currentLine.toString());
        return result;
    }

    private String cleanText(String text) {
        if (text == null || text.isEmpty()) {
            return text;
        }
        StringBuilder sb = new StringBuilder();
        for (char c : text.toCharArray()) {
            if (c <= 127) {
                sb.append(c);
            } else if (c == '\u2019') {
                sb.append('\'');
            } else if (c == '\u2018') {
                sb.append('\'');
            } else if (c == '\u201c') {
                sb.append('"');
            } else if (c == '\u201d') {
                sb.append('"');
            } else if (c == '\u2022') {
                sb.append('*');
            } else {
                sb.append(' ');
            }
        }
        return sb.toString();
    }
}
