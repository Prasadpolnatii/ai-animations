// Timeline, transitions, grading and type.
const FPS=24,T=TIMING.scenes,LAST=T[T.length-1].e,IV='#fff6e3',GOLD='#ffcf7a';
const CHAP={'Childhood':'#8fb6ff','First signs':'#5ff0d2','Around Galilee':'#19f0b4','Beyond Galilee':'#c9a0ff','Judea and Samaria':'#ffc02e','Jerusalem':'#ff7a52','The risen Christ':'#ffe08a'};
const LEG=[],distKm=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
SCENES.forEach((s,i)=>{if(!s)return;const q=i>1?rows[i-2].p:[21,64];s.prev=q;s.dist=distKm(q,s.pin);
 const far=Math.min(1,95/Math.max(1,s.dist)),from=mix(s.pin,q,s.dist<3?0:far),to=s.dist<3?[s.pin[0]+16,s.pin[1]+10]:from;s.leg=t=>mix(s.pin,to,t)});
// ---- flights over the city model
const site=n=>cityKm(SITES[n][0],SITES[n][1]);
const CITYMOVES={
 crest:(u,s)=>{const e=inout(u);return {T:[lerp(.42,.02,e),lerp(.02,-.04,e)],span:lerp(.50,.80,e),az:lerp(104,70,u),el:lerp(11,23,e),roll:lerp(4,0,u)}},          // over the ridge of Olives, the city opens
 crest2:(u,s)=>{const e=inout(u);return {T:[lerp(-.30,.10,e),0],span:lerp(.70,.42,e),az:lerp(-108,-82,u),el:lerp(26,15,e),roll:lerp(-6,2,u)}},
 valley:(u,s)=>{const e=lerp(.0,1,u);return {T:[lerp(-.13,.075,e),lerp(-.52,.46,e)],span:lerp(.30,.26,e),az:lerp(-8,14,u),el:lerp(20,15,e),roll:lerp(-9,9,u)}},   // up the Kidron, walls on the left
 low:(u,s)=>{const e=out3(u);return {T:[lerp(-.05,0,e),lerp(-.02,.004,e)],span:lerp(.42,.105,e),az:lerp(-122,-64,inout(u)),el:lerp(19,9,e),roll:lerp(8,-3,u)}},
 hop:(u,s)=>{const a=minus(site(s.from),site(s.at)),e=inout(u);return {T:a.map(x=>x*(1-e)),span:lerp(.30,.21,e)+.20*sin(PI*e),az:lerp(-58,38,inout(u)),el:lerp(27,24,u)+12*sin(PI*e),roll:lerp(-6,4,u)}},
 chase2:(u,s)=>{const e=inout(u),a=minus(site(s.from),site(s.at));return {T:mix(a,[.9,-.35],e),span:lerp(.55,.95,e),az:lerp(-58,-74,u),el:lerp(27,19,e),roll:lerp(9,-3,u)}}   // out over the ridge toward Bethany
};
function lightOf(s,v){const a=LIGHT[s.L];return s.L2?mixL(a,LIGHT[s.L2],step(.50,.80,v)):a}
function parts(s,n){ // meshes of a set and its moving parts
 if(s.name==='tomb'){const d=1.95*inout((n-.06)/.62);return [{mesh:'tomb'},{mesh:'stone',off:[d,0,0],spin:[0,1.38,d/.92,1]}]}
 if(s.name==='door')return n<.62?[{mesh:'door'},{mesh:'doorL'},{mesh:'doorR'}]:[{mesh:'door'}];
 if(s.name==='blessing')return [{mesh:'blessing'},{mesh:'rising',off:[0,0,5.4*Math.pow(step(.12,1.1,n),1.5)]}];
 return [{mesh:s.name}]}
function nearRig(s,n,p,span){
 const e=s.slow?inout(n)*.6+n*.4:lerp(n,inout(n),.55),q=track(s.n,e),mag=magOf(span),h=ground(p)*.001*mag;let fov=q[7]||1.45,b=0;
 if(s.vertigo){const d=lerp(-s.n[0][2],-s.n[1][2],e);fov=1.05*(d+1.4)/(5.0)}
 const bob=.012*sin(n*9),hand=[.018*sin(n*7.3+s.i),.0,.012*sin(n*5.1+1)];
 const E=[q[0]+hand[0],q[1],h+Math.max(.10,q[2]+hand[2])],T=[q[3],q[4],h+q[5]];return {...rig(E,T,q[6],fov),T,mag,h}}
