// hero.mjs OUT.png [W H] : a sculpted Jesus seen from behind, arms open, on a transparent ground (thumbnail foreground). Ray-marched, no image files.
import {createRequire} from 'module'; import fs from 'fs';
const load = (p) => createRequire(p)('playwright'); let pw; try { pw = load(import.meta.url); } catch { pw = load('/opt/node22/lib/node_modules/'); }
const [, , out, W = '1000', H = '1080', yaw = '0.42'] = process.argv;
const FS = `#version 300 es
precision highp float; uniform vec2 R; uniform vec2 J; uniform float Yaw; out vec4 frag;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cap(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// half widths of the robe by height
vec2 prof(float y){
 float x=y<.5?mix(.335,.262,smoothstep(0.,.5,y)):y<1.02?mix(.262,.178,smoothstep(.5,1.02,y)):y<1.30?mix(.178,.232,smoothstep(1.02,1.30,y)):mix(.232,.085,smoothstep(1.31,1.50,y));
 float z=y<.5?mix(.285,.215,smoothstep(0.,.5,y)):y<1.02?mix(.215,.135,smoothstep(.5,1.02,y)):y<1.30?mix(.135,.152,smoothstep(1.02,1.30,y)):mix(.152,.075,smoothstep(1.31,1.50,y));
 return vec2(x,z);}
float body(vec3 p,float fold){
 vec2 r=prof(clamp(p.y,0.,1.5));float a=atan(p.z/r.y,p.x/r.x),k=length(p.xz/r);
 float amp=fold*(.030*smoothstep(1.0,.05,p.y)+.006*smoothstep(1.5,1.1,p.y));
 float w=1.6*ns(vec3(cos(a)*1.4,p.y*1.3,sin(a)*1.4));
 float f=sin(a*9.+w*2.2)+.55*sin(a*17.-w*3.+1.)+.3*sin(a*31.+w*4.);
 float d=(k-1.)*min(r.x,r.y)-amp*f;
 return smax(smax(d,-(p.y-.035-.012*sin(a*5.)),.02),p.y-1.50,.03);}
// arms: s=-1 left, 1 right; open and slightly raised, reaching forward (-z)
float arm(vec3 p,out float hand,out float cuff){
 float s=sign(p.x);p.x=abs(p.x);vec3 A=vec3(.175,1.36,0.),B=vec3(.40,1.16,-.05),C=vec3(.625,1.235,-.19);
 vec3 ax=normalize(C-B);float t=dot(p-B,ax);
 float d=smin(cap(p,A,B,.075,.070),cap(p,B,C-ax*.03,.070,.088),.05);
 // the sleeve hangs below the forearm
 vec3 q=p-mix(B,C,.62);q.y+=.075;float dr=ell(q,vec3(.185,.135,.055));dr-=.008*sin(q.x*62.+3.*ns(p*7.))+.004*sin(q.x*120.+p.y*20.);d=smin(d,dr,.055);
 d-=.0055*sin(t*46.+5.*ns(p*6.))*smoothstep(-.3,.1,t);
 cuff=dot(p-C,ax)-.0;d=smax(d,cuff,.012);
 float inner=max(cap(p,B,C+ax*.05,.052,.073),-1.);d=smax(d,-max(inner,-(dot(p-(C-ax*.07),ax))),.01);
 // forearm, palm, fingers
 vec3 w=C+ax*.045,u=normalize(cross(ax,vec3(0,1,0)));vec3 up=cross(u,ax);
 hand=cap(p,B,w,.036,.026);vec3 h=p-(w+ax*.045);vec3 l=vec3(dot(h,ax),dot(h,up),dot(h,u));l.xy=rot(-.18)*l.xy;
 hand=smin(hand,ell(l,vec3(.052,.017,.040)),.018);
 for(int i=0;i<4;i++){float f=float(i)-1.5;vec3 a0=vec3(.040,.0,f*.0185),b0=vec3(.082+.010*(1.-abs(f)*.6),.010,f*.0225),c0=b0+vec3(.028,.004-.004*abs(f),f*.003);hand=smin(hand,cap(l,a0,b0,.0098,.0088),.006);hand=smin(hand,cap(l,b0,c0,.0088,.0072),.003);}
 hand=smin(hand,cap(l,vec3(-.012,.004,-.034),vec3(.036,.020,-.062),.0120,.0088),.010);
 return d;}
float hair(vec3 p){
 vec3 q=p-vec3(0.,1.655,.012);float wv=.016*sin(p.y*27.+2.5*ns(vec3(p.x*7.,2.,p.z*7.)))*smoothstep(1.66,1.42,p.y);q.x+=wv;vec3 g=p;g.x+=wv;float a=atan(q.x,q.z+.02);
 float d=ell(q,vec3(.097,.120,.110));
 d=smin(d,ell(g-vec3(0.,1.475,.062),vec3(.138,.205,.072)),.085);
 d=smin(d,cap(vec3(abs(g.x),g.y,g.z),vec3(.080,1.62,-.004),vec3(.140,1.375,.030),.036,.022),.05);
 float n1=ns(vec3(a*5.,p.y*3.5,1.)),n2=ns(vec3(a*13.,p.y*5.,4.));
 d-=.0085*sin(a*13.+4.*n1+p.y*5.)+.0048*sin(a*29.+6.*n2-p.y*7.)+.0020*sin(a*71.+7.*n1)+.0009*sin(a*150.+9.*n2);
 float e=1.315+.040*sin(a*4.+1.)+.030*sin(a*11.+3.*n1)+.014*sin(a*27.);d=smax(d,(e-p.y)*.8,.045);return d;}
// 0 robe 1 mantle 2 skin 3 hair 4 belt
vec2 map(vec3 p){
 p.xz=rot(Yaw)*p.xz;vec3 q=p;q.x-=.018*sin(p.y*2.2);
 float r=body(q,1.),hd,cf;float ar=arm(p,hd,cf);r=smin(r,ar,.055);vec2 o=vec2(r,0.);
 // mantle: a shell over the robe from the left shoulder, across the back, to the right hip
 vec2 pr=prof(clamp(q.y,0.,1.5));float a=atan(q.z/pr.y,q.x/pr.x);
 float line=dot(q-vec3(.02,1.36,0.),normalize(vec3(.74,.67,0.)));float sh=body(q,.55)-.034-.010*ns(q*vec3(7.,2.5,7.));
 float dd=dot(q.xy,normalize(vec2(.74,.67)))+.05*ns(q*2.6);float up=smoothstep(.86,1.10,q.y);
 float fd=.0105*sin(dd*44.+1.5*ns(q*3.))+.0045*sin(dd*91.+2.);float fl=.020*sin(a*8.+2.*ns(vec3(a*2.,q.y*1.2,3.)))+.009*sin(a*17.+1.+2.*ns(vec3(a*3.,q.y,7.)));sh-=mix(fl*smoothstep(1.15,.45,q.y),fd,up);
 float hem=q.y-.40-.10*sin(a*1.+.6)-.012*sin(a*8.);float mt=smax(smax(sh,line,.022),-hem,.02);
 float over=smax(ell(q-vec3(-.165,1.385,.0),vec3(.155,.085,.150))-.004*sin(q.x*90.),line,.02);mt=smin(mt,over,.05);
 if(mt<o.x)o=vec2(mt,1.);
 float bl=smax(body(q,.4)-.017,abs(q.y-1.02-.02*sin(a))-.032,.012)-.003*sin(q.y*190.);bl=smax(bl,-line+.02,.01);if(bl<o.x)o=vec2(bl,4.);
 float nk=cap(p,vec3(0,1.42,.0),vec3(0,1.58,-.01),.052,.050);float hs=min(ell(p-vec3(0,1.65,-.030),vec3(.074,.105,.088)),nk);
 hs=min(hs,hd);if(hs<o.x)o=vec2(hs,2.);
 float hr=hair(p);if(hr<o.x)o=vec2(hr,3.);
 for(float s=-1.;s<2.;s+=2.){vec3 t=p-vec3(.105*s,.032,s>0.?-.10:.10);float ft=smin(ell(t,vec3(.046,.034,.120)),cap(t,vec3(0,0,.06),vec3(0,.14,.07),.038,.036),.04);if(ft<o.x)o=vec2(ft,2.);}
 return o;}
vec3 nrm(vec3 p){vec2 e=vec2(.0011,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float shd(vec3 p,vec3 l){float r=1.,t=.02;for(int i=0;i<42;i++){float d=map(p+l*t).x;r=min(r,11.*d/t);t+=clamp(d*.8,.010,.09);if(r<.01||t>1.8)break;}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float o=0.,k=1.;for(int i=1;i<6;i++){float h=.022*float(i);o+=(h-map(p+n*h).x)*k;k*=.72;}return clamp(1.-3.4*o,0.,1.);}
void main(){
 vec2 uv=(gl_FragCoord.xy+J-.5*R)/R.y;vec3 ro=vec3(0.,1.02,4.6),ta=vec3(0.,.915,0.),f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);vec3 rd=normalize(f*2.45+uv.x*r+uv.y*u);
 float t=3.6;vec2 h=vec2(1.);bool hit=false;for(int i=0;i<230;i++){h=map(ro+rd*t);if(h.x<.0007){hit=true;break;}t+=h.x*.52;if(t>6.)break;}
 if(!hit){frag=vec4(0.);return;}
 vec3 p=ro+rd*t,n=nrm(p),v=-rd;float m=h.y,a=ao(p,n);
 vec3 b=m<.5?vec3(.90,.84,.73):m<1.5?vec3(.50,.022,.026):m<2.5?vec3(.56,.32,.20):m<3.5?vec3(.050,.021,.010):vec3(.40,.22,.09);
 if(m<1.5||m>3.5)b*=.90+.16*ns(p*vec3(260.,40.,260.))+.05*ns(p*30.)-.05;
 vec3 K=normalize(vec3(-.62,.66,.62)),S=normalize(vec3(.50,.42,-.76)),S2=normalize(vec3(-.80,.30,-.55));
 float k=max(0.,dot(n,K))*shd(p+n*.004,K);float w=max(0.,(dot(n,K)+.35)/1.35);
 vec3 c=b*(vec3(1.42,1.16,.86)*k+vec3(.15,.21,.38)*(.55+.45*n.y)*a+vec3(.30,.20,.14)*w*a+vec3(.34,.19,.06)*max(0.,-n.y)*a);
 float fr=pow(1.-max(0.,dot(n,v)),2.6);float s1=max(0.,dot(n,S)+.25),s2=max(0.,dot(n,S2)+.20);
 c+=(b*.65+.35)*vec3(3.0,1.75,.62)*fr*(m>2.5&&m<3.5?.40:1.)*(s1*1.25+s2*.95)*(.35+.65*a);
 if(m>2.5&&m<3.5){vec3 hh=normalize(K+v);vec3 tg=normalize(vec3(.10*sin(p.y*24.),1.,.1));float sp=pow(max(0.,sqrt(max(0.,1.-pow(dot(tg,hh),2.)))),38.);c+=vec3(.30,.16,.07)*sp*k*.34+vec3(.018,.008,.004)*a;}
 if(m>1.5&&m<2.5)c+=vec3(.30,.09,.04)*pow(1.-max(0.,dot(n,v)),1.5)*b*2.;
 c*=mix(.55,1.,a);c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.05));frag=vec4(c,1.);}
`;
const b = await pw.chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), p = await b.newPage(); p.setDefaultTimeout(280000);
const d = await p.evaluate(async ({FS, W, H, yaw}) => {
	const c = document.createElement('canvas'); c.width = W; c.height = H; const gl = c.getContext('webgl2', {alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false}), P = gl.createProgram();
	for (const [k, s] of [[gl.VERTEX_SHADER, `#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) return 'ERR ' + gl.getShaderInfoLog(o); gl.attachShader(P, o); }
	gl.linkProgram(P); gl.useProgram(P); gl.uniform2f(gl.getUniformLocation(P, 'R'), W, H); gl.uniform1f(gl.getUniformLocation(P, 'Yaw'), yaw); gl.enable(gl.SCISSOR_TEST); gl.viewport(0, 0, W, H);
	const acc = new Float32Array(W * H * 4), buf = new Uint8Array(W * H * 4), J = [[-.25, -.25], [.25, .25], [-.25, .25], [.25, -.25]];
	for (const j of J) { gl.uniform2f(gl.getUniformLocation(P, 'J'), ...j); for (let y = 0; y < H; y += 60) { gl.scissor(0, y, W, 60); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); await new Promise((r) => setTimeout(r)); } gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf); for (let i = 0; i < buf.length; i += 4) { const A = buf[i + 3] / 255; for (let k = 0; k < 3; k++) acc[i + k] += buf[i + k] * A; acc[i + 3] += A; } }
	const D = document.createElement('canvas'); D.width = W; D.height = H; const x = D.getContext('2d'), im = x.createImageData(W, H);
	for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { const s = ((H - 1 - y) * W + q) * 4, t = (y * W + q) * 4, A = acc[s + 3]; if (A) for (let k = 0; k < 3; k++) im.data[t + k] = acc[s + k] / A; im.data[t + 3] = A / J.length * 255; }
	x.putImageData(im, 0, 0); return D.toDataURL('image/png');
}, {FS, W: +W, H: +H, yaw: +yaw});
if (d.startsWith('ERR')) console.log(d); else fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64')); await b.close();
