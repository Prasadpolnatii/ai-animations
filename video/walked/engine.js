// "Where Jesus Walked" renderer, second edition. Terrain engine by the first edition; camera, light, frontiers, city,
// cast, transitions and type are new. window.renderAtlas(frame) paints one 24 fps frame, fully deterministic.
const $=id=>document.getElementById(id),C=$('out'),{rows}=info;
let ctx=C.getContext('2d');
const canvas=document.createElement('canvas');canvas.width=1920;canvas.height=1080;const gl=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true,alpha:false});
const PI=Math.PI,sin=Math.sin,cos=Math.cos,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,
 step=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)},inout=t=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10)},out3=t=>1-Math.pow(1-clamp(t),3),
 mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},
 minus=(a,b)=>a.map((x,i)=>x-b[i]),plus=(a,b)=>a.map((x,i)=>x+b[i]),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x],
 rgb=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,1.8));
const W=1920,H=1080,FOV=1.51,Asp=[1,16/9],Scr=[1,9/16];
let models={},loaded=[],current,geos={},landMesh,near3,terrain,objects,depth,skyP,wallP,cityP,shadowTexture,fbo,walls={},city=null,lakeRing;
function prog(v,f){
 const p=gl.createProgram();
 for(let [src,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
  let s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 let u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){let item=gl.getActiveUniform(p,i);u[item.name.replace('[0]','')]=gl.getUniformLocation(p,item.name)}
 return {p,u}}
const UNIT={grid0:0,grid1:1,grid2:2,grid3:3,grid4:4,Depth:5,LandT:6,JeruT:7,LakeT:8,Regions:9,Marble:12,Shore:13};
function set(P){
 gl.useProgram(P.p);for(const [k,v] of Object.entries(P.u)){
  const val=current[k];if(k in UNIT)gl.uniform1i(v,UNIT[k]);
  else if(k=='coords')gl.uniform4fv(v,val);else if(k=='RegCol')gl.uniform3fv(v,val);else if(k=='ShadowView')gl.uniformMatrix4fv(v,false,val);
  else if(typeof val=='number')gl.uniform1f(v,val);else if(val?.length)gl['uniform'+val.length+'fv'](v,val);
  else throw Error('missing uniform '+k)}}
function buffer(a,kind=gl.ARRAY_BUFFER){let b=gl.createBuffer();gl.bindBuffer(kind,b);gl.bufferData(kind,a,gl.STATIC_DRAW);return b}
function terrainGrid(n){
 let vao=gl.createVertexArray();gl.bindVertexArray(vao);
 let vertices=new Float32Array((n+1)*(n+1)*2),indices=new Uint32Array(n*n*6),k=0,j=0;
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){vertices[k++]=x/n*2-1;vertices[k++]=y/n*2-1;
  if(x<n&&y<n){let a=y*(n+1)+x;indices.set([a,a+1,a+n+1,a+n+1,a+1,a+n+2],j);j+=6}}
 buffer(vertices);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);buffer(indices,gl.ELEMENT_ARRAY_BUFFER);
 return {vao,n:j}}
async function unpack(s){
 const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
function meshV(name){
 if(geos[name])return geos[name];
 const a=models[name];if(!a)throw Error('no mesh '+name);
 const ar=new Float32Array(a.length/13*21);let k=0;
 for(let j=0;j<a.length;j+=13)for(let t=0;t<3;t++){
  for(let z=0;z<3;z++)ar[k++]=a[j+3*t+z]/2000;for(let z=9;z<13;z++)ar[k++]=a[j+z]/4000}
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);buffer(ar);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);
 return geos[name]={vao,n:ar.length/7,ar}}
function raw(p){
 let m=null;for(let [j,[x,y,w,h,d]] of grids.entries()){
  let u=(p[0]-x)/w/d+.5,v=(p[1]-y)/h/d+.5;if(u<.03||v<.03||u>.97||v>.97)continue;m=[j,u*w-.5,v*h-.5,w]}
 return m}
// Ground height in metres, bilinear on the finest grid that covers the point.
function ground(p){const q=raw(p);if(!q)return 0;const [j,u,v,w]=q,x=Math.floor(u),y=Math.floor(v),a=u-x,b=v-y,g=loaded[j],z=(i,k)=>(g[k*w+i]>>1)-5000;
 return lerp(lerp(z(x,y),z(x+1,y),a),lerp(z(x,y+1),z(x+1,y+1),a),b)}
