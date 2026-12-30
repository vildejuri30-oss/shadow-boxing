#!/usr/bin/env bash
set -euo pipefail
mkdir -p audio /tmp/kokoro
MODEL_URL="https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/kokoro-v1.0.int8.onnx"
VOICES_URL="https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/voices-v1.0.bin"
curl -fL --retry 3 "$MODEL_URL" -o /tmp/kokoro/kokoro-v1.0.int8.onnx
curl -fL --retry 3 "$VOICES_URL" -o /tmp/kokoro/voices-v1.0.bin
python3 - <<'PY'
import os
import soundfile as sf
from kokoro_onnx import Kokoro
model = "/tmp/kokoro/kokoro-v1.0.int8.onnx"
voices = "/tmp/kokoro/voices-v1.0.bin"
tts = Kokoro(model, voices)
commands = {
    "jab": "Jab",
    "double-jab": "Double jab",
    "one-two": "One two",
    "double-jab-cross": "Double jab cross",
    "cross": "Cross",
    "lead-hook": "Lead hook",
    "rear-hook": "Rear hook",
    "uppercut": "Uppercut",
    "body-shot": "Body shot",
    "left-body-shot": "Left body shot",
    "right-body-shot": "Right body shot",
    "slip": "Slip",
    "duck": "Duck",
    "side-step": "Side step",
    "diamond-step": "Diamond step",
    "block": "Block",
}
for filename, phrase in commands.items():
    samples, rate = tts.create(phrase, voice="am_michael", speed=0.95, lang="en-us")
    sf.write(f"/tmp/{filename}.wav", samples, rate, subtype="PCM_16")
    print(f"Generated Kokoro male voice: {phrase}")
try:
    tts.voices.close()
except Exception:
    pass
PY
for file in jab double-jab one-two double-jab-cross cross lead-hook rear-hook uppercut body-shot left-body-shot right-body-shot slip duck side-step diamond-step block; do
  ffmpeg -y -loglevel error -i "/tmp/$file.wav" -af "highpass=f=85,lowpass=f=10000,loudnorm=I=-16:TP=-1.5:LRA=7" -codec:a libmp3lame -b:a 112k "audio/$file.mp3"
done
python3 - <<'PY'
import math, wave, struct, subprocess
sr=44100
def render(name, events, duration):
 n=int(sr*duration); buf=[0.0]*n
 for start,freq,amp,decay in events:
  i0=int(start*sr)
  for k in range(1,5):
   f=freq*k; a=amp/(k**1.25); end=min(n,int((start+decay)*sr))
   for i in range(i0,end):
    t=(i-i0)/sr; buf[i]+=a*math.exp(-t*(4.8/decay))*math.sin(2*math.pi*f*t)
 peak=max(max(buf),-min(buf),1e-9); scale=.82/peak
 with wave.open('/tmp/'+name+'.wav','wb') as w:
  w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
  w.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,x*scale))*32767)) for x in buf))
 subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/'+name+'.wav','-codec:a','libmp3lame','-b:a','128k','audio/'+name+'.mp3'],check=True)
render('gong',[(0,196,.8,1.8),(0,247,.55,1.6),(0,311,.38,1.4),(0,392,.28,1.2),(0,523,.18,1.0)],2.0)
render('rest-start',[(0,440,.65,.32),(.22,554,.65,.4)],.75)
render('rest-warning',[(0,659,.55,.24),(.28,659,.55,.24),(.60,880,.7,.35)],1.05)
render('countdown',[(0,880,.7,.23)],.32)
render('rest-end',[(0,660,.6,.24),(.22,880,.7,.34)],.68)
render('finish',[(0,523,.55,.32),(.20,659,.58,.32),(.40,784,.65,.32),(.60,1047,.8,.75)],1.45)
PY
