import os
import sys
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")

client = genai.Client(api_key=api_key)

print("Creating dummy PDF...")
dummy_pdf_path = "dummy.pdf"
with open(dummy_pdf_path, "w") as f:
    f.write("%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n4 0 obj\n<< /Length 44 >>\nstream\nBT\n/F1 24 Tf\n100 700 Td\n(Hello World) Tj\nET\nendstream\nendobj\n5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000223 00000 n \n0000000318 00000 n \ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n367\n%%EOF")

try:
    print("Uploading file to Gemini...")
    gemini_file = client.files.upload(file=dummy_pdf_path)
    print("File uploaded successfully. Name:", gemini_file.name)
    
    print("Generating content...")
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=["Analyze this document.", gemini_file]
    )
    print("SUCCESS:", response.text)
except Exception as e:
    print("FAILED with exception:")
    print(repr(e))
    
if os.path.exists(dummy_pdf_path):
    os.remove(dummy_pdf_path)