function broad(p,r){let s=0,n=0;for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++){const w=Math.exp(-(x*x+y*y)/3);s+=w*ground([p[0]+x*r,p[1]+y*r]);n+=w}return s/n}
const magOf=span=>Math.min(2.8,1.35+span*.011);
// ---------------------------------------------------------------------------------------------------- camera
const dirOf=(az,el)=>[sin(az)*cos(el),-cos(az)*cos(el),sin(el)],DEG=PI/180;
// catmull-rom through [time, value...] keys, eased by the caller
function track(keys,t){
 if(t<=keys[0][0])return keys[0].slice(1);const L=keys.length;if(t>=keys[L-1][0])return keys[L-1].slice(1);
 let i=0;while(keys[i+1][0]<t)i++;const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[Math.min(L-1,i+2)],h=c[0]-b[0],s=(t-b[0])/h;
 return b.slice(1).map((_,k)=>{k++;const m0=i?(c[k]-a[k])/(c[0]-a[0])*h:(c[k]-b[k])*.0,m1=i+2<L?(d[k]-b[k])/(d[0]-b[0])*h:0;
  const s2=s*s,s3=s2*s;return (2*s3-3*s2+1)*b[k]+(s3-2*s2+s)*m0+(-2*s3+3*s2)*c[k]+(s3-s2)*m1})}
// kind of map flight -> {T:[km offset from pin], span, az(deg), el(deg), roll(deg)}; u in 0..1 over the map phase
const MOVES={
 // fall from orbit height, spinning onto the pin
 plunge:(u,s)=>({T:[0,0],span:s.span*Math.exp(lerp(2.35,0,inout(u))),az:lerp(s.a0??-95,s.a1??12,out3(u)),el:lerp(88,s.el??38,step(.25,1,u)),roll:0}),
 // ride behind the light from the previous place, low over the hills
 chase:(u,s)=>{const f=inout(u*.94+.03),g=clamp(f+.055),A=s.leg(1-f),B=s.leg(1-g),hd=Math.atan2(-(s.leg(0)[0]-s.leg(1)[0]),s.leg(0)[1]-s.leg(1)[1])/DEG;
  return {T:minus(mix(A,B,.6),s.pin),span:lerp(s.span*.62,s.span*.8,u)*(1+.9*sin(PI*f)*Math.min(1,s.dist/60)),az:hd+lerp(-14,16,u),el:(s.el??21)+13*sin(PI*f),roll:lerp(-7,6,u)}},
 // straight down on the pin, then the horizon swings into view while we back away
 tilt:(u,s)=>({T:[0,s.span*.22*step(.1,1,u)],span:s.span*lerp(.42,1.12,inout(u)),az:lerp(s.a0??0,s.a1??-28,inout(u)),el:lerp(89,s.el??17,inout(u*1.05)),roll:lerp(-10,0,u)}),
 // sideways track, the pin crosses the frame
 slide:(u,s)=>{const d=s.dir??1,a=(s.a0??18)*DEG,q=lerp(-.62,.10,out3(u))*d*s.span;return {T:[cos(a)*q,sin(a)*q],span:s.span*lerp(1.08,.86,u),az:s.a0??18,el:s.el??27,roll:0}},
 // long arc around the pin
 arc:(u,s)=>({T:[0,0],span:s.span*lerp(1.25,.8,inout(u)),az:lerp(s.a0??-70,s.a1??55,inout(u)),el:lerp(s.el??30,(s.el??30)-9,u),roll:0}),
 // begin close and low, then leap up until every frontier shows
 leap:(u,s)=>({T:s.off?s.off.map(x=>x*u):[0,s.span*.12*u],span:s.span*Math.exp(lerp(-1.25,.55,inout(u))),az:lerp(s.a0??30,s.a1??-8,inout(u)),el:lerp(12,s.el??54,inout(u)),roll:lerp(9,0,out3(u))}),
 // wave height across open water toward the shore
 skim:(u,s)=>{const a=(s.a0??90)*DEG,q=lerp(-1.25,-.12,out3(u))*s.span;return {T:[-sin(a)*q*-1*-1,cos(a)*q],span:s.span*lerp(1,.62,u),az:s.a0??90,el:lerp(8,15,u),roll:lerp(-4,3,u)}},
 // banked turn like an aircraft
 bank:(u,s)=>{const d=s.dir??1;return {T:[lerp(-.5,0,out3(u))*s.span*d,lerp(-.35,0,out3(u))*s.span],span:s.span*lerp(1.2,.72,u),az:d*lerp(74,-6,inout(u)),el:lerp(34,20,u),roll:d*lerp(23,-3,inout(u))}},
 // hold the plan view and turn it slowly: an atlas plate
 plate:(u,s)=>({T:[lerp(-.10,.03,u)*s.span,0],span:s.span*lerp(1.12,.80,inout(u)),az:lerp(s.a0??-16,s.a1??8,u),el:90-.5,roll:0})
};
function rig(E,T,roll,fov){ // world-space basis
 const F=norm(minus(T,E));let R=norm(cross(F,[0,0,1]));if(Math.abs(F[2])>.9995)R=[1,0,0];let U=cross(R,F);
 if(roll){const c=cos(roll*DEG),s=sin(roll*DEG),R2=plus(R.map(x=>x*c),U.map(x=>x*s)),U2=plus(U.map(x=>x*c),R.map(x=>-x*s));R=R2;U=U2}
 return {Eye:E,Front:F,Right:R,Up:U,Fov:fov}}
