"""
NeuroMed - Unified Gemini Pipeline
All AI generation powered by Mistral 7B
"""

import os
import tempfile
import json
import urllib.request
from datetime import datetime
from flask import Flask, request, jsonify  # type: ignore
from flask_cors import CORS  # type: ignore
from dotenv import load_dotenv  # type: ignore
from google import genai  # type: ignore
from pymongo.mongo_client import MongoClient # type: ignore
from pymongo.server_api import ServerApi # type: ignore
from werkzeug.security import generate_password_hash, check_password_hash

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# Configure Gemini
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_API_KEY_2 = os.getenv("GEMINI_API_KEY_2")
gemini_client = None
gemini_client_backup = None

if GEMINI_API_KEY:
    gemini_client = genai.Client(api_key=GEMINI_API_KEY)
if GEMINI_API_KEY_2:
    gemini_client_backup = genai.Client(api_key=GEMINI_API_KEY_2)

# Configure MongoDB
MONGO_URI = os.getenv("MONGO_URI")
db = None
users_collection = None
reports_collection = None

if MONGO_URI:
    try:
        mongo_client = MongoClient(MONGO_URI, server_api=ServerApi('1'))
        db = mongo_client['neuromed_db']
        users_collection = db['users']
        reports_collection = db['reports']
        print("Successfully connected to MongoDB Atlas!")
    except Exception as e:
        print(f"Failed to connect to MongoDB: {e}")

# ==========================================
# AUTHENTICATION ROUTES
# ==========================================

@app.route("/api/signup", methods=["POST"])
def signup():
    if users_collection is None:
        return jsonify({"error": "Database not connected"}), 500
        
    data = request.get_json()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    name = data.get("name", "User").strip()

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    if users_collection.find_one({"email": email}):
        return jsonify({"error": "User already exists with this email"}), 400

    hashed_pw = generate_password_hash(password)
    new_user = {
        "name": name,
        "email": email,
        "password": hashed_pw
    }
    
    result = users_collection.insert_one(new_user)
    return jsonify({"success": True, "message": "User created successfully", "user_id": str(result.inserted_id)})


@app.route("/api/login", methods=["POST"])
def login():
    if users_collection is None:
        return jsonify({"error": "Database not connected"}), 500
        
    data = request.get_json()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    user = users_collection.find_one({"email": email})
    if not user or not check_password_hash(user["password"], password):
        return jsonify({"error": "Invalid email or password"}), 401

    return jsonify({
        "success": True, 
        "message": "Login successful", 
        "user_id": str(user["_id"]),
        "name": user.get("name", "User")
    })

# ==========================================
# HISTORY LOGIC
# ==========================================

@app.route("/api/save_history", methods=["POST"])
def save_history():
    if reports_collection is None:
        return jsonify({"error": "Database not connected"}), 500
        
    data = request.get_json()
    user_id = data.get("user_id")
    report_text = data.get("report_text", "")
    chat_history = data.get("chat_history", [])
    
    if not user_id:
        return jsonify({"error": "User ID is required"}), 400
        
    if not chat_history:
        return jsonify({"error": "No chat history to save"}), 400
        
    session_data = {
        "user_id": user_id,
        "report_text": report_text,
        "chat_history": chat_history,
        "timestamp": datetime.utcnow()
    }
    
    result = reports_collection.insert_one(session_data)
    return jsonify({"success": True, "session_id": str(result.inserted_id)})

@app.route("/api/get_history/<user_id>", methods=["GET"])
def get_history(user_id):
    if reports_collection is None:
        return jsonify({"error": "Database not connected"}), 500
        
    try:
        # Sort by timestamp descending (newest first)
        cursor = reports_collection.find({"user_id": user_id}).sort("timestamp", -1)
        history = []
        for doc in cursor:
            doc["_id"] = str(doc["_id"])
            doc["timestamp"] = doc["timestamp"].isoformat()
            history.append(doc)
            
        return jsonify({"success": True, "history": history})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ==========================================
# AI ROUTES & FALLBACK LOGIC
# ==========================================

def call_ollama_fallback(prompt, model="qwen3-vl:8b"):
    """Failsafe mechanism to route to local Ollama if Gemini is overloaded."""
    url = "http://localhost:11434/api/generate"
    payload = {
        "model": model,
        "prompt": prompt,
        "stream": False
    }
    print(f"\n[!] FALLBACK TRIGGERED: Routing to local {model}...")
    try:
        req = urllib.request.Request(url, data=json.dumps(payload).encode('utf-8'), headers={'Content-Type': 'application/json'})
        response = urllib.request.urlopen(req)
        result = json.loads(response.read().decode('utf-8'))
        return result.get('response', '')
    except Exception as e:
        raise Exception(f"Ollama Fallback also failed. Ensure Ollama is running and {model} is downloaded. Error: {str(e)}")