function blendRig(A,B,w){const a=minus(A.Eye,A.T),b=minus(B.Eye,B.T),la=Math.hypot(...a),lb=Math.hypot(...b),l=Math.exp(lerp(Math.log(la),Math.log(lb),w)),T0=mix(A.T,B.T,step(0,.8,w));
 const d=norm(mix(norm(a),norm(b),w)),E=plus(T0,d.map(x=>x*l)),R=norm(mix(A.Right,B.Right,w)),F=norm(minus(T0,E));let U=norm(cross(R,F)),R2=norm(cross(F,U));return {Eye:E,T:T0,Front:F,Right:R2,Up:U,Fov:lerp(A.Fov,B.Fov,w),mag:B.mag}}
// ---- one scene at local progress v -> GL canvas; returns what the overlay needs
function paintScene(i,v,time){
 const s=SCENES[i],L=lightOf(s,v),a=s.split??0;let mode,u=0,n=0,w=0;
 if(s.how==='near'){mode='near';n=v}
 else if(s.how==='dive'){const d0=a-.12,d1=a+.09;u=clamp(v/a);n=clamp((v-(a-.02))/(1.02-a));w=inout((v-d0)/(d1-d0));mode=w<=0?'map':w>=1?'near':'dive'}
 else if(s.how==='cut'){mode=v<a?(s.c?'city':'map'):'near';u=v/a;n=(v-a)/(1-a)}
 else{mode=v<a?'near':(s.c?'city':'map');n=v/a;u=(v-a)/(1-a)}
 u=clamp(u);let o,cam;const p=s.pin,base={p,time,L,v,i,s,mode,u,n};
 if(mode==='city'){
  const q=plus(CITY0,site(s.c.at)),mv=(CITYMOVES[s.c.k]||MOVES[s.c.k])(u,{...s.c,pin:q}),c=rigA(q,mv);
  o={...base,p:q,near:0,span:mv.span,T:mv.T,h:0,regions:0,city:true,grow:s.i===2?lerp(.05,1.3,step(0,.75,u)):1};cam=c;current=uniforms({...s,wet:0,region:0},cam,o);current.RegionAmt=0;drawGL(s,0,true,[]);
 }else if(mode==='map'||mode==='dive'){
  const mv=MOVES[s.m.k](u,{...s.m,pin:p,leg:s.leg,dist:s.dist}),A=rigA(p,mv),rv=s.how==='rise'?lerp(4,mv.span*3,step(0,.8,u)):lerp(mv.span*.12,mv.span*3.2,step(.04,.62,u));
  if(mode==='map'){o={...base,near:0,span:mv.span,T:mv.T,h:0,reveal:rv,regions:1};current=uniforms(s,A,o);if(s.all)current.Active=99;drawGL(s,0,false,[])}
  else{const span=Math.exp(lerp(Math.log(mv.span),Math.log(4.6),w)),B=nearRig(s,n,p,span),A2=rigA(p,{...mv}),near=step(.40,.96,w);cam=blendRig(A2,B,w);
   o={...base,near,span,T:mv.T,h:B.h,reveal:rv,regions:1-step(.35,.8,w)};current=uniforms(s,cam,o);drawGL(s,near,false,near>.004?parts(s,n):[])}
 }else{const B=nearRig(s,n,p,4.6);o={...base,near:1,span:4.6,h:B.h,regions:0};current=uniforms(s,B,o);drawGL(s,1,false,parts(s,n))}
 return o}
// ---- drawing helpers
function type(s,x,y,size,col=IV,face='Display',weight=600,space=0,max=9e3,align='left',glow=8){
 ctx.save();ctx.fillStyle=col;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.font=`${weight} ${size}px ${face}`;ctx.letterSpacing=space+'px';ctx.shadowColor='#020a14cc';ctx.shadowBlur=glow;ctx.fillText(s,x,y,max);ctx.restore()}
