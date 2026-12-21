const $=id=>document.getElementById(id),C=$('out'),{rows,bounds,lines,mesh}=info;
let ctx=C.getContext('2d');
const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true,alpha:false});
const PI=Math.PI,sin=Math.sin,cos=Math.cos,clamp=x=>Math.min(1,Math.max(0,x)),lerp=(a,b,t)=>a+(b-a)*t,step=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>a.map(x=>x/Math.hypot(...a)),minus=(a,b)=>a.map((x,i)=>x-b[i]),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
let frame=0,play=false,active=-1,models=[],loaded=[],current,geo,matrix,landMesh,fastMesh,terrain,objects,depth,skyP,shadowTexture,fbo;
const W=1080,H=1920,Max=8232,iv='#fff6e3',gold='#ffcc73',aqua='#60e6dc',hues=['#ffa345','#52e6ce','#ffbe53','#71dfba','#ffc76b','#fda564','#ffca70'];
const seaShots=[3,5,7,13,18,20,21,23,35,45];
function prog(v,f){
 const p=gl.createProgram();
 for(let [src,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
 let s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 let u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){let item=gl.getActiveUniform(p,i);u[item.name.replace('[0]','')]=gl.getUniformLocation(p,item.name)}
 return {p,u}}
function set(P){
 gl.useProgram(P.p);for(const [k,v] of Object.entries(P.u)){
 let val=current[k];if(k.startsWith('grid'))gl.uniform1i(v,Number(k[4]));else if(k=='Depth')gl.uniform1i(v,5);
 else if(k=='coords')gl.uniform4fv(v,val);else if(k=='ShadowView')gl.uniformMatrix4fv(v,false,val);
 else if(typeof val=='number')gl.uniform1f(v,val);else if(val?.length)gl['uniform'+val.length+'fv'](v,val);
 else throw Error('missing '+k)}}
function buffer(a,kind=gl.ARRAY_BUFFER){
 let b=gl.createBuffer();gl.bindBuffer(kind,b);gl.bufferData(kind,a,gl.STATIC_DRAW);return b}
function terrainGrid(n){
 let vao=gl.createVertexArray();gl.bindVertexArray(vao);
 let vertices=new Float32Array((n+1)*(n+1)*2),indices=new Uint32Array(n*n*6),k=0,j=0;
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
 vertices[k++]=x/n*2-1;vertices[k++]=y/n*2-1;
 if(x<n&&y<n){let a=y*(n+1)+x;indices.set([a,a+1,a+n+1,a+n+1,a+1,a+n+2],j);j+=6;}}
 buffer(vertices);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);buffer(indices,gl.ELEMENT_ARRAY_BUFFER);
 return {vao,n:j}}
async function unpack(s){
 const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
function meshV(name){
 if(geo?.name===name)return;
 if(geo){gl.deleteVertexArray(geo.vao);gl.deleteBuffer(geo.b)}
 const a=models[name],ar=new Float32Array(a.length/13*21);
 let k=0;
 for(let j=0;j<a.length;j+=13)for(let t=0;t<3;t++){
  for(let z=0;z<3;z++)ar[k++]=a[j+3*t+z]/4000;
  for(let z=9;z<13;z++)ar[k++]=a[j+z]/4000}
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=buffer(ar);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);
 geo={vao,name,b,n:ar.length/7}}