function rigA(p,m){ // map rig from orbit angles (exact at the pole: azimuth stays defined)
 const az=m.az*DEG,el=clamp(m.el,4,89.6)*DEG,mag=magOf(m.span),D=dirOf(az,el),d=m.span*FOV*.88889,c=plus(p,m.T);
 const tz=broad(c,m.span*.05)*.001*mag+(m.lift||0),E=[m.T[0]+D[0]*d,m.T[1]+D[1]*d,tz+D[2]*d];
 const floor=Math.max(ground([p[0]+E[0],p[1]+E[1]]),broad([p[0]+E[0],p[1]+E[1]],m.span*.03))*.001*mag+m.span*.045;E[2]=Math.max(E[2],floor);
 const T=[m.T[0],m.T[1],tz],F=norm(minus(T,E));let R=[cos(az),sin(az),0],U=cross(R,F);
 const c2=cos(m.roll*DEG),s2=sin(m.roll*DEG),R2=plus(R.map(x=>x*c2),U.map(x=>x*s2)),U2=plus(U.map(x=>x*c2),R.map(x=>-x*s2));
 return {Eye:E,T,Front:F,Right:R2,Up:U2,Fov:FOV,mag,center:c}}
// ---------------------------------------------------------------------------------------------------- state
function uniforms(sc,cam,o){
 const {near,span,p,h,time,L}=o,sun=norm(L.sun),sx=norm(cross([0,0,1],sun)),sy=cross(sun,sx),orig=[0,0,h+.88],mat=[];
 for(let j=0;j<3;j++)mat.push(sx[j]/5.6,sy[j]/5.6,-sun[j]/9,0);mat.push(-dot(sx,orig)/5.6,-dot(sy,orig)/5.6,dot(sun,orig)/9,1);
 const f=cam.Front,flat=norm([f[0],f[1]]),tilt=1-Math.abs(f[2]);
 return {...cam,Sun:sun,ShadowView:mat,Span:span,NearView:near,Time:time,Seed:sc.i*2.5,Light:L.light??1,Wet:+!!sc.wet,Storm:sc.storm?.(o.v)??.09,WaterLevel:h,Pos:p,Warm:L.sunC,
  Center:plus(p,near>.5?[cam.Eye[0]*.35+flat[0]*3,cam.Eye[1]*.35+flat[1]*3]:plus(o.T||[0,0],flat.map(x=>x*span*1.5*tilt))),Az:Math.atan2(-flat[0],flat[1]),
  Size:near>.5?lerp(span*2,17,near):Math.max(o.city?1.35:0,span*lerp(1.0,3.0,tilt)),Swing:+(sc.name==='boat'),Height:h-.46*(1-step(.45,.8,near))+(o.sink||0),Glow:sc.glow??L.glow??.4,Fire:+!!sc.fire,
  Resolution:[canvas.width,canvas.height],Asp,Scr,coords:grids.flatMap(([x,y,w,l,d])=>[x,y,w*d,l*d]),
  SkyLo:L.lo,SkyHi:L.hi,SunC:L.sunC,Amb:L.amb,FogC:L.fog,FogD:sc.fogD??L.fogD??.05,Stars:L.stars||0,Cloud:L.cloud??.6,Expo:sc.expo??L.expo??1,Ground:sc.ground||[.50,.34,.19],Grass:sc.grass||[.10,.17,.04],GrassAmt:sc.grassAmt??.35,
  MapSun:L.mapSun||[-.62,.42,.66],MapTint:L.mapTint||[1.12,1.02,.9],MapSea:L.mapSea||[.012,.115,.155],MapSat:1.08,MapFog:L.mapFog??.16,MapFogC:L.mapFogC||L.lo,
  RegCol:REGCOL,Active:sc.region??0,Reveal:o.reveal??400,RegionAmt:o.regions??1,LineK:1,Shift:lerp(.10,sc.shift??.20,near),Mag:cam.mag||magOf(span),Grow:o.grow??1,Lamps:L.lamps??0,CityO:CITY0,CityMix:o.city?1:0,WallH:span*.052,WallC:REGC[sc.region||0]||[1,1,1],WallA:o.wallA??1}}