const width=(s,size,face='Display',weight=600,space=0)=>{ctx.save();ctx.font=`${weight} ${size}px ${face}`;ctx.letterSpacing=space+'px';const w=ctx.measureText(s).width;ctx.restore();return w};
function dotAt(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=c;ctx.fill()}
// lettering that lies on the ground: every glyph is set with its own local projection
function groundText(str,at,size,ang,col,alpha,sp=1.25){
 const c=cos(ang),s=sin(ang),F=100;ctx.save();ctx.font=`600 ${F}px Atlas`;ctx.textAlign='center';ctx.textBaseline='middle';
 const ws=[...str].map(ch=>ctx.measureText(ch).width/F*size*sp+size*.16),tot=ws.reduce((a,b)=>a+b,0);let x=-tot/2;const base=ctx.getTransform();
 [...str].forEach((ch,i)=>{const m=x+ws[i]/2;x+=ws[i];if(ch===' ')return;const q=[at[0]+c*m,at[1]+s*m],e=size*.5,gz=broad(q,size*.8),o=proj(q,0,gz),a=proj([q[0]+c*e,q[1]+s*e],0,gz),b=proj([q[0]-s*e,q[1]+c*e],0,gz);if(!o||!a||!b)return;
  const X=[(a[0]-o[0])/e*size/F,(a[1]-o[1])/e*size/F],Y=[-(b[0]-o[0])/e*size/F,-(b[1]-o[1])/e*size/F],hpx=Math.hypot(...Y)*F;if(hpx<9||hpx>330)return;
  const A=alpha*clamp((hpx-9)/9)*clamp((330-hpx)/90)*clamp((o[0]+60)/160)*clamp((W+60-o[0])/160)*(current.open?clamp((o[0]-620)/260):lerp(1,clamp((H-330-o[1])/70),clamp((1500-o[0])/250)));if(A<=.01)return;
  ctx.setTransform(base);ctx.transform(X[0],X[1],Y[0],Y[1],o[0],o[1]);ctx.globalAlpha=A;ctx.fillStyle='#020812';ctx.fillText(ch,2.5,4.5);ctx.fillStyle=col;ctx.fillText(ch,0,0)});ctx.restore()}
const ll=(lon,lat)=>[(lon-35.35)*94.18,(lat-32.25)*111.17];
const NAMES=[[1,'GALILEE',35.33,32.905,3.6,0],[2,'SAMARIA',35.20,32.30,5.0,0],[3,'JUDEA',35.02,31.86,5.6,0],[4,'IDUMEA',34.90,31.40,5,0],[5,'PEREA',35.665,32.02,3.5,-PI/2],[6,'DECAPOLIS',35.95,32.45,5.0,0],[7,'TETRARCHY OF PHILIP',36.0,33.02,2.9,0],[8,'PHOENICIA',35.31,33.33,3.8,1.12],[9,'NABATAEA',35.98,31.45,5,0],[0,'THE GREAT SEA',34.56,32.42,6.4,1.12],[0,'DEAD SEA',35.475,31.55,1.9,PI/2],[0,'SEA OF GALILEE',35.592,32.815,1.15,-PI/2+.1]];
const TOWNS=[['Jerusalem',35.234,31.777],['Nazareth',35.298,32.702],['Bethlehem',35.2076,31.7043],['Capernaum',35.575,32.881],['Jericho',35.436,31.852],['Tyre',35.196,33.27],['Sidon',35.372,33.561],['Caesarea',34.892,32.50],['Joppa',34.75,32.053],['Scythopolis',35.503,32.503],['Tiberias',35.54,32.787],['Cana',35.303,32.822],['Gadara',35.68,32.655],['Gerasa',35.89,32.28],['Ptolemais',35.07,32.92],['Sebaste',35.19,32.276],['Hebron',35.10,31.53],['Bethsaida',35.62,32.90],['Magdala',35.515,32.825],['Philadelphia',35.934,31.954]];
function beam(q,col,t,scale,label,big){ // pillar of light, rings on the ground, name at the top
 const g=proj(q),top=proj(q,current.Span*.17*scale);if(!g||!top||g[2]<=0)return;const a=ctx.globalAlpha;
 for(let k=0;k<3;k++){const f=((t*.55+k/3)%1),r=current.Span*(.012+.085*f);ctx.beginPath();let on=false;for(let j=0;j<=36;j++){const z=proj([q[0]+r*cos(j*PI/18),q[1]+r*sin(j*PI/18)]);if(!z)continue;on?ctx.lineTo(z[0],z[1]):ctx.moveTo(z[0],z[1]);on=true}ctx.globalAlpha=a*(1-f)*.9;ctx.strokeStyle=col;ctx.lineWidth=3.2;ctx.stroke()}
 ctx.globalAlpha=a;const dx=top[0]-g[0],dy=top[1]-g[1];if(Math.hypot(dx,dy)<46){top[0]=g[0];top[1]=g[1]-70}
 ctx.save();ctx.globalCompositeOperation='lighter';for(const [w,o] of [[26,.10],[12,.22],[4,.9]]){const gr=ctx.createLinearGradient(g[0],g[1],top[0],top[1]);gr.addColorStop(0,'#ffffff');gr.addColorStop(.25,col);gr.addColorStop(1,col+'00');ctx.globalAlpha=a*o;ctx.strokeStyle=gr;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(g[0],g[1]);ctx.lineTo(top[0],top[1]);ctx.stroke()}ctx.restore();
 ctx.save();ctx.shadowColor=col;ctx.shadowBlur=22;dotAt(g[0],g[1],8,'#fff');ctx.restore();
 if(label){const fs=big?54:36,w=width(label,fs),x=clamp(top[0],w/2+60,W-w/2-60),y=clamp(top[1]-12,130,H-330);type(label,x,y,fs,'#fffaf0','Display',600,0,900,'center',18);ctx.fillStyle=col;ctx.fillRect(x-w/2,y+12,w,3)}}
