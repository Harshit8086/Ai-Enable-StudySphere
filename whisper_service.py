import os
import uuid
import whisper
import torch
import traceback
from dotenv import load_dotenv

# Load environment variables
load_dotenv()
from fastapi import FastAPI, UploadFile, File, HTTPException, Form, WebSocket, WebSocketDisconnect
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
ffmpeg_dir = r"C:\Users\Admin\AppData\Local\Microsoft\WinGet\Packages\yt-dlp.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-N-123074-g4e32fb4c2a-win64-gpl\bin"
if os.path.exists(ffmpeg_dir):
    os.environ["PATH"] = ffmpeg_dir + os.pathsep + os.environ["PATH"]

app = FastAPI(title="StudySphere Whisper & Caption Service")

# CORS Support
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load Whisper Model - 'turbo' (large-v3-turbo) is recommended for speed + accuracy in multilingual/Hinglish
# If memory is low, 'small' is an alternative. Avoid 'base' for Hinglish.
device = "cuda" if torch.cuda.is_available() else "cpu"
model_name = "turbo" if device == "cuda" else "base"
print(f"Loading Whisper {model_name} model on {device}...")
model = whisper.load_model(model_name, device=device)

# initial_prompt helps Whisper handle technical terms and Hinglish mix (English + Hindi)
WHISPER_PROMPT = (
    "Hello, this is a study session. I might speak in English, Hindi, or a mix of both (Hinglish). "
    "Technical programming words like 'set', 'list', 'tuple', 'dictionary', 'variable', 'function', 'class', 'object', 'Java', 'Python', 'JavaScript', 'Spring Boot', 'SQL', 'database' are used frequently. "
    "'What is set?', 'Explain variables kya hote hain', 'Inheritance samjha do', 'What are strings in Python?'. "
    "Please transcribe accurately, preserving the language mix if any."
)

UPLOAD_DIR = "uploads/temp"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Initialize translator
translator = GoogleTranslator(source="auto", target="en")

# Initialize Groq Client
# Using the key from the environment variable
client = Groq(api_key=os.getenv("GROQ_API_KEY"))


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
        "- Convert it into a clear question\n"
        "- IMPORTANT: Maintain the original language of the user (English, Hindi, Hinglish, etc.). Do not translate.\n\n"
        "Return only the cleaned question in the original language. Nothing else."
    )
    return llm_call(system, f"Transcript:\n{raw_transcript}", max_tokens=200)


def generate_tutor_response(
    clean_question: str, context_str: str, tutor_instructions: str | None = None
) -> str:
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
        # Detect if Hindi (very basic check for Devanagari range)
        has_hindi = any("\u0900" <= char <= "\u097F" for char in spoken_text)
        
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

    # Fallback: gTTS (handling Hindi)
    lang = 'hi' if any("\u0900" <= char <= "\u097F" for char in spoken_text) else 'en'
    tts = gTTS(text=spoken_text, lang=lang, slow=False)
    audio_fp = io.BytesIO()
    tts.write_to_fp(audio_fp)
    audio_fp.seek(0)
    audio_b64 = base64.b64encode(audio_fp.read()).decode("utf-8")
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
    temp_audio_path = os.path.join(UPLOAD_DIR, f"temp_{sessionId}_{uuid.uuid4().hex[:8]}.wav")

    try:
        # ── Node 1 & 2: Save audio and transcribe with Whisper ──
        with open(temp_audio_path, "wb") as buffer:
            content = await audio.read()
            buffer.write(content)

        # Transcribe using Whisper
        # fp16=False if on CPU; added initial_prompt for better accuracy
        result = model.transcribe(
            temp_audio_path, 
            fp16=(device == "cuda"),
            initial_prompt=WHISPER_PROMPT
        )
        raw_transcript = str(result["text"]).strip() if result.get("text") else ""

        if not raw_transcript:
            return {
                "transcript": "",
                "answer": "I didn't quite catch that. Could you repeat?",
                "audio": "",
            }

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

        tutor_answer = generate_tutor_response(
            clean_question, context_str, tutor_instructions=tutorInstructions
        )
        print(f"[Node 4] Tutor answer: {tutor_answer[:100]}...")

        # ── Node 5: Format for natural speech ──
        spoken_text = format_for_speech(tutor_answer)
        print(f"[Node 5] Speech formatted: {spoken_text[:100]}...")

        # ── Node 6: A4F TTS (with gTTS fallback) ──
        audio_base64, audio_format = await synthesize_with_a4f(spoken_text)
        print(
            f"[Node 6] TTS done ({audio_format}), audio length: {len(audio_base64)} chars"
        )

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


