import os
import uuid
import whisper
import torch
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import subprocess
import json
import re
from deep_translator import GoogleTranslator
from groq import Groq
from gtts import gTTS
import base64
import io

# Add the explicit ffmpeg path to the environment PATH so Whisper can find it
ffmpeg_dir = r"C:\Users\hp\AppData\Local\Microsoft\WinGet\Packages\yt-dlp.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-N-122609-g364d5dda91-win64-gpl\bin"
os.environ["PATH"] += os.pathsep + ffmpeg_dir

app = FastAPI(title="StudySphere Whisper & Caption Service")

# CORS Support
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load Whisper Model - using base for better multilingual support
# Using 'cuda' if available for performance
device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Loading Whisper base model on {device}...")
model = whisper.load_model("base", device=device)

UPLOAD_DIR = "uploads/temp"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Initialize translator
translator = GoogleTranslator(source="auto", target="en")

# Initialize Groq Client
# Using the key from the environment variable
client = Groq(api_key=os.getenv("GROQ_API_KEY", "your_groq_api_key_here"))


class YouTubeRequest(BaseModel):
    youtubeUrl: str


import httpx

ORPHEUS_TTS_URL = "http://localhost:8001"


def llm_call(system_prompt: str, user_content: str, max_tokens: int = 500) -> str:
    """Helper to call Llama-3.3-70B via Groq."""
    completion = client.chat.completions.create(
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_content},
        ],
        model="llama-3.3-70b-versatile",
        temperature=0.7,
        max_tokens=max_tokens,
    )
    return completion.choices[0].message.content.strip()


def clean_transcript_with_llm(raw_transcript: str) -> str:
    """Node 3 — Transcript Cleaner: Fix Whisper recognition errors."""
    system = (
        "The following text is generated from a speech-to-text system.\n"
        "Clean the transcription:\n"
        "- Fix grammar\n"
        "- Correct obvious recognition mistakes\n"
        "- Convert it into a clear question\n\n"
        "Return only the cleaned question. Nothing else."
    )
    return llm_call(system, f"Transcript:\n{raw_transcript}", max_tokens=200)


def generate_tutor_response(clean_question: str, context_str: str, tutor_instructions: str = None) -> str:
    """Node 4 — AI Tutor (Llama-3.3-70B): Generate teaching explanation."""
    if tutor_instructions:
        system = tutor_instructions
    else:
        system = (
            "You are a computer science tutor helping a student during a voice call.\n\n"
            "Rules:\n"
            "- Keep explanation under 150 words\n"
            "- Use simple sentences\n"
            "- Include one example\n"
            "- Speak naturally so it sounds good when read aloud\n"
            "- Use plain text only (no markdown, no bold, no bullet points)\n\n"
            "Response format:\n"
            "Explanation:\n<step-by-step explanation>\n\n"
            "Example:\n<simple example>\n\n"
            "Tip:\n<short helpful tip>"
        )
    user_msg = f"Context:\n{context_str}\n\nStudent question:\n{clean_question}"
    return llm_call(system, user_msg, max_tokens=500)


def format_for_speech(tutor_answer: str) -> str:
    """Node 5 — Speech Formatter: Make text sound natural when spoken."""
    system = (
        "Convert the AI tutor answer into natural spoken language.\n\n"
        "Speech style:\n"
        "- Friendly teacher\n"
        "- Conversational\n"
        "- Add natural pauses between sentences\n"
        "- Avoid long paragraphs\n"
        "- Remove any labels like 'Explanation:', 'Example:', 'Tip:'\n"
        "- Just return the spoken text, nothing else"
    )
    return llm_call(system, f"Text:\n{tutor_answer}", max_tokens=500)


async def synthesize_with_a4f(spoken_text: str) -> tuple[str, str]:
    """
    Node 6 — A4F TTS: Convert text to audio via tts_service.py (port 8001).
    Falls back to gTTS if A4F service is unavailable.
    Returns (base64_audio, format).
    """
    try:
        async with httpx.AsyncClient(timeout=30.0) as http_client:
            resp = await http_client.post(
                f"{ORPHEUS_TTS_URL}/synthesize-base64",
                json={"text": spoken_text, "voice": "alloy"},
            )
            if resp.status_code == 200:
                data = resp.json()
                return data["audio"], data.get("format", "mp3")
    except Exception as e:
        print(f"A4F TTS unavailable ({e}), falling back to gTTS")

    # Fallback: gTTS
    tts = gTTS(text=spoken_text, lang='en', slow=False)
    audio_fp = io.BytesIO()
    tts.write_to_fp(audio_fp)
    audio_fp.seek(0)
    audio_b64 = base64.b64encode(audio_fp.read()).decode('utf-8')
    return audio_b64, "mp3"