function skyArc(p,q,u,col){ // story-order link: an arc through the air, so it does not read as a road
 const d=distKm(p,q);if(d<1.5)return;const g0=ground(p),g1=ground(q),N=64,hgt=Math.min(d*.24,current.Span*.30),pt=f=>proj(mix(p,q,f),hgt*4*f*(1-f),lerp(g0,g1,f));const head=step(.02,.72,u);
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';let last=null;for(let k=0;k<=N;k++){const f=k/N;if(f>head)break;const z=pt(f);if(z&&last){ctx.beginPath();ctx.moveTo(last[0],last[1]);ctx.lineTo(z[0],z[1]);const b=.25+.75*Math.pow(f/Math.max(.01,head),2);ctx.strokeStyle=col;ctx.globalAlpha=.20*b;ctx.lineWidth=13;ctx.stroke();ctx.globalAlpha=.95*b;ctx.strokeStyle='#ffe9bd';ctx.lineWidth=3.4;ctx.stroke()}last=z}
 if(last&&head<.995){ctx.globalAlpha=1;ctx.shadowColor='#ffd98f';ctx.shadowBlur=30;dotAt(last[0],last[1],8,'#fff8e4')}ctx.restore()}
function mapOverlay(o){
 const s=o.s,A=o.mode==='dive'?1-step(.12,.5,o.near+ (1-current.RegionAmt)*.6):1;if(A<=.01)return;const night=(s?.L==='night');ctx.save();ctx.globalAlpha=1;
 const act=s?.region||0,rev=q=>{const d=distKm(q,o.p);return step(1,.8,d/Math.max(1,o.reveal))};
 for(const [r,name,lon,lat,size,ang] of NAMES){const q=ll(lon,lat);groundText(name,q,size,ang,r?mixHex(REGIONS[r].col,'#ffffff',.55):'#bfeef8',A*(r?(r===act||o.all?.96:.50):.55)*rev(q))}
 const blocks=[[0,H-330,1150,H]];if(current.open)blocks.push([0,0,980,700]);const pinP=proj(o.p);if(s&&pinP)blocks.push([pinP[0]-300,pinP[1]-300,pinP[0]+300,pinP[1]+60]);
 for(const [n,lon,lat] of TOWNS){const q=ll(lon,lat);if(s&&distKm(q,o.p)<2.2)continue;const z=proj(q);if(!z||z[0]<70||z[0]>W-150||z[1]<120||z[1]>H-60||z[2]>current.Span*4.2)continue;const w=width(n,27)+30;const b=[z[0]-14,z[1]-26,z[0]+w,z[1]+20];
  if(blocks.some(k=>k[0]<b[2]&&k[2]>b[0]&&k[1]<b[3]&&k[3]>b[1]))continue;blocks.push(b);ctx.globalAlpha=A*rev(q)*.92;dotAt(z[0],z[1],6.5,'#06121e');dotAt(z[0],z[1],4,'#fff3d6');type(n,z[0]+14,z[1]+8,27,'#fdf3dd','Display',600,.3,400,'left',10)}
 if(s&&s.pin){ctx.globalAlpha=A;if(s.i>1&&s.how==='dive'&&!s.pinFar)skyArc(s.prev,s.pin,o.u,GOLD);
  ctx.globalAlpha=A*step(.10,.35,o.how==='rise'?1:o.u);const col=act?REGIONS[act].col:GOLD;beam(s.pin,col,o.time,1,s.row.pin,true)}
 ctx.restore()}