# Removed legacy clean_transcript logic to rely on Whisper 'turbo' and LLM-based cleaning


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

        file_size_mb = os.path.getsize(file_path) / (1024 * 1024)
        print(f"\n[STT] Received file: {file.filename} ({file_size_mb:.2f} MB)")
        print(f"[STT] Starting Whisper transcription (turbo model). This may take several minutes on CPU...")

        # Transcribe using Whisper
        # fp16=False if on CPU; added initial_prompt for better accuracy
        result = model.transcribe(
            file_path, 
            fp16=(device == "cuda"),
            initial_prompt=WHISPER_PROMPT
        )

        text = str(result["text"]) if result.get("text") else ""
        language = result.get("language", "en")
        print(f"Transcribed language: {language}")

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
        check_cmd = ["yt-dlp", "--js-runtimes", "node", "--list-subs", url]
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
            "--js-runtimes",
            "node",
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

        # Translate to English if needed (for auto-captions)
        if not has_en_subs and clean_text:
            print("Translating captions to English...")
            clean_text = translate_to_english(clean_text)

        # Cleanup
        os.remove(expected_file)

        return {"captionsFound": True, "text": clean_text}

    except Exception as e:
        return {"captionsFound": False, "error": str(e)}


@app.websocket("/ws/ai-tutor")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    print("[WS] Client connected")
    
    session_config = {
        "sessionId": None,
        "videoTitle": None,
        "notes": None,
        "quizJson": None,
        "tutorInstructions": None
    }
    audio_chunks = []
    temp_audio_path = None

    try:
        while True:
            message = await websocket.receive()
            
            if "bytes" in message:
                # Accumulate audio data
                audio_chunks.append(message["bytes"])
                continue
                
            if "text" in message:
                data = json.loads(message["text"])
                event_type = data.get("event")
                
                if event_type == "config":
                    session_config["sessionId"] = data.get("sessionId", session_config.get("sessionId"))
                    session_config["videoTitle"] = data.get("videoTitle", session_config.get("videoTitle"))
                    session_config["notes"] = data.get("notes", session_config.get("notes"))
                    session_config["quizJson"] = data.get("quizJson", session_config.get("quizJson"))
                    session_config["tutorInstructions"] = data.get("tutorInstructions", session_config.get("tutorInstructions"))
                    
                    print(f"[WS] Session configured: {session_config.get('sessionId')}")
                    await websocket.send_json({"event": "ready"})
                    await websocket.send_json({"event": "state", "state": "listening"})
                    continue

                # Speech end — process accumulated audio
                if event_type == "speech_end":
                    print(f"[WS] speech_end event received. Chunks to process: {len(audio_chunks)}")
                    if not audio_chunks:
                        print("[WS] No audio chunks to process, ignoring speech_end")
                        await websocket.send_json({"event": "state", "state": "listening"})
                        continue

                    # Signal thinking state
                    await websocket.send_json({"event": "state", "state": "thinking"})

                    # Node 1: Combine audio chunks into a single WAV file
                    sid = session_config.get("sessionId") or "unknown"
                    temp_audio_path = os.path.join(UPLOAD_DIR, f"ws_temp_{sid}_{uuid.uuid4().hex[:8]}.wav")

                    print(f"[WS Node 1] Combining {len(audio_chunks)} chunks into {temp_audio_path}")

                    combined_audio = b"".join(audio_chunks)
                    audio_chunks.clear()

                    # Write raw audio data as WAV
                    import wave
                    with wave.open(temp_audio_path, "wb") as wf:
                        wf.setnchannels(1)        # mono
                        wf.setsampwidth(2)        # 16-bit
                        wf.setframerate(16000)    # 16kHz
                        wf.writeframes(combined_audio)
                    print(f"[WS Node 1] Audio combined and saved to {temp_audio_path}")

                    try:
                        # Node 2: Whisper STT
                        print(f"[WS Node 2] Starting Whisper STT for {temp_audio_path}")
                        
                        # Dynamically add tutor context to help Whisper recognize technical terms
                        dynamic_prompt = WHISPER_PROMPT
                        if session_config.get("tutorInstructions"):
                            dynamic_prompt += f" Technical Context: {session_config['tutorInstructions']}"
                            
                        result = model.transcribe(
                            temp_audio_path, 
                            fp16=(device == "cuda"),
                            initial_prompt=dynamic_prompt
                        )
                        raw_transcript = str(result["text"]).strip() if result.get("text") else ""

                        if not raw_transcript:
                            print("[WS Node 2] Whisper returned no transcript.")
                            await websocket.send_json({"event": "answer", "text": "I didn't quite catch that. Could you repeat?", "audioBase64": "", "audioFormat": "mp3"})
                            await websocket.send_json({"event": "state", "state": "listening"})
                            continue

                        print(f"[WS Node 2] Whisper raw: {raw_transcript}")

                        # Node 3: Clean transcript
                        print(f"[WS Node 3] Cleaning transcript: '{raw_transcript[:50]}...'")
                        clean_question = clean_transcript_with_llm(raw_transcript)
                        print(f"[WS Node 3] Cleaned: {clean_question}")

                        # Send the user's transcript as a subtitle/event
                        await websocket.send_json({"event": "transcript", "text": clean_question})

                        # Node 4: Generate Tutor Answer
                        context_str = ""
                        if session_config.get("videoTitle"):
                            context_str += f"Video Title: {session_config['videoTitle']}\n"
                        if session_config.get("notes"):
                            context_str += f"Study Notes: {session_config['notes']}\n"
                        
                        tutor_answer = generate_tutor_response(
                            clean_question, 
                            context_str, 
                            tutor_instructions=session_config.get("tutorInstructions")
                        )
                        print(f"[WS Node 4] Tutor output: {tutor_answer[:100]}...")

                        # Signal speaking state
                        await websocket.send_json({"event": "state", "state": "speaking"})

                        # Node 5: Format for speech
                        spoken_text = format_for_speech(tutor_answer)
                        print(f"[WS Node 5] Spoken text: {spoken_text[:100]}...")

                        # Node 6: TTS
                        audio_base64, audio_format = await synthesize_with_a4f(spoken_text)
                        
                        # Send the full answer with audio
                        await websocket.send_json({
                            "event": "answer",
                            "text": tutor_answer,
                            "audioBase64": audio_base64,
                            "audioFormat": audio_format,
                        })
                        print("[WS Node 6] Answer with audio sent to client.")

                    except Exception as e:
                        print(f"[WS] Pipeline error: {e}")
                        traceback.print_exc()
                        await websocket.send_json({"event": "error", "message": str(e)})
                    finally:
                        if temp_audio_path and os.path.exists(temp_audio_path):
                            try:
                                os.remove(temp_audio_path)
                                print(f"[WS] Cleaned up temporary audio file: {temp_audio_path}")
                            except: pass
                        temp_audio_path = None

                    await websocket.send_json({"event": "state", "state": "listening"})
                    continue

                # Ping/keepalive
                if event_type == "ping":
                    await websocket.send_json({"event": "pong"})
                    continue

    except WebSocketDisconnect:
        print(f"[WS] Client disconnected: {session_config.get('sessionId')}")
    except Exception as e:
        print(f"[WS] Unexpected error: {e}")
        traceback.print_exc()
        try:
            await websocket.send_json({"event": "error", "message": "Server error"})
        except Exception:
            pass
    finally:
        # Cleanup temp files
        if temp_audio_path and os.path.exists(temp_audio_path):
            try:
                os.remove(temp_audio_path)
            except: pass


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
