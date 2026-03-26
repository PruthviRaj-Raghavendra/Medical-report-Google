const fs = require('fs');
const path = require('path');

const sampleRate = 44100;
const duration = 0.5; // 0.5 seconds
const numSamples = sampleRate * duration;
const buffer = Buffer.alloc(44 + numSamples * 2);

// Write WAV header
buffer.write('RIFF', 0);
buffer.writeUInt32LE(36 + numSamples * 2, 4);
buffer.write('WAVE', 8);
buffer.write('fmt ', 12);
buffer.writeUInt32LE(16, 16);
buffer.writeUInt16LE(1, 20);
buffer.writeUInt16LE(1, 22);
buffer.writeUInt32LE(sampleRate, 24);
buffer.writeUInt32LE(sampleRate * 2, 28);
buffer.writeUInt16LE(2, 32);
buffer.writeUInt16LE(16, 34);
buffer.write('data', 36);
buffer.writeUInt32LE(numSamples * 2, 40);

// Generate futuristic high-tech lock-in chime
for (let i = 0; i < numSamples; i++) {
  const t = i / sampleRate;
  // fast decay envelope
  const env = Math.exp(-t * 15); 
  // major chord / high frequency beep
  const val = (Math.sin(t * Math.PI * 2 * 1046.50) + Math.sin(t * Math.PI * 2 * 1318.51) + Math.sin(t * Math.PI * 2 * 1567.98)) / 3;
  const sample = Math.max(-32768, Math.min(32767, val * env * 32767 * 0.5));
  buffer.writeInt16LE(sample, 44 + i * 2);
}

const outDir = path.join(__dirname, 'neuromed-app', 'public');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

fs.writeFileSync(path.join(outDir, 'chime.wav'), buffer);
console.log('chime.wav generated successfully.');
