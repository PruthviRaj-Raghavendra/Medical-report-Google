"""
NeuroMed - Strict Dual-LLM Pipeline
Initial: Mistral 7B (Ollama Local)
Follow-Up: Gemini 1.5 (Google GenAI)
"""

import os
import requests  # type: ignore
import re
from flask import Flask, request, jsonify  # type: ignore
from flask_cors import CORS  # type: ignore
from dotenv import load_dotenv  # type: ignore
from google import genai  # type: ignore

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# Configure Local Mistral 7B
OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "medical-mistral"

# Configure Gemini
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
gemini_client = None
if GEMINI_API_KEY:
    gemini_client = genai.Client(api_key=GEMINI_API_KEY)


def clean_response(text):
    """Remove hallucinated repetitions and number spam from Mistral output."""
    match = re.search(r'(\d+\.?\d*\s*(mg/dL|g/dL|mL/min|mL/dL|mgs/dL|mG/dL|U/L|bpm)[,.\s]*){3,}', text)
    if match:
        text = text[:match.start()].rstrip()

    sentences = re.split(r'(?<=[.!?])\s+', text)
    seen = set()
    unique = []
    if sentences:
        for s in sentences:
            str_s = str(s)
            if str_s.strip():
                normalized = str_s.strip().lower()[:60]  # type: ignore
                if normalized not in seen:
                    seen.add(normalized)
                    unique.append(str_s)  # type: ignore
    text = " ".join(unique)
    return text.strip()


def query_mistral(prompt):
    """Query the local Mistral model."""
    payload = {
        "model": MODEL_NAME,
        "prompt": prompt,
        "stream": False,
        "options": {
            "num_predict": 150,
            "temperature": 0.5,
            "repeat_penalty": 1.5
        }
    }
    response = requests.post(OLLAMA_URL, json=payload, timeout=120)
    if response.status_code != 200:
        raise Exception(f"Ollama error ({response.status_code}): {response.text}")
    
    result = response.json()
    raw = result.get("response", "No response generated.")
    return clean_response(raw)


@app.route("/analyze", methods=["POST"])
def analyze_report():
    """Endpoint 1: Initial analysis strictly routed to Mistral 7B."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data provided"}), 400

        report_text = data.get("report_text", "").strip()
        if not report_text:
            return jsonify({"error": "No report text provided"}), 400

        prompt = f"<s>[INST] Summarize this medical report:\n{report_text} [/INST]"
        analysis = query_mistral(prompt)

        return jsonify({"success": True, "analysis": analysis})
    except Exception as e:
        return jsonify({"error": f"Analysis failed: {str(e)}"}), 500


@app.route("/chat", methods=["POST"])
def chat_with_gemini():
    """Endpoint 2: Follow-up interaction strictly routed to Gemini API."""
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No payload provided"}), 400

        message = data.get("message", "").strip()
        context_report = data.get("context_report", "").strip()
        mistral_summary = data.get("mistral_summary", "").strip()

        if not message:
            return jsonify({"error": "No message provided"}), 400
        
        if not gemini_client:
            return jsonify({"error": "GEMINI_API_KEY is not configured on the server. Please check the Developer Instructions."}), 500

        # Construct comprehensive context for Gemini
        system_context = (
            "You are Dr. NeuroMed AI, an expert Senior Medical Consultant. "
            "A patient is asking a follow-up question regarding their medical report.\n\n"
            f"=== ORIGINAL MEDICAL REPORT ===\n{context_report}\n\n"
            f"=== AI INITIAL SUMMARY ===\n{mistral_summary}\n\n"
            f"Patient Follow-Up Question: {message}\n\n"
            "Provide a highly accurate, empathetic, and concise answer based exclusively on the provided context."
        )

        response = gemini_client.models.generate_content(
            model='gemini-2.5-flash',
            contents=system_context,
        )

        response_text = getattr(response, 'text', str(response))

        return jsonify({"success": True, "response": response_text})

    except Exception as e:
        return jsonify({"error": f"Gemini Chat failed: {str(e)}"}), 500


if __name__ == "__main__":
    print("\n" + "="*60)
    print("NeuroMed - STRICT DUAL-LLM PIPELINE")
    print("="*60)
    print("Server running at: http://localhost:5001")
    print("Model 1 (Analysis): medical-mistral (Ollama)")
    print(f"Model 2 (Chat): Gemini 2.5 Flash via Google GenAI")
    print("="*60 + "\n")
    app.run(debug=True, host="0.0.0.0", port=5001)