function setup(){
 terrain=prog(landV,landF);objects=prog(objV,objF);skyP=prog(screenV,skyF);depth=prog(shadowV,'void main(){}');
 landMesh=terrainGrid(336);fastMesh=terrainGrid(140);
 shadowTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,1024,1024,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
 fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadowTexture,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
function raw(p){
 let m=null;
 for(let [j,[x,y,w,h,d]] of grids.entries()){
 let u=(p[0]-x)/w/d+.5,v=(p[1]-y)/h/d+.5;
 if(u<.03||v<.03||u>.97||v>.97)continue;
 m=loaded[j][Math.floor(v*h)*w+Math.floor(u*w)]}
 return m}
function pixelZ(p){const m=raw(p);return m===null?0:(m>>1)-5000}
// Camera control shared with review.html. mode: 'cinematic' (3D flight, tilt, crane and orbit) or 'original'.
// az, el and zoom are the viewer's own offsets from dragging, scrolling or the angle presets. They apply on top of the scripted move.
const cam={mode:'cinematic',az:0,el:0,zoom:1,spin:false,inset:true,route:true,dirty:false};
const night0=[1,34,35,36,37,38],dawn0=[40,41,42,45,47],fire0=[37,45];
function camera(i,t){
 const r=rows[Math.max(0,Math.min(46,i-1))],p=r.p,op=i===0||i===48,wet=+seaShots.includes(i),night=night0.includes(i),dawn=dawn0.includes(i),s1=step(0,.31,t),s2=step(.31,.70,t),near=op?0:step(.42,.725,t);
 const cine=cam.mode!=='original',sg=i%2?1:-1;
 let width=i==3?492:Math.min(202,Math.max(63,r.width*1.54)),end=i==3?337:Math.min(90,Math.max(r.width,19));
 const local=[27,28,29,32,33,34,35,36,37,38,39,40,41,42,44,47].includes(i);
 if(local){width=47;end=12}
 const prev=i>1?rows[i-2].p:p,dist=Math.hypot(...minus(prev,p));
 let delta,travel=0,head=0;
 if(dist<2)delta=[.16*width,.10*width];
 else if(cine){
  // Fly in from the previous scene's place. Far jumps start part of the way along the line and lift higher mid-flight.
  const cap=Math.min(1,2.2*width/dist),v=minus(p,prev);delta=v.map(q=>-q*cap);travel=Math.min(1,dist*cap/width);
  head=Math.atan2(-v[0],v[1]);if(Math.abs(head)>PI/2)head-=Math.sign(head)*PI;head=Math.max(-.85,Math.min(.85,head))}
 else delta=minus(prev,p).map(v=>v*Math.min(1,.23*width/dist));
 const fly=cine?step(0,.36,t):s1;
 let z0=lerp(width,end,s1);
 if(cine)z0*=1+.42*travel*sin(PI*fly);
 let span=Math.exp(lerp(Math.log(z0),Math.log(5.53-1.11*step(.57,1,t)),s2));
 if(op)span=i==0?lerp(202,58,step(0,1,t)):lerp(50,188,step(0,1,t));
 let center=op?mix([-7,9],[21,64],i==0?t:1-t):p.map((x,k)=>x+delta[k]*(1-fly)+span*(k===0?.024:-.063)*(1-near));
 let a,el;
 if(!cine){
  a=op?-.08+.154*t:sg*(.115-.18*s1+(.38-.76*step(.49,1,t))*near);
  el=lerp((op?64:59)+13*s1,wet?10.6:14.2,near)}
 else if(op){
  // Opening swoops from overhead into a low oblique view across Galilee; the closing rises and turns away.
  const u=step(0,1,t);
  a=i==0?lerp(-.62,.08,u):lerp(.08,-.55,u);
  el=i==0?lerp(74,38,step(.04,1,t)):lerp(38,70,u)}
 else{
  const settle=step(.08,.46,t);
  a=lerp(head*.75+sg*.2,-sg*.04,settle)+sg*(.38-.76*step(.49,1,t))*near*1.4;
  el=lerp(lerp(50,44,fly)+8*s2,(wet?10.6:14.2)+9*(1-step(.66,1,t)),near)}
 if([8,17,27,34,43,45].includes(i))el+=near*12;
 if([6,25,40,46,14,16,13].includes(i))el-=near*5;
 a+=cam.az;el=Math.max(lerp(15,6,near),Math.min(89,el+cam.el));
 const rad=el*PI/180,D=[sin(a)*cos(rad),-cos(a)*cos(rad),sin(rad)],Right=[cos(a),sin(a),0],Up=cross(D,Right),Front=D.map(q=>-q);
 const fov=1.51,mag=Math.min(2.8,1.35+span*.011);
 let zoom=span*fov*.88889*cam.zoom;
 if(cine&&!op)zoom*=lerp(1,lerp(1.1,.96,step(.66,1,t)),near);
 const tilt=1+.9*clamp((62-el)/40);
 const h=pixelZ(p)*.001*mag;
 const targetZ=lerp(pixelZ(center)*.001*mag,h,near)+near*(i==40?1.53:[1,2,13,31].includes(i)?1.32:[17,43,45].includes(i)?.78:1.046);
 let Eye=D.map((q,k)=>zoom*q+(k===2?targetZ:center[k]-p[k]));
 let sun=norm([i%2?.62:-.59,1,night?.34:dawn?.28:.61]);
 if([25,46,40,14,6,16].includes(i))sun=norm([i%2?.14:-.18,1,.175]);
 if(i===13||i===45)sun=norm([.26,1,.196]);
 let sx=norm(cross([0,0,1],sun)),sy=cross(sun,sx),orig=[0,0,h+.88],mat=[];
 for(let j=0;j<3;j++)mat.push(sx[j]/4.9,sy[j]/4.9,-sun[j]/8,0);
 mat.push(-dot(sx,orig)/4.9,-dot(sy,orig)/4.9,dot(sun,orig)/8,1);
 current={Eye,Right,Up,Front,Sun:sun,Fov:fov,ShadowView:mat,Span:span,NearView:near,Time:i*7+t*7,Seed:i*2.5,Light:night?.27:dawn?.69:1,Wet:wet,Storm:i===13?.88:i===40?.61:.09,WaterLevel:h,Pos:p,Warm:night?[.95,.57,.28]:[1,.747,.48],Center:center,Az:a,Size:span*lerp(1.22*tilt,2.65,near)*Math.max(1,cam.zoom),Swing:+(i===13),Height:h-.46*(1-step(.431,.65,t)),Glow:night?2.2:i===41?1.62:.37,Fire:+[37,45].includes(i),Resolution:[canvas.width,canvas.height],coords:grids.flatMap(([x,y,w,l,d])=>[x,y,w*d,l*d])};
 if(i===13)current.Storm=lerp(.97,.22,step(.74,1,t));
 return {r,p,i,t,near,op,a,el,span,h,mag,center,wet,night,dawn,fire:fire0.includes(i),storm:current.Storm,travel}}
function scene(glow){
 const {r,near}=glow,visible=near>.005;
 if(visible){
 meshV(r.name);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,1024,1024);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.bindVertexArray(geo.vao);set(depth);gl.drawArrays(gl.TRIANGLES,0,geo.n);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
 gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);set(skyP);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);let g=canvas.width>=540?landMesh:fastMesh;
 gl.bindVertexArray(g.vao);set(terrain);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_INT,0);
 if(visible){gl.bindVertexArray(geo.vao);set(objects);gl.drawArrays(gl.TRIANGLES,0,geo.n)}}
