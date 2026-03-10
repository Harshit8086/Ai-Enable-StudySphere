"""
A4F Local TTS Service — Text-to-Speech using a4f-local library
Runs on http://localhost:8001
"""
import io
import base64
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
from a4f_local import A4F

app = FastAPI(title="A4F Local TTS Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize A4F client
try:
    client = A4F()
    A4F_AVAILABLE = True
    print("A4F Local TTS initialized successfully")
except Exception as e:
    print(f"A4F Local TTS initialization failed: {e}")
    A4F_AVAILABLE = False

# Fallback to gTTS if needed (though a4f-local is the primary)
from gtts import gTTS

# ── Voice definitions (from a4f-local/OpenAI) ─────────────────
VOICES = [
    {"id": "alloy", "name": "Alloy", "description": "Neutral, balanced voice", "gender": "neutral"},
    {"id": "echo", "name": "Echo", "description": "Confident, mature male voice", "gender": "male"},
    {"id": "fable", "name": "Fable", "description": "Narrative, expressive voice", "gender": "neutral"},
    {"id": "onyx", "name": "Onyx", "description": "Deep, authoritative male voice", "gender": "male"},
    {"id": "nova", "name": "Nova", "description": "Energetic, bright female voice", "gender": "female"},
    {"id": "shimmer", "name": "Shimmer", "description": "Clear, soft female voice", "gender": "female"},
]

class SynthesizeRequest(BaseModel):
    text: str
    voice: Optional[str] = "alloy"

@app.get("/voices")
def get_voices():
    """Return available TTS voices."""
    return VOICES

@app.post("/synthesize")
async def synthesize(request: SynthesizeRequest):
    """
    Synthesize text to speech using a4f-local.
    Returns audio as MP3 bytes.
    """
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is required")

    try:
        if A4F_AVAILABLE:
            audio_bytes = client.audio.speech.create(
                model="tts-1",
                input=text,
                voice=request.voice if request.voice in [v["id"] for v in VOICES] else "alloy"
            )
            return StreamingResponse(io.BytesIO(audio_bytes), media_type="audio/mpeg")
        else:
            # Fallback: gTTS
            tts = gTTS(text=text, lang='en', slow=False)
            audio_fp = io.BytesIO()
            tts.write_to_fp(audio_fp)
            audio_fp.seek(0)
            return StreamingResponse(audio_fp, media_type="audio/mp3")

    except Exception as e:
        print(f"TTS synthesis error: {e}")
        # Final fallback to gTTS
        try:
            tts = gTTS(text=text, lang='en', slow=False)
            audio_fp = io.BytesIO()
            tts.write_to_fp(audio_fp)
            audio_fp.seek(0)
            return StreamingResponse(audio_fp, media_type="audio/mp3")
        except Exception as e2:
            raise HTTPException(status_code=500, detail=f"TTS failed: {str(e2)}")

@app.post("/synthesize-base64")
async def synthesize_base64(request: SynthesizeRequest):
    """
    Synthesize text to speech and return base64-encoded audio.
    Used by the whisper_service pipeline.
    """
    text = request.text.strip()
    if not text:
        return {"audio": "", "format": "mp3"}

    try:
        if A4F_AVAILABLE:
            audio_bytes = client.audio.speech.create(
                model="tts-1",
                input=text,
                voice=request.voice if request.voice in [v["id"] for v in VOICES] else "alloy"
            )
            audio_b64 = base64.b64encode(audio_bytes).decode("utf-8")
            return {"audio": audio_b64, "format": "mp3"}
        else:
            tts = gTTS(text=text, lang='en', slow=False)
            audio_fp = io.BytesIO()
            tts.write_to_fp(audio_fp)
            audio_fp.seek(0)
            audio_b64 = base64.b64encode(audio_fp.read()).decode("utf-8")
            return {"audio": audio_b64, "format": "mp3"}

    except Exception as e:
        print(f"TTS base64 error: {e}")
        # Fallback
        tts = gTTS(text=text, lang='en', slow=False)
        audio_fp = io.BytesIO()
        tts.write_to_fp(audio_fp)
        audio_fp.seek(0)
        audio_b64 = base64.b64encode(audio_fp.read()).decode("utf-8")
        return {"audio": audio_b64, "format": "mp3"}

@app.get("/health")
def health():
    return {
        "status": "ok",
        "a4f_available": A4F_AVAILABLE,
        "fallback": "gTTS" if not A4F_AVAILABLE else None,
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