@app.post("/ai-tutor")
async def ai_tutor(
    sessionId: str = Form(...),
    audio: UploadFile = File(...),
    videoTitle: str = Form(None),
    notes: str = Form(None),
    quizJson: str = Form(None),
    tutorInstructions: str = Form(None),
):
    """
    Full AI Tutor Voice Pipeline:
      Node 1: Audio Input (microphone)
      Node 2: Whisper Speech-to-Text
      Node 3: Transcript Cleaner (Llama)
      Node 4: AI Tutor Response (Llama-3.3-70B)
      Node 5: Speech Formatter (Llama)
      Node 6: Orpheus TTS → audio
      Node 7: Return audio to frontend for playback
    """
    temp_audio_path = os.path.join(UPLOAD_DIR, f"temp_{sessionId}.wav")

    try:
        # ── Node 1 & 2: Save audio and transcribe with Whisper ──
        with open(temp_audio_path, "wb") as buffer:
            content = await audio.read()
            buffer.write(content)

        result = model.transcribe(temp_audio_path, fp16=(device == "cuda"))
        raw_transcript = str(result["text"]).strip() if result.get("text") else ""

        if not raw_transcript:
            return {"transcript": "", "answer": "I didn't quite catch that. Could you repeat?", "audio": ""}

        print(f"[Node 2] Whisper raw: {raw_transcript}")

        # ── Node 3: Clean transcript with Llama ──
        clean_question = clean_transcript_with_llm(raw_transcript)
        print(f"[Node 3] Cleaned: {clean_question}")

        # ── Node 4: AI Tutor generates explanation ──
        context_str = ""
        if videoTitle:
            context_str += f"Video Title: {videoTitle}\n"
        if notes:
            context_str += f"Study Notes: {notes}\n"
        if quizJson:
            context_str += f"Practice Quiz: {quizJson}\n"
        if not context_str:
            context_str = "No specific context provided."

        tutor_answer = generate_tutor_response(clean_question, context_str, tutor_instructions=tutorInstructions)
        print(f"[Node 4] Tutor answer: {tutor_answer[:100]}...")

        # ── Node 5: Format for natural speech ──
        spoken_text = format_for_speech(tutor_answer)
        print(f"[Node 5] Speech formatted: {spoken_text[:100]}...")

        # ── Node 6: A4F TTS (with gTTS fallback) ──
        audio_base64, audio_format = await synthesize_with_a4f(spoken_text)
        print(f"[Node 6] TTS done ({audio_format}), audio length: {len(audio_base64)} chars")

        # ── Node 7: Return to frontend ──
        return {
            "transcript": clean_question,
            "answer": tutor_answer,
            "audio": audio_base64,
            "audioFormat": audio_format,
        }

    except Exception as e:
        print(f"AI Tutor pipeline error: {e}")
        return {"error": str(e)}
    finally:
        if os.path.exists(temp_audio_path):
            os.remove(temp_audio_path)


def translate_to_english(text: str) -> str:
    """Translate text to English if not already in English"""
    if not text or len(str(text).strip()) < 5:
        return text

    try:
        text_str = str(text)
        # Use Google Translator to detect and translate
        translated = translator.translate(text_str)
        return translated if translated else text_str
    except Exception as e:
        print(f"Translation error: {e}")
        return text


def clean_transcript(text: str) -> str:
    """Clean up garbled characters and encoding issues"""
    if not text:
        return text

    # Remove common encoding artifacts
    text = re.sub(r"[^\x00-\x7F\u0080-\uFFFF]+", " ", text)  # Keep only valid chars

    # Fix common misrecognitions
    replacements = {
        "ھ": "b",
        "ځ": "c",
        "ک": "k",
        "گ": "g",
        "پ": "p",
        "ٹ": "t",
        "ڈ": "d",
        "ر": "r",
        "ل": "l",
        "ن": "n",
        "م": "m",
        "س": "s",
        "ف": "f",
        "ق": "q",
        "و": "w",
        "ش": "sh",
        "چ": "ch",
        "ض": "z",
        "ظ": "z",
        "غ": "g",
        "ع": "a",
        "ہ": "h",
        "ء": "",
        "ی": "y",
        "ٹ": "t",
        "ڑ": "r",
        "خ": "kh",
        "ح": "h",
        "ج": "j",
        "ز": "z",
        "ژ": "zh",
        "ف": "f",
        "ق": "q",
        "ک": "k",
        "گ": "g",
        "ل": "l",
        "م": "m",
        "ن": "n",
        "و": "o",
        "ے": "e",
        "ہ": "a",
        "ي": "y",
        "ة": "t",
        "ؤ": "w",
        "ئ": "y",
    }

    # Apply specific replacements for common issues
    for old, new in replacements.items():
        text = text.replace(old, new)

    # Clean up extra spaces
    text = re.sub(r"\s+", " ", text)

    return text.strip()

    try:
        # Detect language using Whisper
        import whisper
        import tempfile

        # Save text to temp file for language detection
        with tempfile.NamedTemporaryFile(
            mode="w", suffix=".txt", delete=False, encoding="utf-8"
        ) as f:
            f.write(text[:1000])  # Use first 1000 chars for detection
            temp_path = f.name

        try:
            # Use Whisper to detect language
            audio = whisper.load_audio(temp_path)
            audio = whisper.pad_or_trim(audio)

            mel = whisper.log_mel_spectrogram(audio, n_mels=model.dims.n_mels).to(
                model.device
            )
            _, probs = model.detect_language(mel)
            detected_lang = max(probs, key=probs.get)

            print(f"Detected language: {detected_lang}")

            if detected_lang != "en":
                print(f"Translating from {detected_lang} to English...")
                translated = translator.translate(text)
                return translated
            return text
        finally:
            os.unlink(temp_path)
    except Exception as e:
        print(f"Language detection/translation error: {e}")
        return text


