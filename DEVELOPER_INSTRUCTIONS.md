# DEVELOPER INSTRUCTIONS: ENVIRONMENT SETUP

**URGENT: ACTION REQUIRED FOR DUAL-LLM PIPELINE**

The NeuroMed application relies on the Google Gemini API to power its medical Follow-Up Chat system (`app.py` -> `/chat`). 

To activate the Chat capabilities, you **must** supply a valid API key to the Flask backend context.

### Steps to Configure:
1. Navigate to the backend directory: `/Users/apple/Desktop/medical report google/medical report google/`
2. Create or edit the hidden environment configuration file by opening `.env`.
3. Add the following exact variable to this file, securely pasting your personal Google GenAI secret key:

`GEMINI_API_KEY=AIzaSyBpGAlbrWbFSvorspaKWS9vI88OKnBVf3E`

4. Once saved, the Flask daemon (running with `python app.py`) will automatically pull this key into context, unlocking the rigorous `gemini-2.5-flash` model inside the telemedicine view.

*(Do not commit `.env` to Version Control).*
