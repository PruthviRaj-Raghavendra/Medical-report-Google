import os
import sys
from dotenv import load_dotenv
from google import genai

load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    print("API Key not found in .env")
    sys.exit(1)

print(f"Testing API Key: {api_key[:10]}...")

try:
    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents='Say hello world in 1 word.'
    )
    print("SUCCESS! Gemini returned:", response.text)
except Exception as e:
    print("ERROR! Gemini API failed:")
    print(str(e))
