import requests
import base64

try:
    print("Testing /health...")
    health = requests.get("http://localhost:8001/health")
    print("Health:", health.json())

    print("\nTesting /synthesize...")
    resp = requests.post("http://localhost:8001/synthesize", json={"text": "Hello, this is a test.", "voice": "alloy"})
    print("Synthesize status:", resp.status_code)
    print("Content type:", resp.headers.get("Content-Type"))
    
    print("\nTesting /synthesize-base64...")
    resp_b64 = requests.post("http://localhost:8001/synthesize-base64", json={"text": "Base64 test.", "voice": "alloy"})
    data = resp_b64.json()
    print("Base64 format:", data.get("format"))
    print("Audio length (chars):", len(data.get("audio", "")))
except Exception as e:
    print("Test failed:", e)
