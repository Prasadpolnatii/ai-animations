# python checks/sync.py FILM   (pip install faster-whisper)
# do the captions appear when the words are spoken? compares the finished film's sound with the captions in src/Words.tsx
import json,pathlib,re,sys,difflib,statistics as st,subprocess,tempfile
from faster_whisper import WhisperModel
R=str(pathlib.Path(__file__).resolve().parents[1])+"/"; WAV=tempfile.mkdtemp()+"/film.wav"; subprocess.run(["ffmpeg","-v","error","-y","-i",sys.argv[1],"-vn","-ar","16000","-ac","1",WAV],check=True)
n=lambda s:re.sub(r"[^a-z0-9']","",s.lower()); cap=[(n(w["text"]),w["at"]) for w in json.loads(subprocess.run(["node",R+"checks/hooks.mjs","--json"],capture_output=True,text=True,check=True).stdout)]
s,_=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=3).transcribe(WAV,language='en',word_timestamps=True,beam_size=3,condition_on_previous_text=False)
got=[(n(x.word),x.start) for g in s for x in g.words]; d=[]
for op,a,b,c,e in difflib.SequenceMatcher(None,[x for x,_ in cap],[x for x,_ in got]).get_opcodes():
    if op=="equal":
        for i in range(b-a): d.append((got[c+i][1]-cap[a+i][1],cap[a+i]))
print(len(d),"of",len(cap),"caption words matched | median offset",round(st.median(x for x,_ in d),3),"s | worst",sorted(((round(x,2),w) for x,w in d),key=lambda t:-abs(t[0]))[:4])
