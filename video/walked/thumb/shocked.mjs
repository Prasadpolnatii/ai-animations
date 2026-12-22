// shocked.mjs OUT.png [W H yaw] : a sculpted 3D viewer with a jaw-dropped look, hands on cheeks (thumbnail reaction character, nobody real). Ray-marched.
import {createRequire} from 'module'; import fs from 'fs';
const load = (p) => createRequire(p)('playwright'); let pw; try { pw = load(import.meta.url); } catch { pw = load('/opt/node22/lib/node_modules/'); }
const [, , out, W = '1000', H = '1080', yaw = '0.22'] = process.argv;
const FS = `#version 300 es
precision highp float; uniform vec2 R; uniform vec2 J; uniform float Yaw; out vec4 frag;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/max(k1,1e-4);}
float cap(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
const vec3 EYE=vec3(.325,.13,.60);const vec3 MO=vec3(0.,-.66,.66);
float skull(vec3 p){vec3 q=vec3(abs(p.x),p.yz);
 float d=ell(p-vec3(0,.16,-.04),vec3(.80,.94,.90));
 d=smin(d,ell(p-vec3(0,-.62,.10),vec3(.56,.62,.64)),.34);
 d=smin(d,ell(q-vec3(.40,-.22,.46),vec3(.27,.23,.30)),.18);
 d=smin(d,ell(q-vec3(.30,.44,.66),vec3(.30,.10,.18)),.16);
 d=smin(d,ell(p-vec3(0,-1.10,.42),vec3(.20,.14,.20)),.16);
 return d;}
float face(vec3 p){vec3 q=vec3(abs(p.x),p.yz);float d=skull(p);
 d=smax(d,-ell(q-vec3(.335,.13,.94),vec3(.235,.235,.20)),.12);
 d=smin(d,cap(p,vec3(0,.20,.80),vec3(0,-.13,1.00),.062,.112),.10);d=smin(d,ell(p-vec3(0,-.16,1.00),vec3(.115,.095,.11)),.05);
 d=smin(d,ell(q-vec3(.115,-.185,.905),vec3(.070,.060,.085)),.05);d=smax(d,-ell(q-vec3(.062,-.250,.975),vec3(.036,.034,.05)),.02);
 // nose-to-mouth fold, forehead creases of surprise
 d+=.014*exp(-pow((length(q.xy-vec2(.10,-.62))-.40)/.030,2.))*smoothstep(-.52,-.28,p.y)*step(p.y,-.18)*step(0.,p.z);
 for(int i=0;i<3;i++){float y=.70+.085*float(i)-.10*q.x*q.x;d+=.011*exp(-pow((p.y-y)/.017,2.))*smoothstep(.50,.25,q.x)*step(0.,p.z);}
 // mouth: opening, then lips that follow the face
 float m2=(length((p.xy-MO.xy)/vec2(.235,.330))-1.)*.24;float sk=d;d=smax(d,-max(m2,-(p.z-.25)),.03);
 d=smin(d,p.z>0.?length(vec2(m2-.018,sk*.9-.010))-.046:1.,.035);
 float er=ell(q-vec3(.815,.0,-.08),vec3(.085,.225,.150));er=smax(er,-ell(q-vec3(.885,.02,-.03),vec3(.050,.145,.085)),.03);d=smin(d,er,.05);
 d=smin(d,cap(p,vec3(0,-.80,-.18),vec3(0,-1.75,-.26),.40,.44),.12);
 return d;}
float lids(vec3 p){vec3 q=vec3(abs(p.x),p.yz)-EYE;float d=length(q)-.318;d=smax(d,-ell(q-vec3(.0,.012,.30),vec3(.268,.232,.36)),.018);return max(d,-(q.z+.02));}
float hairD(vec3 p){float a=atan(p.x,p.z+.2);vec3 q=p;
 float d=ell(p-vec3(0,.34,-.16),vec3(.885,.90,.93));
 float line=dot(p-vec3(0,.75,.52),normalize(vec3(0.,.80,-.60)))+.16*abs(p.x)*abs(p.x)-.02*sin(a*19.);
 float side=max(-(p.y-(-.10+.05*sin(p.z*30.))),p.z-.10+.45*max(0.,.55-p.y)*0.);
 float keep=max(-line,0.);float cutF=-line;float cutS=p.z-.16-.25*smoothstep(.2,.8,p.y);
 float reg=min(cutF,max(cutS,-(p.y-.02)));d=smax(d,reg,.05);
 vec3 h=p-vec3(-.06,1.08,.46);h.xy=rot(.16)*h.xy;h.yz=rot(-.35)*h.yz;d=smin(d,ell(h,vec3(.62,.25,.40)),.16);
 float st=sin(p.x*21.+6.*ns(p*2.6)+p.z*5.)*.024+sin(p.x*47.-8.*ns(p*3.5+4.))*.012+sin(p.x*101.+11.*ns(p*4.))*.0055;
 return d-st*smoothstep(.0,.5,p.y);}
float brows(vec3 p){vec3 q=vec3(abs(p.x),p.yz);float d=min(cap(q,vec3(.135,.715,.800),vec3(.35,.775,.750),.040,.052),cap(q,vec3(.35,.775,.750),vec3(.625,.620,.580),.052,.022));
 return d-.0045*sin(q.x*95.+q.y*60.)-.0025*sin(q.x*190.-q.y*80.);}
// palms on the cheeks, fingers along the temples
float handsD(vec3 p){float s=sign(p.x);vec3 q=vec3(abs(p.x),p.yz);float d=ell(q-vec3(.835,-.50,.31),vec3(.125,.265,.245));
 for(int i=0;i<4;i++){float f=float(i);vec3 a=vec3(.830,-.33+.03*sin(f*2.),.49-.150*f),b=vec3(.880-.008*f,.02+.045*sin(f*1.2+.5),.45-.165*f),c=vec3(.812-.002*f,.315+.075*sin(f*1.15+.55),.40-.175*f);
  float g=smin(cap(q,a,b,.082,.076),cap(q,b,c,.075,.060),.02);d=smin(d,g,.028);}
 d=smin(d,smin(cap(q,vec3(.86,-.60,.46),vec3(.77,-.50,.66),.090,.080),cap(q,vec3(.77,-.50,.66),vec3(.655,-.36,.760),.078,.062),.03),.05);
 d=smin(d,cap(q,vec3(.92,-.68,.26),vec3(1.03,-1.15,.26),.155,.135),.10);return d;}
float hoodie(vec3 p){vec3 q=vec3(abs(p.x),p.yz);float d=ell(p-vec3(0,-2.75,-.25),vec3(1.62,1.12,.80));
 float sl=cap(q,vec3(1.005,-1.10,.26),vec3(1.42,-2.75,.30),.205,.330);sl-=.020*sin(q.y*9.+5.*ns(q*2.5))*ns(q*4.)+.005*sin(q.y*27.+6.*ns(q*3.));sl=smax(sl,q.y+1.06,.05);
 d=smin(d,cap(q,vec3(1.42,-2.75,.30),vec3(1.30,-2.3,-.25),.33,.42),.2);d=smin(d,sl,.10);
 vec3 t=p-vec3(0,-1.60,-.16);t.yz=rot(.30)*t.yz;float hd=length(vec2(length(t.xz*vec2(1.,1.12))-.62,t.y))-.19-.010*sin(atan(t.x,t.z)*7.+5.*ns(p*2.));d=smin(d,hd,.10);
 return d-.010*ns(p*5.);}
// 0 skin 1 hair 2 brow 3 eye 4 teeth 5 tongue 6 hoodie 7 mouth
vec2 map(vec3 p){vec3 w=p;p.y+=.02;vec3 q=p;q.xz=rot(Yaw)*q.xz;q.xy=rot(.07)*q.xy;
 float sk=min(face(q),lids(q));float hn=handsD(q);vec2 o=vec2(smin(sk,hn,.012),0.);
 float h=hairD(q);if(h<o.x)o=vec2(h,1.);h=brows(q);if(h<o.x)o=vec2(h,2.);
 vec3 e=vec3(abs(q.x),q.yz)-EYE;h=length(e)-.290;if(h<o.x)o=vec2(h,3.);
 // teeth follow an arch
 vec2 tz=q.xz-vec2(0,.30);float ar=length(tz*vec2(1.18,1.))-.44;float g=.010*abs(sin(atan(tz.x,tz.y)*13.));
 {float a1=length(tz*vec2(1.25,1.))-.375;h=smax(smax(abs(a1)-.040+g*.8,abs(q.y+.425)-.085,.025),-tz.y,.01);}if(h<o.x)o=vec2(h,4.);
 {float a2=length(tz*vec2(1.25,1.))-.36;h=smax(smax(abs(a2)-.040+g,abs(q.y+.905)-.050,.02),-tz.y,.01);h=max(h,skull(q)+.10);}if(h<o.x)o=vec2(h,4.);
 h=ell(q-vec3(0,-.90,.42),vec3(.20,.095,.28));h=smin(h,ell(q-vec3(0,-.85,.24),vec3(.18,.12,.2)),.08);if(h<o.x)o=vec2(h,5.);
 h=hoodie(p);if(h<o.x)o=vec2(h,6.);return o;}
vec3 nrm(vec3 p){vec2 e=vec2(.0016,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float shd(vec3 p,vec3 l){float r=1.,t=.03;for(int i=0;i<36;i++){float d=map(p+l*t).x;r=min(r,9.*d/t);t+=clamp(d*.8,.02,.16);if(r<.01||t>3.)break;}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float o=0.,k=1.;for(int i=1;i<6;i++){float h=.045*float(i);o+=(h-map(p+n*h).x)*k;k*=.72;}return clamp(1.-1.5*o,0.,1.);}
void main(){
 vec2 uv=(gl_FragCoord.xy+J-.5*R)/R.y;vec3 ro=vec3(0.,-.25,9.),rd=normalize(vec3(uv*.418,-1.));
 float t=6.8;vec2 h=vec2(1.);bool hit=false;for(int i=0;i<240;i++){h=map(ro+rd*t);if(h.x<.0012){hit=true;break;}t+=h.x*.55;if(t>12.)break;}
 if(!hit){frag=vec4(0.);return;}
 vec3 p=ro+rd*t,n=nrm(p),v=-rd;float m=h.y,a=ao(p,n);vec3 q=p;q.y+=.02;q.xz=rot(Yaw)*q.xz;q.xy=rot(.07)*q.xy;vec3 aq=vec3(abs(q.x),q.yz);
 vec3 b=vec3(.520,.245,.130);float gloss=.17,pw=26.;
 if(m<.5){float hot=exp(-dot(aq-vec3(.42,-.20,.70),aq-vec3(.42,-.20,.70))*14.)+.9*exp(-dot(q-vec3(0,-.16,1.08),q-vec3(0,-.16,1.08))*40.);b=mix(b,vec3(.66,.245,.165),clamp(hot,0.,1.)*.55);
  float m2=(length((q.xy-MO.xy)/vec2(.235,.330))-1.)*.24;if(q.z>.05&&aq.x<.45){float lip=smoothstep(.066,.045,m2);b=mix(b,vec3(.50,.150,.125),lip*.85);float dp=-skull(q);if(m2<.03&&dp>.045)b=mix(b,vec3(.050,.006,.008),smoothstep(.045,.13,dp));}
  float bd=smoothstep(-.28,-.62,q.y)*smoothstep(-1.45,-1.10,q.y)*smoothstep(.078,.12,m2)+.75*smoothstep(.10,.03,abs(q.y+.300-.06*aq.x))*smoothstep(.36,.26,aq.x)*smoothstep(.055,.075,m2);bd*=step(.0,q.z)*step(aq.x,.76)*(.55+.55*ns(q*vec3(60.,38.,60.)));
  if(handsD(q)>.02)b=mix(b,vec3(.085,.042,.026),clamp(bd,0.,1.)*.66);b*=.95+.10*ns(q*22.);}
 else if(m<1.5){b=vec3(.036,.017,.010);gloss=.13;pw=18.;}else if(m<2.5){b=vec3(.032,.016,.010);gloss=.1;}
 else if(m<3.5){vec3 e=normalize(aq-EYE);if(q.x<0.)e.x=-e.x;vec3 G=normalize(vec3(-.20,.05,1.));float d=acos(clamp(dot(e,G),-1.,1.));b=vec3(.93,.92,.90)*(1.-.25*smoothstep(.5,1.1,d));b=mix(b,mix(vec3(.30,.13,.045),vec3(.10,.035,.012),smoothstep(.20,.40,d)),smoothstep(.405,.375,d));b=mix(b,vec3(.006),smoothstep(.195,.17,d));gloss=1.;pw=160.;}
 else if(m<4.5){b=vec3(.90,.87,.80);gloss=.5;pw=60.;}else if(m<5.5){b=vec3(.62,.16,.15);gloss=.4;}else {b=vec3(.025,.115,.36)*(.88+.22*ns(p*vec3(70.,70.,70.)));gloss=.04;}
 vec3 K=normalize(vec3(-.58,.42,.72)),B=normalize(vec3(.85,.35,-.42)),W=normalize(vec3(-.92,.20,-.30));
 float nk=dot(n,K),sh=shd(p+n*.01,K);float k=max(0.,nk)*sh;
 vec3 sss=m<.5?vec3(.42,.085,.030)*smoothstep(-.35,.30,nk)*(1.-smoothstep(.0,.65,nk))*(.35+.65*sh):vec3(0.);
 vec3 c=b*(vec3(2.35,1.90,1.38)*k+vec3(.30,.36,.56)*(.62+.38*n.y)*a+vec3(.34,.24,.20)*max(0.,n.z)*a)+sss*.55;
 float fr=pow(1.-max(0.,dot(n,v)),2.4);if(m<5.5&&q.z>.1&&aq.x<.40&&q.y<-.35&&q.y>-1.05)fr*=1.-smoothstep(.0,.05,-skull(q));
 c+=(b*.8+.12)*vec3(.35,.95,2.6)*fr*max(0.,dot(n,B)+.30)*1.7*a+(b*.8+.14)*vec3(3.0,1.65,.55)*fr*max(0.,dot(n,W)+.30)*1.5*a;
 vec3 hf=normalize(K+v);c+=vec3(1.,.93,.80)*gloss*pow(max(0.,dot(n,hf)),pw)*(m>2.5&&m<3.5?2.2:sh*.9);
 if(m>2.5&&m<3.5){vec3 h2=normalize(normalize(vec3(.35,.35,.85))+v);c+=.55*pow(max(0.,dot(n,h2)),220.);c*=mix(.62,1.,smoothstep(.0,.25,.36-(aq.y-EYE.y)));}
 if(m>.5&&m<1.5){c+=vec3(.16,.085,.045)*pow(max(0.,dot(n,normalize(vec3(-.3,.8,.5)))),4.)*a;}
 if(m<.5||(m>3.5&&m<5.5)){float dp=-skull(q);float mm=(length((q.xy-MO.xy)/vec2(.235,.330))-1.)*.24;if(mm<.03&&q.z>0.)c*=mix(1.,m>3.5?.55:.12,smoothstep(.09,.34,dp));}
 c*=mix(.38,1.,a);c*=1.06;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.1));frag=vec4(c,1.);}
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