function mixHex(a,b,t){const f=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const x=f(a),y=f(b);return '#'+x.map((v,i)=>Math.round(lerp(v,y[i],t)).toString(16).padStart(2,'0')).join('')}
function cityOverlay(o){
 const s=o.s;ctx.save();const main=s.c.at==='upper'||s.c.at==='hasmon'?null:s.c.at;const blocks=[[0,H-330,1150,H]];
 for(const [k,[lon,lat,name]] of Object.entries(SITES)){const q=plus(CITY0,cityKm(lon,lat)),hgt=k==='temple'?.09:k==='antonia'?.06:.035,z=proj(q,hgt*1.2);if(!z||z[0]<150||z[0]>W-190||z[1]<130||z[1]>H-90)continue;
  const on=k===main,w=width(name,on?34:22,'Atlas',600,3),b=[z[0]-w/2-10,z[1]-40,z[0]+w/2+10,z[1]+12];if(!on&&blocks.some(r=>r[0]<b[2]&&r[2]>b[0]&&r[1]<b[3]&&r[3]>b[1]))continue;blocks.push(b);
  const g=proj(q);ctx.globalAlpha=(on?1:.82)*step(.05,.3,o.u);if(g){ctx.strokeStyle=on?GOLD:'#ffffff99';ctx.lineWidth=on?3:1.6;ctx.beginPath();ctx.moveTo(g[0],g[1]);ctx.lineTo(z[0],z[1]);ctx.stroke();dotAt(g[0],g[1],on?7:3.5,on?GOLD:'#fff')}
  type(name,z[0],z[1]-10,on?34:22,on?'#fff3cf':'#f6efe0','Atlas',600,3,700,'center',14)}
 ctx.restore()}