const REGC=Array(10).fill([1,1,1]);let REGCOL=new Float32Array(30);
function drawGL(sc,near,cityOn,names){
 const visible=near>.004;
 if(visible){gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,1536,1536);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
  for(const n of names){const g=meshV(n.mesh);current.Off=n.off||[0,0,0];current.Spin=n.spin||[0,0,0,0];gl.bindVertexArray(g.vao);set(depth);gl.drawArrays(gl.TRIANGLES,0,g.n)}gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
 gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);set(skyP);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);const g=near>.999?near3:landMesh;gl.bindVertexArray(g.vao);set(terrain);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_INT,0);
 if(cityOn&&city){gl.bindVertexArray(city.vao);set(cityP);gl.drawArrays(gl.TRIANGLES,0,city.n)}
 if(visible)for(const n of names){const g=meshV(n.mesh);current.Off=n.off||[0,0,0];current.Spin=n.spin||[0,0,0,0];gl.bindVertexArray(g.vao);set(objects);gl.drawArrays(gl.TRIANGLES,0,g.n)}
 if(!cityOn&&near<.6&&sc.region&&current.RegionAmt>0&&walls[sc.region]){
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);current.WallA*=1-near/.6;set(wallP);
  for(const w of walls[sc.region]){gl.bindVertexArray(w.vao);gl.drawArrays(gl.TRIANGLE_STRIP,0,w.n)}gl.depthMask(true);gl.disable(gl.BLEND)}}
let view;
function proj(q,z,g0){ // map km + metres-above-ground (km) -> px
 const a=current,g=(g0??ground(q))*.001*a.Mag+(z||0),v=minus([q[0]-a.Pos[0],q[1]-a.Pos[1],g],a.Eye),d=dot(v,a.Front);
 if(d<=.02*a.Span)return null;return [W*.5+960*dot(v,a.Right)*a.Fov/d,H*.5*(1-a.Shift)-960*dot(v,a.Up)*a.Fov/d,d]}
// ---------------------------------------------------------------------------------------------------- setup
function setup(){
 const M=objV; // moving parts share the object program: Off translates, Spin = [cx, cz, angle, unused] rolls about y
 terrain=prog(landV,marbleF);objects=prog(objV,objF);skyP=prog(screenV,skyF);depth=prog(shadowV,'void main(){}');wallP=prog(wallV,wallF);cityP=prog(cityV,cityF);
 landMesh=terrainGrid(360);near3=terrainGrid(260);
 shadowTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,1536,1536,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
 fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadowTexture,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
function texture(unit,im,mip=true){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
 if(mip){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)}
let earth,bloom,tmpA,tmpB;
async function init(){
 if(!gl)throw Error('WebGL 2 is required');setup();const fl=gl.getExtension('OES_texture_float_linear');
 for(let j=0;j<grids.length;j++){const [x,y,w,h,d,s]=grids[j],arr=new Uint16Array(await unpack(s));loaded[j]=arr;const nums=new Float32Array(arr.length*2);
  for(let a=0;a<arr.length;a++){nums[a*2]=(arr[a]>>1)-5000;nums[a*2+1]=arr[a]&1}
  gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,w,h,0,gl.RG,gl.FLOAT,nums);
  for(let n of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,n,fl?gl.LINEAR:gl.NEAREST);
  for(let n of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,n,gl.CLAMP_TO_EDGE)}
 await Promise.all(Object.entries(MESH).map(async([k,s])=>models[k]=new Int16Array(await unpack(s))));
 const image=async n=>{const r=await fetch(n);return createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'})};
 const font=(f,n,w)=>new FontFace(f,`url("${n}")`,{weight:w||'400'}).load().then(x=>document.fonts.add(x));
 const [world,region,land,jeru,lake,reg]=await Promise.all(['world-grade.jpg','region-grade.jpg','land.jpg','jeru.jpg','lake.jpg','regions.png'].map(image));
 await Promise.all([font('Display','title.woff2'),font('Atlas','label.woff2')]);
 texture(12,region);texture(6,land);texture(7,jeru);texture(8,lake);texture(9,reg,false);
 earth=Satellite.makeAtlas([world,region],WATER);
 const lk=document.createElement('canvas');lk.width=1000;lk.height=1300;const m=lk.getContext('2d');m.beginPath();for(const [x,y] of GALILEE)m.lineTo((x-12)*50,(y-47)*50);m.closePath();m.fillStyle='#fff';m.fill();texture(13,lk);
 for(const [n,r] of Object.entries(REGIONS)){REGC[n]=rgb(r.col);
  walls[n]=r.rings.map(ring=>{const v=[];let l=0,q=ring.concat([ring[0]]);for(let i=0;i<q.length;i++){if(i){const d=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);if(d>4){v.push(...q[i-1],0,l,...q[i],0,l)}l+=d}v.push(...q[i],0,l,...q[i],1,l)}
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);buffer(new Float32Array(v));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);return {vao,n:v.length/4}})}
 REGCOL=new Float32Array(REGC.flat());buildCity();
 tmpA=new OffscreenCanvas(W,H);tmpB=new OffscreenCanvas(W,H);bloom=new OffscreenCanvas(320,180);window.ready=true}
