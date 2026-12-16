#!/usr/bin/env python3
"""Met en cache une prise ElevenLabs (connecteur) : lit un JSON sur l'entrée standard
{video, url, session_id, generation_id, credits, duration_secs, words:[{text,start,end}]}
→ cache/tts/<video>.mp3 + cache/tts/<video>.json. Ne télécharge jamais deux fois."""
import json, sys, subprocess, os
d = json.load(sys.stdin)
v = d['video']; root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
mp3, js = f'{root}/cache/tts/{v}.mp3', f'{root}/cache/tts/{v}.json'
if os.path.exists(js): sys.exit(f'{v} déjà en cache — rien à faire')
subprocess.run(['curl', '-sSfL', '--retry', '3', '-o', mp3, d['url']], check=True)
meta = {'video': v, 'source': 'ElevenLabs connector (creative_generate_speech)', 'voice_id': 'DbbNuBL7lf62XwY7arQb', 'model_id': 'eleven_v4',
        'flow_id': 'ZipIAAneOzTBZQUSk8T9', 'session_id': d['session_id'], 'generation_id': d['generation_id'], 'credits': d['credits'],
        'duration_secs': d['duration_secs'], 'words': [{'text': w['text'], 'start': w['start'], 'end': w['end']} for w in d['words']]}
json.dump(meta, open(js, 'w'), ensure_ascii=False, indent=1)
dur = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3], capture_output=True, text=True).stdout.strip()
print(f'{v} : {len(meta["words"])} mots, {dur} s, {d["credits"]} crédits')
