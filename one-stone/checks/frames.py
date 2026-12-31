# Is every frame there, and whole?   python checks/frames.py out/2160/pictures 1932
import glob,sys
d,n=sys.argv[1],int(sys.argv[2]); f=sorted(glob.glob(d+"/*.jpg")); bad=[p for p in f if open(p,"rb").read()[-2:]!=b"\xff\xd9"]
have={int(p[-9:-4]) for p in f}; print(len(f),"frames, cut short:",bad,"missing:",[i for i in range(n) if i not in have][:10])
