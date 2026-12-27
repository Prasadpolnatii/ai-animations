# python checks/hear_mix.py public/audio/mix.wav   (pip install faster-whisper)
# can the words still be understood through the whole mix?
import json,pathlib,re,difflib,sys
from faster_whisper import WhisperModel
R=str(pathlib.Path(__file__).resolve().parents[1])+"/"; n=lambda s:re.sub(r"[^a-z0-9' ]"," ",s.lower()).split()
W=json.load(open(R+"audio/takes/words.json")); want=[]; [want.extend(n(w[0])) for k,a,b,_ in json.load(open(R+"src/score.json"))["voice"] for w in W[k] if w[1]>=a-.12 and (not b or w[1]<b)]
s,_=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=2).transcribe(sys.argv[1],language='en',word_timestamps=True,beam_size=3,condition_on_previous_text=False)
w=[(x.word.strip(),x.start) for g in s for x in g.words]; got=[]; [got.extend(n(a)) for a,_ in w]
print("match",round(difflib.SequenceMatcher(None,want,got).ratio(),3)); print(" ".join(f"{a}" for a,_ in w))
for op,a,b,c,d in difflib.SequenceMatcher(None,want,got).get_opcodes():
    if op!="equal": print(op,want[a:b],"->",got[c:d])