def clean_vtt(vtt_content: str) -> str:
    # Remove WEBVTT header
    text = re.sub(r"(?s)WEBVTT.*?\n\n", "", vtt_content)
    # Remove timestamps
    text = re.sub(
        r"\d{2}:\d{2}:\d{2}\.\d{3} --> \d{2}:\d{2}:\d{2}\.\d{3}.*?\n", "", text
    )
    # Remove metadata tags
    text = re.sub(r"<[^>]*>", "", text)
    # Remove extra whitespace
    text = re.sub(r"\n+", " ", text)
    return text.strip()


@app.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    file_id = str(uuid.uuid4())
    extension = os.path.splitext(file.filename or ".wav")[1]
    file_path = os.path.join(UPLOAD_DIR, f"{file_id}{extension}")

    try:
        # Save uploaded file
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)

        # Transcribe using Whisper
        # fp16=False if on CPU to avoid warnings/errors
        result = model.transcribe(file_path, fp16=(device == "cuda"))

        text = str(result["text"]) if result.get("text") else ""
        language = result.get("language", "en")
        print(f"Transcribed language: {language}")

        # Clean up garbled characters
        text = clean_transcript(text)

        # Translate to English if not already English
        if language and language != "en" and text:
            print(f"Translating from {language} to English...")
            text = translate_to_english(text)

        return {"text": text, "language": language}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(file_path):
            os.remove(file_path)


@app.post("/extract-captions")
async def extract_captions(request: YouTubeRequest):
    url = request.youtubeUrl
    base_name = str(uuid.uuid4())
    output_template = os.path.join(UPLOAD_DIR, base_name)

    try:
        # 1. Check available subtitles
        check_cmd = ["yt-dlp", "--list-subs", url]
        list_subs = subprocess.check_output(
            check_cmd, stderr=subprocess.STDOUT
        ).decode()

        # Check for English captions first
        has_en_subs = "en:" in list_subs or "English" in list_subs
        has_auto_subs = "Available automatic captions" in list_subs

        if not has_en_subs and not has_auto_subs:
            return {"captionsFound": False}

        # 2. Download subtitles - try English first, then any available
        subtitle_lang = "en" if has_en_subs else "a.en"  # Try auto-english

        dl_cmd = [
            "yt-dlp",
            "--write-auto-sub" if not has_en_subs else "--write-sub",
            "--skip-download",
            "--sub-lang",
            subtitle_lang,
            "--sub-format",
            "vtt",
            "-o",
            output_template,
            url,
        ]
        subprocess.run(dl_cmd, check=True)

        # Find the generated VTT file
        expected_file = None
        for f in os.listdir(UPLOAD_DIR):
            if f.startswith(base_name) and f.endswith(".vtt"):
                expected_file = os.path.join(UPLOAD_DIR, f)
                break

        if not expected_file or not os.path.exists(expected_file):
            return {"captionsFound": False}

        with open(expected_file, "r", encoding="utf-8") as f:
            vtt_content = f.read()

        clean_text = clean_vtt(vtt_content)

        # Clean up garbled characters
        clean_text = clean_transcript(clean_text)

        # Translate to English if needed (for auto-captions)
        if not has_en_subs and clean_text:
            print("Translating captions to English...")
            clean_text = translate_to_english(clean_text)

        # Cleanup
        os.remove(expected_file)

        return {"captionsFound": True, "text": clean_text}

    except Exception as e:
        return {"captionsFound": False, "error": str(e)}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
