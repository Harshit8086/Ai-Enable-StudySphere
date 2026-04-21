from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import torch
from transformers import AutoProcessor, BarkModel
import scipy.io.wavfile as wavfile
import numpy as np
import base64
import io
import os
import uuid
from gtts import gTTS

app = FastAPI(title="A4F Local TTS Service")

# Device configuration
device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Loading Bark TTS model on {device}...")

# Load models (Bark is more "human" than gTTS)
# Using 'small' model for memory efficiency
try:
    processor = AutoProcessor.from_pretrained("suno/bark-small")
    model = BarkModel.from_pretrained("suno/bark-small").to(device)
    HAS_BARK = True
    print("Bark TTS loaded successfully")
except Exception as e:
    print(f"Bark load failed: {e}. Falling back to gTTS only.")
    HAS_BARK = False

class TTSRequest(BaseModel):
    text: str
    voice: str = "alloy"  # alloy, echo, fable, onyx, nova, shimmer

@app.post("/synthesize-base64")
async def synthesize_base64(request: TTSRequest):
    if not request.text:
        raise HTTPException(status_code=400, detail="Text is required")

    try:
        # Detect if Hindi (very basic check for Devanagari range)
        has_hindi = any("\u0900" <= char <= "\u097F" for char in request.text)
        
        # Use gTTS for Hindi or if Bark is not available
        if has_hindi or not HAS_BARK:
            lang = 'hi' if has_hindi else 'en'
            tts = gTTS(text=request.text, lang=lang, slow=False)
            audio_fp = io.BytesIO()
            tts.write_to_fp(audio_fp)
            audio_fp.seek(0)
            audio_b64 = base64.b64encode(audio_fp.read()).decode("utf-8")
            return {"audio": audio_b64, "format": "mp3"}

        # Bark for premium English voice
        inputs = processor(request.text, voice_preset="v2/en_speaker_6")
        inputs = {k: v.to(device) for k, v in inputs.items()}
        
        with torch.no_grad():
            audio_array = model.generate(**inputs)
            audio_array = audio_array.cpu().numpy().squeeze()

        # Convert to 16-bit PCM WAV
        audio_array = (audio_array * 32767).astype(np.int16)
        
        # Write to memory
        byte_io = io.BytesIO()
        wavfile.write(byte_io, 24000, audio_array)
        byte_io.seek(0)
        
        audio_b64 = base64.b64encode(byte_io.read()).decode("utf-8")
        return {"audio": audio_b64, "format": "wav"}

    except Exception as e:
        print(f"TTS Error: {e}")
        # Final fallback to gTTS
        try:
            tts = gTTS(text=request.text, lang='en', slow=False)
            audio_fp = io.BytesIO()
            tts.write_to_fp(audio_fp)
            audio_fp.seek(0)
            audio_b64 = base64.b64encode(audio_fp.read()).decode("utf-8")
            return {"audio": audio_b64, "format": "mp3"}
        except:
            raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    print("A4F Local TTS initialized successfully")
    uvicorn.run(app, host="0.0.0.0", port=8001)