function proj(p,h){
 let a=current,v=minus([p[0]-a.Pos[0],p[1]-a.Pos[1],h??pixelZ(p)*.001*Math.min(2.8,1.35+a.Span*.011)],a.Eye);
 let z=dot(v,a.Front);if(z<=.02)return [-10000,-10000];
 return [W*.5+960*dot(v,a.Right)*a.Fov/z,H*.5-960*dot(v,a.Up)*a.Fov/z]}
function type(s,x,y,size,col=iv,face='Georgia',weight=400,space=0,max=930){
 ctx.fillStyle=col;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=weight+' '+size+'px '+face;ctx.letterSpacing=space+'px';ctx.shadowColor='#05131b';ctx.shadowBlur=9;
 ctx.fillText(s,x,y,max);ctx.shadowBlur=0;ctx.letterSpacing='0px'}
function grad(a,b,alpha,col='#04111d'){
 let v=ctx.createLinearGradient(0,a,0,b);v.addColorStop(0,col);v.addColorStop(1,col+'00');
 ctx.globalAlpha=alpha;ctx.fillStyle=v;ctx.fillRect(0,Math.min(a,b),W,Math.abs(a-b));ctx.globalAlpha=1}
function path(points){
 ctx.beginPath();for(let [x,y] of points)ctx.lineTo(x,y)}
function circle(x,y,r,col,width,fill=false){
 ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.fillStyle=col;fill?ctx.fill():ctx.stroke()}
function pin(x,y,form,c,t){
 ctx.save();ctx.shadowColor=c;ctx.shadowBlur=18;
 if(form===2){ctx.setLineDash([10,7]);ctx.beginPath();ctx.ellipse(x,y,74+5*sin(t*9),41,0,0,PI*2);ctx.strokeStyle=c;ctx.lineWidth=3;ctx.stroke();ctx.setLineDash([])}
 else{circle(x,y,28+7*sin(t*12),c,2);circle(x,y,16,'#061c26',0,true);circle(x,y,11,c,4,form===0)}
 ctx.restore()}
