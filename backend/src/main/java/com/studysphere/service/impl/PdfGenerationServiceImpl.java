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

    private static final float MARGIN = 50f;
    private static final float LINE_SPACING_EXTRA = 5f; // extra space after line
    private static final float SECTION_SPACING = 10f;   // extra space after section headers

    @Override
    public File generateStudyNotesPdf(String notes, String videoId) {
        try {
            Path pdfPath = Paths.get(PDF_DIR);
            if (!Files.exists(pdfPath)) {
                Files.createDirectories(pdfPath);
            }

            File destFile = new File(PDF_DIR + "/" + videoId + ".pdf");

            try (PDDocument document = new PDDocument()) {
                // We manage pages and streams manually for proper multi-page support
                PDPage currentPage = new PDPage(PDRectangle.A4);
                document.addPage(currentPage);

                float pageHeight = currentPage.getMediaBox().getHeight();
                float pageWidth  = currentPage.getMediaBox().getWidth();
                float textWidth  = pageWidth - 2 * MARGIN;
                float yStart     = pageHeight - MARGIN;

                // Holder so we can swap pages mid-render
                final float[] y = { yStart };
                final PDPage[] page = { currentPage };
                final PDPageContentStream[] cs = {
                    new PDPageContentStream(document, currentPage)
                };

                // Helper: finish current stream, open a new page/stream, reset y
                final Runnable newPage = () -> {
                    try {
                        addBranding(cs[0], pageWidth);
                        cs[0].close();
                        page[0] = new PDPage(PDRectangle.A4);
                        document.addPage(page[0]);
                        cs[0] = new PDPageContentStream(document, page[0]);
                        y[0] = yStart;
                    } catch (IOException e) {
                        throw new RuntimeException("Page break failed", e);
                    }
                };

                String[] lines = notes.split("\n");
                for (String rawLine : lines) {
                    // Determine font metrics for this line
                    LineStyle style = getLineStyle(rawLine);
                    String cleanedLine = cleanText(rawLine);
                    List<String> wrapped = wrapText(cleanedLine, style.font, style.fontSize, textWidth);

                    // Space needed = all wrapped sub-lines + section spacing
                    float needed = wrapped.size() * (style.fontSize + LINE_SPACING_EXTRA)
                            + style.extraTopPadding + SECTION_SPACING;

                    // If not enough room, start a new page
                    if (y[0] - needed < MARGIN) {
                        newPage.run();
                    }

                    // Apply extra top padding for section headers
                    y[0] -= style.extraTopPadding;

                    // Draw each wrapped sub-line
                    for (String wrappedLine : wrapped) {
                        if (y[0] < MARGIN + style.fontSize) {
                            newPage.run();
                        }
                        cs[0].setNonStrokingColor(style.color);
                        cs[0].beginText();
                        cs[0].setFont(style.font, style.fontSize);
                        cs[0].newLineAtOffset(MARGIN, y[0]);
                        cs[0].showText(wrappedLine);
                        cs[0].endText();
                        y[0] -= (style.fontSize + LINE_SPACING_EXTRA);
                    }

                    y[0] -= SECTION_SPACING;
                }

                // Close final content stream with branding
                addBranding(cs[0], pageWidth);
                cs[0].close();

                document.save(destFile);
            }
            return destFile;

        } catch (Exception e) {
            logger.error("PDF generation failed: {}", e.getMessage(), e);
            throw new RuntimeException("PDF generation failed: " + e.getMessage());
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────

    private void addBranding(PDPageContentStream cs, float pageWidth) throws IOException {
        cs.setNonStrokingColor(new Color(63, 81, 181));
        cs.beginText();
        cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 10);
        cs.newLineAtOffset(pageWidth - 150, 20);
        cs.showText("Powered by StudySphere");
        cs.endText();
    }

    private static class LineStyle {
        float fontSize;
        PDType1Font font;
        Color color;
        float extraTopPadding;

        LineStyle(float fontSize, PDType1Font font, Color color, float extraTopPadding) {
            this.fontSize = fontSize;
            this.font = font;
            this.color = color;
            this.extraTopPadding = extraTopPadding;
        }
    }

    private LineStyle getLineStyle(String line) {
        if (line.startsWith("# ")) {
            return new LineStyle(20,
                    new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD),
                    new Color(33, 33, 33), 14f);
        } else if (line.startsWith("## ")) {
            return new LineStyle(17,
                    new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD),
                    new Color(66, 66, 66), 10f);
        } else if (line.startsWith("### ")) {
            return new LineStyle(14,
                    new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD),
                    new Color(100, 100, 100), 6f);
        } else if (line.contains("**")) {
            return new LineStyle(12,
                    new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD),
                    new Color(50, 50, 50), 0f);
        } else {
            return new LineStyle(12,
                    new PDType1Font(Standard14Fonts.FontName.HELVETICA),
                    new Color(60, 60, 60), 0f);
        }
    }

    private List<String> wrapText(String text, PDType1Font font, float fontSize, float width) throws IOException {
        List<String> result = new ArrayList<>();
        if (text == null || text.isEmpty()) {
            result.add("");
            return result;
        }
        String[] words = text.split(" ");
        StringBuilder currentLine = new StringBuilder();

        for (String word : words) {
            String trial = currentLine.length() == 0 ? word : currentLine + " " + word;
            float lineWidth;
            try {
                lineWidth = fontSize * font.getStringWidth(trial) / 1000f;
            } catch (Exception e) {
                // Non-encodable chars — skip word
                continue;
            }
            if (lineWidth > width && currentLine.length() > 0) {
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
        if (text == null || text.isEmpty()) return "";
        // Strip markdown syntax characters
        text = text.replaceAll("^#{1,6}\\s*", "");
        text = text.replaceAll("\\*\\*", "");
        text = text.replaceAll("\\*", "");
        text = text.replaceAll("^[-*]\\s+", "• ");
        // Replace common Unicode typographic characters
        StringBuilder sb = new StringBuilder();
        for (char c : text.toCharArray()) {
            if (c <= 127) {
                sb.append(c);
            } else if (c == '\u2019' || c == '\u2018') {
                sb.append('\'');
            } else if (c == '\u201c' || c == '\u201d') {
                sb.append('"');
            } else if (c == '\u2022' || c == '\u00b7') {
                sb.append('*');
            } else if (c == '\u2013' || c == '\u2014') {
                sb.append('-');
            } else if (c == '\u00e2') {
                sb.append('a');
            } else {
                sb.append(' ');
            }
        }
        return sb.toString().trim();
    }
}
