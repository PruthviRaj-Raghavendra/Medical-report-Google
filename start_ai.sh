#!/bin/bash
echo "=========================================="
echo "Starting NeuroMed AI Servers..."
echo "=========================================="

echo "1. Booting up Ollama daemon for Mistral 7B..."
ollama serve >/dev/null 2>&1 &

echo "2. Booting up Python Flask Backend on Port 5001..."
cd "medical report google" || exit
python app.py &

echo "Both AI Servers are now running in the background!"
echo "You can safely close this terminal if you wish. The Python and Ollama APIs are actively listening for connections."