const refs=[['Jerusalem',35.234,31.777],['Nazareth',35.298,32.702],['Bethlehem',35.2076,31.7043],['Capernaum',35.575,32.881],['Jericho',35.436,31.852],['Tyre',35.196,33.27],['Sidon',35.372,33.561],['Nain',35.35,32.631],['Bethany',35.256,31.772],['Sea of Galilee',35.59,32.802],['Dead Sea',35.495,31.51],['Mediterranean Sea',34.43,32.389],['Jordan River',35.55,32.083],['Samaria',35.232,32.25],['Galilee',35.363,32.81],['Judea',35.084,31.68],['Mount of Olives',35.246,31.778],['Temple Mount',35.235,31.778]];
// Lightning for the storm on the lake. Frame-exact, so exports and the sound track agree with the picture.
const strikes=[.12,.15,.33,.56];
function lightning(i,t){
 if(i!==13)return 0;let f=0;
 for(const s of strikes){const d=(t-s)*167;if(d>=0)f=Math.max(f,Math.exp(-d/2.2)*(d<1?1:.8+.2*sin(d*3)))}
 return f*(1-step(.7,.8,t))}
const seenKey=q=>q.map(Math.round).join();
// Opening and closing: every place in the film appears on the map, one after another.
function places(f){
 const base=ctx.globalAlpha,seen=new Set();ctx.save();ctx.shadowColor=gold;ctx.shadowBlur=14;
 rows.forEach((r,n)=>{
  const k=seenKey(r.p),a=clamp(f*49-n);if(seen.has(k)||a<=0)return;seen.add(k);
  const [u,v]=proj(r.p);if(u<0||u>W||v<0||v>H)return;
  ctx.globalAlpha=base*a;circle(u,v,7,gold,0,true);circle(u,v,13,'#ffe2a8',2)});
 ctx.restore()}
// Map phase: the places already visited, plus a dotted line from the previous scene's place to this one.
// The line joins scenes in story order. It is not a travel route.
function journey(s){
 const {i,p,t}=s;if(i<2)return;
 const q=rows[i-2],d=Math.hypot(...minus(q.p,p)),seen=new Set();
 ctx.save();
 for(let n=0;n<i-1;n++){
  const o=rows[n].p,k=seenKey(o);if(seen.has(k)||Math.hypot(...minus(o,p))<1)continue;seen.add(k);
  const [u,v]=proj(o);if(u<-50||u>W+50||v<-50||v>H+50)continue;circle(u,v,6,'#fff6e3c0',0,true)}
 if(d>1.5){
  ctx.lineCap='round';ctx.shadowColor=gold;ctx.shadowBlur=14;ctx.strokeStyle='#ffd58ae0';ctx.lineWidth=6;ctx.setLineDash([1,15]);ctx.lineDashOffset=-t*320;
  ctx.beginPath();let off=true;
  for(let n=0;n<=72;n++){const f=n/72,[x,y]=proj([lerp(q.p[0],p[0],f),lerp(q.p[1],p[1],f)]);if(x<-9000){off=true;continue}off?ctx.moveTo(x,y):ctx.lineTo(x,y);off=false}
  ctx.stroke();ctx.setLineDash([]);
  const [u,v]=proj(q.p);circle(u,v,14,'#ffd58a',3);ctx.shadowBlur=0;
  if(!refs.some(x=>x[0]===q.pin)&&u>160&&u<W-160&&v>430&&v<1370)type(q.pin,u,v+46,28,'#f6e7c8','Georgia',400,.6)}
 ctx.restore()}
