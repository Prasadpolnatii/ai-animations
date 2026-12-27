"""depth.py MODEL.onnx picture.png ... -> picture_depth.png (white = near). Depth Anything V2 Small, Apache-2.0"""
import sys,cv2,numpy as np,onnxruntime as o
s=o.InferenceSession(sys.argv[1],providers=['CPUExecutionProvider'])
for f in sys.argv[2:]:
    a=cv2.imread(f)[...,::-1]; h,w=a.shape[:2]; k=770/h; H,W=770,int(round(w*k/14))*14
    x=(cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA)/255.-[.485,.456,.406])/[.229,.224,.225]; d=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None].astype('f4')})[0].squeeze()
    lo,hi=np.percentile(d,[1,99]); d=np.clip((d-lo)/(hi-lo),0,1); d=cv2.resize(d.astype('f4'),(w,h),interpolation=cv2.INTER_CUBIC); g=cv2.dilate(d,np.ones((9,9))); cv2.imwrite(f[:-4]+'_depth.png',(np.clip(g,0,1)*255).astype('u1')); print(f)
