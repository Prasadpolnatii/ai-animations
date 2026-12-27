"""pieces.py N -> 'pieces=[[n,first,last],...]' cut so each takes about equally long; pieces.py frames A B fr.txt f.ids -> camera lines of one piece"""
import sys,json,shots
T=int(round(shots.DUR*shots.FPS))
if sys.argv[1]=='frames':
    a,b=int(sys.argv[2]),int(sys.argv[3]); ids=shots.frames(sys.argv[4],only=set(range(a,b))); open(sys.argv[5],'w').write(' '.join(map(str,ids)))
else:
    n=int(sys.argv[1]); w=[]
    for i in range(T):
        s=shots.shot(i/shots.FPS); w.append(.12 if s is None else (.45 if s['k']=='globe' and 5<i/shots.FPS<10 else 1))
    out=[];a=0;acc=0;goal=sum(w)/n
    for i,x in enumerate(w):
        acc+=x
        if acc>=goal*(len(out)+1)-1e-9 or i==T-1: out.append([len(out),a,i+1]); a=i+1
    print('pieces='+json.dumps(out,separators=(',',':')))