// Locator inset: a shaded relief drawn once from the same elevation grids as the 3D terrain.
const box={x0:-62,x1:58,y0:-98,y1:160,X:868,Y:318,w:176};box.h=box.w*(box.y1-box.y0)/(box.x1-box.x0);
let insetImg=null;
const toBox=q=>[box.X+(q[0]-box.x0)/(box.x1-box.x0)*box.w,box.Y+(box.y1-q[1])/(box.y1-box.y0)*box.h];
function buildInset(){
 const s=2.5,w=Math.round(box.w*s),h=Math.round(box.h*s),c=document.createElement('canvas');c.width=w;c.height=h;
 const o=c.getContext('2d'),img=o.createImageData(w,h),Z=new Float32Array(w*h),wet=new Uint8Array(w*h),kx=(box.x1-box.x0)/w,ky=(box.y1-box.y0)/h,L=norm([-.5,.5,.7]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const m=raw([box.x0+(x+.5)*kx,box.y1-(y+.5)*ky]);Z[y*w+x]=m===null?0:(m>>1)-5000;wet[y*w+x]=m===null?1:m&1}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const j=y*w+x,dx=(Z[y*w+Math.min(w-1,x+1)]-Z[y*w+Math.max(0,x-1)])/(2000*kx)*2.6,dy=(Z[Math.max(0,y-1)*w+x]-Z[Math.min(h-1,y+1)*w+x])/(2000*ky)*2.6;
  const n=norm([-dx,-dy,1]),sh=Math.max(0,dot(n,L)),X=box.x0+(x+.5)*kx,Y=box.y1-(y+.5)*ky,z=Z[j];
  let col;
  if(wet[j])col=mix([.1,.37,.41],[.03,.16,.22],clamp(-z/500));
  else{
   col=mix([.34,.39,.21],[.67,.54,.35],clamp(.5-Y/150+Math.max(0,X-12)/55));
   col=mix(col,[.8,.7,.52],clamp((z-550)/700)*.55);if(z<-150)col=mix(col,[.52,.4,.26],.35);
   col=col.map(v=>v*(.4+.92*sh))}
  for(let k=0;k<3;k++)img.data[j*4+k]=Math.max(0,Math.min(255,col[k]*255));img.data[j*4+3]=255}
 o.putImageData(img,0,0);
 o.setTransform(s,0,0,s,-box.X*s,-box.Y*s);o.lineJoin='round';
 for(const pts of info.rivers){o.beginPath();pts.forEach(q=>o.lineTo(...toBox(q)));o.strokeStyle='#6ec0d0';o.lineWidth=.9;o.stroke()}
 for(const [mode,pts] of lines){o.beginPath();pts.forEach(q=>o.lineTo(...toBox(q)));o.setLineDash(mode?[3,2]:[]);o.strokeStyle=mode?'#f1daac70':'#faf0d790';o.lineWidth=.7;o.stroke()}
 insetImg=c}
function locator(s,cl){
 if(!insetImg)return;
 const {i,p,t,center,r}=s,{X,Y,w,h}=box,round=()=>{ctx.beginPath();ctx.roundRect(X,Y,w,h,14)};
 ctx.save();
 ctx.shadowColor='#000c';ctx.shadowBlur=24;ctx.fillStyle='#061219';round();ctx.fill();ctx.shadowBlur=0;
 ctx.save();round();ctx.clip();ctx.drawImage(insetImg,X,Y,w,h);
 for(let n=0;n<i-1;n++){const [u,v]=toBox(rows[n].p);circle(u,v,2.6,'#fff6e3c0',0,true)}
 if(cam.route&&i>1){const a=toBox(rows[i-2].p),b=toBox(p);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.setLineDash([1,5]);ctx.lineCap='round';ctx.strokeStyle='#ffd58a';ctx.lineWidth=2.4;ctx.stroke();ctx.setLineDash([])}
 // The camera: its ground position and a wedge for the direction and width of the view.
 const g=toBox([p[0]+current.Eye[0],p[1]+current.Eye[1]]),f=toBox(center),dir=Math.atan2(f[1]-g[1],f[0]-g[0]),len=Math.max(20,Math.hypot(f[0]-g[0],f[1]-g[1])*1.7);
 ctx.beginPath();ctx.moveTo(...g);ctx.arc(g[0],g[1],len,dir-.36,dir+.36);ctx.closePath();
 const fan=ctx.createRadialGradient(g[0],g[1],0,g[0],g[1],len);fan.addColorStop(0,cl+'90');fan.addColorStop(1,cl+'10');ctx.fillStyle=fan;ctx.fill();
 circle(g[0],g[1],3.6,iv,0,true);
 const [u,v]=toBox(p);
 if(u<X||u>X+w||v<Y||v>Y+h){
  const cx=X+w/2,cy=Y+h/2,ang=Math.atan2(v-cy,u-cx),k=Math.min((w/2-16)/Math.abs(cos(ang)),(h/2-16)/Math.abs(sin(ang))),ax=cx+cos(ang)*k,ay=cy+sin(ang)*k;
  ctx.save();ctx.translate(ax,ay);ctx.rotate(ang);path([[12,0],[-9,-10],[-4,0],[-9,10]]);ctx.fillStyle=cl;ctx.fill();ctx.restore();
  type(r.pin.toUpperCase(),Math.min(X+w-44,Math.max(X+44,ax-cos(ang)*34)),ay-sin(ang)*34,17,cl,'Arial',600,2)}
 else{circle(u,v,8+3*sin(t*12),cl,2.4);circle(u,v,4.2,cl,0,true)}
 ctx.restore();
 ctx.strokeStyle='#fff6e350';ctx.lineWidth=1.5;round();ctx.stroke();
 type('LOCATOR',X+w/2,Y+h+24,17,cl,'Arial',600,3);
 ctx.restore()}
