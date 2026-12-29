#!/usr/bin/env bash
set -euo pipefail
mkdir -p audio
make_voice(){ local file="$1" phrase="$2"; espeak -v en-us+m3 -s 145 -p 28 -a 185 -g 2 -w "/tmp/$file.wav" "$phrase"; ffmpeg -y -loglevel error -i "/tmp/$file.wav" -af "highpass=f=100,lowpass=f=8500,acompressor=threshold=-20dB:ratio=2:attack=10:release=100,loudnorm=I=-16:TP=-1.5:LRA=7" -codec:a libmp3lame -b:a 96k "audio/$file.mp3"; }
make_voice jab "Jab"
make_voice double-jab "Double jab"
make_voice cross "Cross"
make_voice lead-hook "Lead hook"
make_voice rear-hook "Rear hook"
make_voice uppercut "Uppercut"
make_voice body-shot "Body shot"
make_voice slip "Slip"
make_voice duck "Duck"
make_voice side-step "Side step"
make_voice diamond-step "Diamond step"
make_voice block "Block"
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