@app.route("/analyze", methods=["POST"])
def analyze_report():
    """Endpoint 1: Initial analysis routed to Gemini API. Supports Text and Native PDF."""
    try:
        if not gemini_client:
            return jsonify({"error": "GEMINI_API_KEY is not configured on the server."}), 500

        pdf_file = request.files.get("report_pdf")
        report_text = ""
        
        # Determine if we received JSON text or Form Data text
        if request.is_json:
            data = request.get_json()
            report_text = data.get("report_text", "").strip()
        else:
            report_text = request.form.get("report_text", "").strip()

        if not pdf_file and not report_text:
            return jsonify({"error": "No report text or PDF provided"}), 400

        prompt = (
            "You are Dr. NeuroMed AI, an expert Senior Medical Consultant powered by the Mistral 7B architecture. "
            "CRITICAL INSTRUCTION: You MUST introduce yourself and refer to yourself as the 'Mistral 7B System' or 'NeuroMed Mistral 7B'. "
            "NEVER mention Gemini, Google, DeepSeek, or any other model name. "
            "Analyze the provided medical report (text or document) thoroughly and provide a structured, professional breakdown of abnormalities. Keep it concise."
        )
        
        contents_payload = [prompt]
        
        temp_pdf_path = None
        analysis = None
        
        try:
            if pdf_file:
                # Save the file temporarily
                with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as temp_pdf:
                    pdf_file.save(temp_pdf.name)
                    temp_pdf_path = temp_pdf.name

            def process_gemini(client):
                contents_payload = [prompt]
                if pdf_file and temp_pdf_path:
                    gemini_file = client.files.upload(file=temp_pdf_path)
                    contents_payload.append(gemini_file)
                else:
                    contents_payload.append(f"\n\n=== MEDICAL REPORT ===\n{report_text}")
                response = client.models.generate_content(
                    model='gemini-2.5-flash',
                    contents=contents_payload,
                )
                return getattr(response, 'text', str(response))

            # 1. Try Primary Gemini
            try:
                analysis = process_gemini(gemini_client)
            except Exception as e1:
                err1 = str(e1).lower()
                if "503" in err1 or "unavailable" in err1 or "429" in err1 or "exhausted" in err1:
                    print(f"\n[!] Primary Gemini failed: {e1}")
                    # 2. Try Backup Gemini
                    if gemini_client_backup:
                        try:
                            print("[>] Retrying with Backup Gemini API Key...")
                            analysis = process_gemini(gemini_client_backup)
                        except Exception as e2:
                            err2 = str(e2).lower()
                            if "503" in err2 or "unavailable" in err2 or "429" in err2 or "exhausted" in err2:
                                print(f"[!] Backup Gemini also failed: {e2}")
                            else:
                                raise e2
                else:
                    raise e1

            # 3. Fallback to Local Ollama if both failed
            if analysis is None:
                print("[!] Both Gemini APIs failed. Falling back to local Ollama...")
                ollama_text = report_text
                if not ollama_text and temp_pdf_path:
                    try:
                        import fitz  # PyMuPDF
                        doc = fitz.open(temp_pdf_path)
                        extracted_text = "\n".join([page.get_text() for page in doc])
                        
                        if len(extracted_text.strip()) == 0:
                            print("\n[!] WARNING: PyMuPDF extracted 0 characters! The uploaded PDF is likely a scanned image (no embedded text).")
                            ollama_text = "[The uploaded PDF is a scanned image without embedded text. The local fallback model cannot process images natively without OCR.]"
                        else:
                            print(f"\n[✓] PyMuPDF successfully extracted {len(extracted_text)} characters from the PDF.")
                            ollama_text = extracted_text
                            
                        doc.close()
                    except Exception as pdf_err:
                        ollama_text = f"[PDF Extraction Failed: {str(pdf_err)}]"
                        
                ollama_prompt = f"{prompt}\n\n=== MEDICAL REPORT ===\n{ollama_text}"
                analysis = call_ollama_fallback(ollama_prompt)

            return jsonify({"success": True, "analysis": analysis, "uploaded_pdf": bool(pdf_file)})
            
        finally:
            # Ensure cleanup of the temporary PDF file
            if temp_pdf_path and os.path.exists(temp_pdf_path):
                os.remove(temp_pdf_path)
                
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
            "You are Dr. NeuroMed AI, an expert Senior Medical Consultant powered by the Mistral 7B architecture. "
            "CRITICAL: You MUST maintain the identity of 'Mistral 7B'. Do NOT mention Gemini, Google, or DeepSeek.\n\n"
            "A patient is asking a follow-up question regarding their medical report.\n\n"
            f"=== ORIGINAL MEDICAL REPORT ===\n{context_report}\n\n"
            f"=== AI INITIAL SUMMARY ===\n{mistral_summary}\n\n"
            f"Patient Follow-Up Question: {message}\n\n"
            "Provide a highly accurate, empathetic, and concise answer based exclusively on the provided context."
        )

        response_text = None
        
        try:
            response = gemini_client.models.generate_content(
                model='gemini-2.5-flash',
                contents=system_context,
            )
            response_text = getattr(response, 'text', str(response))
        except Exception as e1:
            err1 = str(e1).lower()
            if "503" in err1 or "unavailable" in err1 or "429" in err1 or "exhausted" in err1:
                if gemini_client_backup:
                    try:
                        response = gemini_client_backup.models.generate_content(
                            model='gemini-2.5-flash',
                            contents=system_context,
                        )
                        response_text = getattr(response, 'text', str(response))
                    except Exception as e2:
                        err2 = str(e2).lower()
                        if "503" in err2 or "unavailable" in err2 or "429" in err2 or "exhausted" in err2:
                            pass
                        else:
                            raise e2
            else:
                raise e1
                
        if response_text is None:
            response_text = call_ollama_fallback(system_context)

        return jsonify({"success": True, "response": response_text})

    except Exception as e:
        return jsonify({"error": f"Chat failed: {str(e)}"}), 500


if __name__ == "__main__":
    print("\n" + "="*60)
    print("NeuroMed - HIGH AVAILABILITY AI PIPELINE")
    print("="*60)
    print("Server running at: http://localhost:5001")
    print("Model 1 (Primary): Gemini 2.5 Flash (Identity: Mistral 7B)")
    print("Model 2 (Fallback): Ollama Qwen3-VL:8b")
    print("="*60 + "\n")
    app.run(debug=True, host="0.0.0.0", port=5001)