function overlay(state){
 let {i,r,p,t,near,op,span,h,mag,center}=state,cl=r.key==='Sea of Galilee'?aqua:hues[[1,5,11,20,26,33,41].filter(n=>n<=i).length-1]||gold;
 const weight=1-step(.37,.51,t);
 const flash=lightning(i,t);
 if(flash>.003){ctx.fillStyle='rgba(214,226,255,'+(.62*flash).toFixed(3)+')';ctx.fillRect(0,0,W,H)}
 if(op||weight>.002){
 ctx.save();ctx.globalAlpha=op?.64:weight;
 const bbox=q=>Math.abs(q[0]-center[0])<span*1.53&&Math.abs(q[1]-center[1])<span*2.1;
 if(op)places(i?1:step(.08,.8,t));
 else if(cam.route)journey(state);
 for(const pts of info.rivers){
  if(!pts.some(bbox))continue;
  ctx.lineWidth=span>150?2.6:3.2;ctx.strokeStyle=span>150?'#2b799c':'#2c6b7a';ctx.lineJoin='round';
  ctx.beginPath();let off=true;for(const pt of pts){if(!bbox(pt)){off=true;continue}let [x,y]=proj(pt);if(x<-9000){off=true;continue}if(off)ctx.moveTo(x,y);else ctx.lineTo(x,y);off=false}ctx.stroke()}
 for(const [mode,pts] of lines){
 if(!pts.some(bbox))continue;ctx.setLineDash(mode?[9,7]:[]);ctx.strokeStyle=mode?'#f1daacb0':'#faf0d7bb';ctx.lineWidth=mode?1.9:2.5;
 ctx.beginPath();let off=true;for(const pt of pts){if(!bbox(pt)){off=true;continue}let [x,y]=proj(pt);if(x<-9000){off=true;continue}if(off)ctx.moveTo(x,y);else ctx.lineTo(x,y);off=false}ctx.stroke()}
 ctx.setLineDash([]);
 if(!op&&r.key){
  for(let poly of bounds[r.key]||[]){
   if(!poly.some(bbox))continue;
   path(poly.map(q=>proj(q)));ctx.closePath();ctx.fillStyle=cl+'31';ctx.fill();
   ctx.strokeStyle=cl;ctx.lineWidth=4.6;ctx.shadowColor=cl;ctx.shadowBlur=11;ctx.stroke();ctx.shadowBlur=0;
  }}
 let [x,y]=proj(p,h);
 let blocks=op?[[0,1080,0,676]]:[[x-266,x+266,y-170,y+70]];
 if(!op&&cam.inset)blocks.push([60,225,340,480],[box.X-20,box.X+box.w+20,box.Y-20,box.Y+box.h+50]);
 for(let [name,lon,lat] of refs){
  if(!op&&(name===r.pin||name===r.title||name===r.key))continue;
  let q=[(lon-35.35)*94.18,(lat-32.25)*111.17];
  if(!bbox(q))continue;
  const [u,v]=proj(q);let size=name.length*8+26;
  if(u<size||u>W-size||v<385||v>1400||blocks.some(b=>b[0]<u+size&&b[1]>u-size&&b[2]<v+36&&b[3]>v-36))continue;
  blocks.push([u-size,u+size,v-46,v+42]);if(!name.includes('Sea')&&name!=='Jordan River'&&!['Galilee','Samaria','Judea'].includes(name))circle(u,v+26,5,iv,2,true);
  type(name,u,v,31,'#f0efdd','Georgia',400,1.2)}
 if(!op){
  pin(x,y,r.form,cl,t);
  ctx.beginPath();ctx.moveTo(x,y-39);ctx.lineTo(x,y-77);ctx.lineWidth=2.5;ctx.strokeStyle=cl;ctx.stroke();
  type(r.pin,Math.min(704,Math.max(376,x)),y-116,46,iv,'Georgia',600,0,721)
 }
 ctx.restore()}
 grad(0,568,.94);grad(1920,1219,.985);
 if(op){
  grad(0,1005,.65);
  type(i?'MATTHEW 28:20':'A  G O S P E L   A T L A S',540,232,33,gold,'Arial',600,4);
  type(i?'“I am with you':'Where Jesus',540,403,132);
  type(i?'always”':'Walked',540,546,139);
  type(i?'The four Gospels':'From Bethlehem to Bethany',540,1538,55);
  type(i?'SRTM   /   USGS   /   NATURAL EARTH   /   GEOBOUNDARIES':'47 SCENES    •    FOUR GOSPELS',540,1656,28,gold,'Arial',600,3);
  return}
 type(String(i).padStart(2,'0')+'   /   '+r.ch.toUpperCase(),540,142,32,cl,'Arial',600,5);
 type(r.title,540,258,94,iv,'Georgia',400,.2,910);
 if(near<.95){
  ctx.save();ctx.globalAlpha=1-near;
  const n=proj([center[0],center[1]+.01*span],h),s=proj(center,h);
  ctx.translate(cam.inset?142:938,412);ctx.rotate(Math.atan2(n[1]-s[1],n[0]-s[0])+PI/2);type('N',0,-45,24,iv,'Arial',600);
  path([[0,-21],[12,20],[0,13],[-12,20]]);ctx.fillStyle=iv;ctx.fill();ctx.restore()}
 if(cam.inset)locator(state,cl);
 const key=r.key==='Sea of Galilee'?'LAKE SHORELINE':r.key==='Egypt'?'MODERN BORDER':r.key?'MODERN DISTRICT  ·  '+r.key.slice(4).toUpperCase():'REGIONAL VIEW';
 const tag=t<.49?key:'ARTISTIC RECONSTRUCTION';
 type(tag,540,1428,26,cl,'Arial',600,3.3,889);
 ctx.fillStyle=cl;ctx.fillRect(475,1477,130,2);
 let [a,b]=r.story.split('\n');
 type(a,540,1548,49,iv,'Georgia',400,0,927);type(b||'',540,1610,49,iv,'Georgia',400,0,927);
 type(r.ref.toUpperCase()+'    /    '+r.kind.toUpperCase(),540,1716,29,cl,'Arial',600,2.4,898)}