// ---- type system
const ROMAN=['I','II','III','IV','V','VI','VII'];
function panel(k,i,sec,v,o){
 const s=SCENES[i],r=s.row,t=T[i],col=CHAP[r.ch]||GOLD,X=108,inn=out3(sec/.55),dur=(t.e-t.s)/FPS,out=1-step(dur-.28,dur-.02,sec);ctx.save();
 let g=ctx.createLinearGradient(0,H,0,H-470);g.addColorStop(0,'#020813f0');g.addColorStop(.45,'#020813a0');g.addColorStop(1,'#02081300');ctx.fillStyle=g;ctx.fillRect(0,H-470,W,470);
 g=ctx.createLinearGradient(0,0,0,150);g.addColorStop(0,'#02081399');g.addColorStop(1,'#02081300');ctx.fillStyle=g;ctx.fillRect(0,0,W,150);
 // journey bar: 47 stops, coloured by chapter
 const bw=(W-2*X)/47;for(let q=1;q<=47;q++){const c=CHAP[rows[q-1].ch],f=q<i?1:q===i?v:0;ctx.fillStyle='#ffffff2e';ctx.fillRect(X+(q-1)*bw,52,bw-5,4);if(f){ctx.fillStyle=c;ctx.fillRect(X+(q-1)*bw,52,(bw-5)*f,4)}}
 const chi=[...new Set(rows.map(z=>z.ch))].indexOf(r.ch);type(ROMAN[chi]+'   '+r.ch.toUpperCase(),X,96,24,col,'Atlas',600,4.5);type(String(i).padStart(2,'0')+' / 47',W-X,96,24,'#fff6e3cc','Atlas',600,3,300,'right');
 ctx.globalAlpha=out;
 // title rises out of a mask
 const ty=H-206;ctx.save();ctx.beginPath();ctx.rect(X-20,ty-104,1700,140);ctx.clip();type(r.title,X-4,ty+(1-inn)*110,102,IV,'Display',600,-.5,1500,'left',16);ctx.restore();
 ctx.fillStyle=col;ctx.fillRect(X,ty+30,inn*Math.min(420,width(r.title,102)),4);
 // caption follows the voice
 const words=t.words,size=47;let x=X,y=H-116;const sp=width(' ',size);for(const [w,a] of words){const lit=clamp((sec-a+.05)/.12),W1=width(w,size);ctx.globalAlpha=out*step(.15,.5,sec)*lerp(.38,1,lit);type(w,x,y,size,lit>.5?'#fffaf0':'#cfd8e2','Display',600,0,900,'left',12);x+=W1+sp}
 // reference and how sure the location is
 ctx.globalAlpha=out*step(.25,.7,sec);const ref='SCRIPTURE  ·  '+r.ref.toUpperCase(),rw=width(ref,23,'Atlas',600,2.2);type(ref,X,H-58,23,col,'Atlas',600,2.2);
 const kd=(/unknown|only|general|reference|inferred/i.test(r.kind)?'':'')+r.kind.toUpperCase(),kw=width(kd,20,'Atlas',600,2)+26,kx=X+rw+26;ctx.strokeStyle='#ffffff66';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(kx,H-79,kw,29,6);ctx.stroke();type(kd,kx+13,H-58,20,'#fff6e3cc','Atlas',600,2);
 const tag=o.mode==='near'?'ARTISTIC RECONSTRUCTION':o.mode==='city'?'CITY MODEL  ·  APPROXIMATE':'FIRST-CENTURY REGIONS  ·  APPROXIMATE';type(tag,W-X,H-58,20,'#fff6e399','Atlas',600,2.4,700,'right');ctx.restore()}
