"""Check that every phrase cue in the ScriptedScene chapters exists in words.json (run from video/)."""
import json, re, glob
W = json.load(open("src/data/words.json"))
norm = lambda t: re.sub(r"^'+|'+$", "", re.sub(r"[^a-z0-9']", "", t.lower().replace("’", "'")))
tok = lambda s: [x for x in (norm(x) for x in re.sub(r"\[[^\]]*\]", " ", s).replace("—", " ").replace("–", " ").replace("…", " ").replace("-", " ").split()) if x]
sec = {}
for w in W: sec.setdefault(w["s"], []).append(w["w"])
def count(s, ph):
    t = tok(ph); L = sec[s]
    return sum(1 for i in range(len(L) - len(t) + 1) if L[i:i + len(t)] == t)
bad = 0
for f in sorted(glob.glob("src/scenes/act*.tsx")):
    src = open(f).read()
    for m in re.finditer(r'<ScriptedScene\s+id="([^"]+)"(.*?)\n\);', src, re.S):
        sid, body = m.group(1), m.group(2)
        for ph in re.findall(r'(?:r\(|at: )"([^"]+)"', body):
            n = count(sid, ph)
            if n == 0:
                bad += 1; print(f"MISSING  {sid}: {ph!r}")
print("bad:", bad, "checked:", sum(len(re.findall(r"(?:r\(|at: )\"([^\"]+)\"", open(f).read())) for f in glob.glob("src/scenes/act*.tsx")))