function paint(k,res,context){
 let i=Math.floor(k/168),t=(k%168)/167;
 if(canvas.width!==res){canvas.width=res;canvas.height=res*16/9}
 if(context.canvas.width!==res){context.canvas.width=res;context.canvas.height=res*16/9}
 let state=camera(i,t);scene(state);context.setTransform(1,0,0,1,0,0);context.drawImage(canvas,0,0);context.setTransform(res/1080,0,0,res/1080,0,0);
 const old=ctx;ctx=context;try{overlay(state)}finally{ctx=old}
 return state}
function draw(k,res=540){
 frame=Math.max(0,Math.min(Max-1,Math.round(k)));cam.dirty=false;
 const state=paint(frame,res,ctx);update(Math.floor(frame/168));
 if(typeof Sound!=='undefined')Sound.frame(state,frame,play)}
async function init(){
 if(!gl)throw Error('This preview requires WebGL 2. Open it in a recent version of Chrome, Safari or Firefox.');
 setup();let floatLinear=gl.getExtension('OES_texture_float_linear');
 for(let j=0;j<grids.length;j++){
 const [x,y,w,h,d,s]=grids[j],arr=new Uint16Array(await unpack(s));loaded[j]=arr;const nums=new Float32Array(arr.length*2);
 for(let a=0;a<arr.length;a++){nums[a*2]=(arr[a]>>1)-5000;nums[a*2+1]=arr[a]&1}
 gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,w,h,0,gl.RG,gl.FLOAT,nums);
 for(let n of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,n,floatLinear?gl.LINEAR:gl.NEAREST);
 for(let n of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,n,gl.CLAMP_TO_EDGE)}
 await Promise.all(Object.entries(mesh).map(async ([k,s])=>models[k]=new Int16Array(await unpack(s))));
 buildInset();
 draw(13*168+36);window.ready=true}