// ---- finishing
const strikes=[[.05,1],[.075,.7],[.20,.9],[.36,1],[.375,.6]];
function lightning(s,v){let f=0;if(s?.lightning)for(const [a,b] of strikes){const d=(v-a)*150;if(d>=0)f=Math.max(f,b*Math.exp(-d/2.4))}return f}
function finish(src,o){ // bloom, vignette, grain-free grade; src is drawn to ctx
 ctx.drawImage(src,0,0,W,H);const b=bloom.getContext('2d');b.globalCompositeOperation='source-over';b.filter='none';b.drawImage(src,0,0,320,180);b.globalCompositeOperation='multiply';b.drawImage(src,0,0,320,180);b.drawImage(src,0,0,320,180);b.globalCompositeOperation='source-over';b.filter='blur(5px)';b.drawImage(bloom,0,0);b.filter='none';
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.imageSmoothingQuality='high';ctx.globalAlpha=.42;ctx.drawImage(bloom,0,0,W,H);ctx.restore();
 const s=o.s,L=o.L;if(o.mode==='near'&&L&&(s.rays||L===LIGHT.rise||L===LIGHT.glory||L===LIGHT.golden)){ // soft light shafts from the sun side
  const sun=norm(L.sun),d=dot(sun,current.Front);if(d>.05){const x=W/2+960*dot(sun,current.Right)*current.Fov/d,y=H/2*(1-current.Shift)-960*dot(sun,current.Up)*current.Fov/d;ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(x,y,0,x,y,1500);g.addColorStop(0,'rgba(255,214,150,.34)');g.addColorStop(.3,'rgba(255,180,110,.12)');g.addColorStop(1,'rgba(255,160,90,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore()}}
 const f=lightning(s,o.v);if(f>.01){ctx.fillStyle=`rgba(205,222,255,${.55*f})`;ctx.fillRect(0,0,W,H)}
 if(s?.doors){const f=Math.exp(-Math.pow((o.mode==='near'?o.n:0)-.62,2)*190);if(o.mode==='near'&&f>.01){ctx.fillStyle=`rgba(255,236,190,${f})`;ctx.fillRect(0,0,W,H)}}
 const v=ctx.createRadialGradient(W/2,H/2,H*.55,W/2,H/2,H*1.12);v.addColorStop(0,'#02061000');v.addColorStop(1,'#020610a8');ctx.fillStyle=v;ctx.fillRect(0,0,W,H)}
function layer(i,v,time,target){ // full picture of a scene without the text panel
 const keep=ctx;ctx=target.getContext('2d');ctx.setTransform(1,0,0,1,0,0);let o;
 if(i===0||i===48)o=bookend(i,v,time);else{o=paintScene(i,v,time);o.how=SCENES[i].how;finish(canvas,o);if(o.mode==='city')cityOverlay(o);else if(o.mode!=='near')mapOverlay(o)}
 ctx=keep;return o}
// 47 lights and the frontiers of the land, joined to the satellite globe
function bookend(i,v,time){
 const op=i===0,f=op?v:1-v,g=clamp(f/.60),u=clamp((f-.545)/.455),o={mode:'open',i,v,time,u,s:null,all:true,p:[-5.0857,-1.1117]};
 if(f>.54){const e=inout(u),L=LIGHT[op?'day':'golden'],m={T:[lerp(0,8,e),lerp(0,-8,e)],span:lerp(202,96,e),az:lerp(0,op?-24:20,e),el:lerp(89.5,44,e),roll:lerp(0,op?-5:3,e)},cam=rigA(o.p,m);Object.assign(o,{span:m.span,reveal:lerp(2,330,step(.12,.72,u)),near:0,T:m.T,L,h:0});
  current=uniforms({i:0,r:0,name:'open'},cam,{...o,regions:1});current.Active=-1;current.open=1;current.Shift=0;current.RegionAmt=1.0;drawGL({region:0},0,false,[]);finish(canvas,o);
  o.s=null;mapOverlay(o);const t=op?step(.30,1,u):1;rows.forEach((r,n)=>{const a=clamp(t*52-n);if(a<=0)return;const z=proj(r.p);if(!z)return;ctx.save();ctx.globalAlpha=a;ctx.shadowColor=GOLD;ctx.shadowBlur=18;dotAt(z[0],z[1],4+6*(1-a)+2.4,'#fff4cf');ctx.restore()})}
 if(f<.60){const a=1-step(.55,.595,f);ctx.save();ctx.globalAlpha=a;const t=tmpB.getContext('2d');earth(t,{i:op?0:48,t:op?g:1-g},{az:0,el:0,zoom:1},rows,W,H,(s,x,y,sz,c)=>{const k=ctx;ctx=t;type(s,x,y+10,sz,c,'Atlas',600,3,900,'center');ctx=k});ctx.drawImage(tmpB,0,0);ctx.restore()}
 return o}
function bookPanel(i,sec,v){
 const op=i===0,t=T[i];ctx.save();const a=op?1-step(.86,.99,v)*0:1;ctx.globalAlpha=a;const compact=op?step(.40,.62,v):1-step(.36,.58,v),g=ctx.createLinearGradient(0,0,1250,0);g.addColorStop(0,'#020813ee');g.addColorStop(.5,'#02081388');g.addColorStop(1,'#02081300');ctx.globalAlpha=lerp(1,.72,compact);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
 const X=112,e=k=>out3((sec-k)/.7),big=lerp(168,112,compact),y0=lerp(470,250,compact);
 const line=(s,y,sz,c,k)=>{ctx.save();ctx.beginPath();ctx.rect(X-20,y-sz*.95,1500,sz*1.25);ctx.clip();ctx.globalAlpha=clamp((sec-k)/.3);type(s,X-5,y+(1-e(k))*sz,sz,c,'Display',600,-1,1500,'left',24);ctx.restore()};
 type(op?'47 SCENES   ·   FOUR GOSPELS   ·   ONE JOURNEY':'MATTHEW 28:20',X,y0-big*1.02,27,GOLD,'Atlas',600,5);line(op?'Where Jesus':'“I am with you',y0,big,IV,op?.15:1.2);line(op?'Walked':'always.”',y0+big*.95,big*1.04,'#ffd68a',op?.35:1.5);
 ctx.fillStyle=GOLD;ctx.fillRect(X,y0+big*1.28,240*e(.5),4);type(op?'From Bethlehem to Bethany':'@calledtoserve',X,y0+big*1.28+58,44,IV,'Display',600,0);
 type('Sentinel-2 cloudless by EOX (modified Copernicus data 2016)  ·  NASA Blue Marble  ·  SRTM  ·  Natural Earth  ·  first-century frontiers approximate',X,H-52,20,'#d5e0e8bb','Atlas',600,1.6,1500);ctx.restore()}
const TR={fade:12,flash:14,whip:12,dip:16};
function join(kind,A,B,p){ // A, B canvases; p 0..1
 if(kind==='fade'){ctx.globalAlpha=1;ctx.drawImage(A,0,0);ctx.globalAlpha=step(0,1,p);ctx.drawImage(B,0,0);ctx.globalAlpha=1}
 else if(kind==='dip'){ctx.drawImage(p<.5?A:B,0,0);ctx.fillStyle=`rgba(2,6,14,${1-Math.abs(2*p-1)})`;ctx.fillRect(0,0,W,H)}
 else if(kind==='flash'){ctx.drawImage(p<.35?A:B,0,0);const f=p<.35?Math.pow(p/.35,2):Math.pow(1-(p-.35)/.65,2);ctx.fillStyle=`rgba(255,232,186,${.96*f})`;ctx.fillRect(0,0,W,H)}
 else{const im=p<.5?A:B,q=p<.5?Math.pow(p*2,2.4)*.5:1-Math.pow((1-p)*2,2.4)*.5,x=p<.5?-q*W*1.1:(1-q)*W*1.1,vel=sin(PI*p)*300,N=14;ctx.fillStyle='#050b14';ctx.fillRect(0,0,W,H);for(let k=0;k<N;k++){ctx.globalAlpha=1/(k+1);const d=x+(k/(N-1)-.5)*vel;ctx.drawImage(im,d,0);ctx.drawImage(im,d+(d<0?W:-W),0)}ctx.globalAlpha=1}}
const inKind=i=>i===0?null:i===48?'fade':SCENES[i].how==='near'||SCENES[i].how==='rise'?(SCENES[i].t||'fade'):'fade';
function renderAtlas(k){
 k=clamp(Math.round(k),0,LAST-1);let i=T.findIndex(s=>k<s.e);const t=T[i],len=t.e-t.s,v=(k-t.s)/(len-1),sec=(k-t.s)/FPS,time=k/FPS;ctx=C.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
 const kind=inKind(i),n=TR[kind]||0,s=SCENES[i];let o;
 if(kind&&k-t.s<n/2){ // second half of the join from the previous scene
  const a=T[i-1];o=layer(i,v,time,tmpA2);layer(i-1,1,(k)/FPS,tmpB2);o=o;join(kind,tmpB2,tmpA2,.5+(k-t.s)/n)}
 else if(i<48&&t.e-k<=TR[inKind(i+1)]/2){const kk=inKind(i+1),m=TR[kk];o=layer(i,v,time,tmpB2);layer(i+1,0,time,tmpA2);join(kk,tmpB2,tmpA2,.5-(t.e-k)/m)}
 else if(s&&s.how==='cut'||s&&s.how==='rise'){const c=Math.round(s.split*(len-1)),kk=s.how==='cut'?(s.t||'fade'):'fade',m=TR[kk],d=k-t.s-c;
  if(Math.abs(d)<m/2){o=layer(i,Math.min(v,s.split-1e-4),time,tmpB2);const o2=layer(i,Math.max(v,s.split+1e-4),time,tmpA2);if(d>=0)o=o2;join(kk,tmpB2,tmpA2,.5+d/m)}else{o=layer(i,v,time,tmpB2);ctx.drawImage(tmpB2,0,0)}}
 else{o=layer(i,v,time,tmpB2);ctx.drawImage(tmpB2,0,0)}
 if(i===0||i===48)bookPanel(i,sec,v);else panel(k,i,sec,v,o);return C}
const tmpA2=new OffscreenCanvas(W,H),tmpB2=new OffscreenCanvas(W,H);window.renderAtlas=renderAtlas;window.LAST=LAST;
init().catch(e=>{window.failure=String(e.stack||e)});
