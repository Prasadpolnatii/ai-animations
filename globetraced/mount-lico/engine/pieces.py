"""pieces.py N [3d] -> 'pieces=[[n,first,last],...]' cut so each takes about equally long; pieces.py frames A B fr.txt f.ids -> camera lines of one piece"""
import sys,json,shots
T=int(round(shots.DUR*shots.FPS))
if sys.argv[1]=='frames':
    a,b=int(sys.argv[2]),int(sys.argv[3]); ids=shots.frames(sys.argv[4],only=set(range(a,b))); open(sys.argv[5],'w').write(' '.join(map(str,ids)))
else:
    n=int(sys.argv[1]); w=[]; only3d='3d' in sys.argv[2:]   # 3d: leave out the AI stills in the middle
    for i in range(T):
        s=shots.shot(i/shots.FPS); w.append(.12 if s is None else (.45 if s['k']=='globe' and 5<i/shots.FPS<10 else 1))
    parts=[(0,T)]
    if only3d: m=[i for i in range(T) if shots.shot(i/shots.FPS) is None]; parts=[(0,m[0]),(m[-1]+1,T)]
    total=sum(sum(w[a:b]) for a,b in parts); out=[]
    for a,b in parts:
        k=max(1,round(n*sum(w[a:b])/total)); goal=sum(w[a:b])/k; acc=0; c=0; s0=a
        for i in range(a,b):
            acc+=w[i]
            if acc>=goal*(c+1)-1e-9 or i==b-1: out.append([len(out),s0,i+1]); s0=i+1; c+=1
    print('pieces='+json.dumps(out,separators=(',',':')))
