import {geoOrthographic, geoPath, geoInterpolate} from 'd3-geo';
import {mesh} from 'topojson-client';
import atlas from 'world-atlas/countries-50m.json';
import bounds from './region.json';

const borders=mesh(atlas,atlas.objects.countries,(a,b)=>a!==b);
const rad=Math.PI/180;
const vertex=`#version 300 es
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
// Inverse of geoOrthographic.rotate([-lon,-lat,0]). Same center and radius as the vector pass.
const fragment=`#version 300 es
precision highp float;
uniform sampler2D world,detail;
uniform vec4 region,view;
uniform vec2 pole,canvas;
out vec4 frag;
float rnd(vec2 p){vec3 m=fract(p.xyx*vec3(.107,.103,.101));m+=dot(m,m.zyx+31.32);return fract((m.x+m.y)*m.z);}
void main(){
 vec2 pix=gl_FragCoord.xy*1080./min(canvas.x,canvas.y);
 vec2 q=(pix-vec2(view.x,canvas.y*1080./min(canvas.x,canvas.y)-view.y))/view.z;
 float radius=length(q), d=abs(radius-1.)*view.z;
 vec3 rim=vec3(.15,.55,.99);
 if(radius>1.){
  float star=rnd(floor(pix/3.));
  float s=step(.994,star)*exp(-14.*dot(fract(pix/3.)-.5,fract(pix/3.)-.5));
  vec3 space=vec3(.005,.018,.041)+vec3(.04,.06,.08)*exp(-length(q)*.8);
  frag=vec4(space+vec3(.76,.86,1.)*(s*.59+step(.9996,star)*s)+rim*(.39*exp(-d*.086)+.134*exp(-d*.019)),1.);return;}
 float z=sqrt(max(0.,1.-dot(q,q)));
 float c=cos(pole.y),s=sin(pole.y);
 vec2 ll=degrees(vec2(pole.x+atan(q.x,z*c-q.y*s),asin(clamp(q.y*c+z*s,-1.,1.))));
 ll.x=mod(ll.x+180.,360.)-180.;
 vec2 uv=(ll-region.xy)/(region.zw-region.xy);
 vec2 margins=min(uv,1.-uv);
 float w=smoothstep(0.,.086,min(margins.x,margins.y))*smoothstep(2300.,9700.,view.z);
 vec3 earth=mix(texture(world,vec2(ll.x/360.+.5,.5-ll.y/180.)).rgb,texture(detail,uv).rgb,w);
 vec3 normal=vec3(q,z);
 float light=dot(normal,normalize(vec3(-.71,.52,.76)));
 float limb=pow(1.-z,2.6);
 earth*=mix(.17+.89*smoothstep(-.26,.78,light),1.,smoothstep(1100.,4800.,view.z));
 earth+=rim*(limb*.32+.46*exp(-d*.196));
 frag=vec4(earth,1.);
}`;
export function makeAtlas(images,hydro){
 const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{alpha:false,preserveDrawingBuffer:true});
 if(!gl)throw Error('WebGL 2 is required to sample the NASA maps.');
 const program=gl.createProgram();
 for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(kind);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader)}
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const u=k=>gl.getUniformLocation(program,k);
 images.forEach((image,i)=>{
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,i?gl.CLAMP_TO_EDGE:gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.uniform1i(u(i?'detail':'world'),i)});
 gl.uniform4f(u('region'),bounds.west,bounds.north,bounds.east,bounds.south);
 const water=Object.values(hydro).map(coordinates=>({type:'MultiLineString',coordinates}));
 const E=(a,b,t)=>{const z=Math.min(1,Math.max(0,(t-a)/(b-a)));return z*z*(3-2*z)};
 const area=[35.296,32.24],turn=geoInterpolate([-25,6],area),leave=geoInterpolate([66,16],area);
 const degrees=p=>[35.35+p[0]/94.18,32.25+p[1]/111.17];
 return function globe(ctx,state,cam,rows,W,H,label){
  const tall=W<H,opening=state.i===0,t=opening?state.t:1-state.t;
  const focus=E(.16,.93,t),sweep=E(-.025,.73,t);
  const center=(opening?turn:leave)(sweep);
  center[0]+=cam.az/rad; center[1]=Math.min(85,Math.max(-85,center[1]+cam.el*.19));
  const R=(tall?421:413)*Math.exp(4.32*focus+.13*t)/cam.zoom;
  const X=tall?540:1330-370*E(.2,.71,t),Y=H*.5+(tall?0:22)*Math.sin(t*Math.PI);
  const projection=geoOrthographic().rotate([-center[0],-center[1]]).translate([X,Y]).scale(R).clipExtent([[0,0],[W,H]]).precision(.56);
  const draw=geoPath(projection,ctx);
  if(cv.width!==ctx.canvas.width||cv.height!==ctx.canvas.height){cv.width=ctx.canvas.width;cv.height=ctx.canvas.height}
  gl.viewport(0,0,cv.width,cv.height);
  gl.uniform2f(u('canvas'),cv.width,cv.height);gl.uniform4f(u('view'),X,Y,R,t);
  gl.uniform2f(u('pole'),center[0]*rad,center[1]*rad);gl.drawArrays(gl.TRIANGLES,0,3);
  ctx.drawImage(cv,0,0,W,H);
  const line=(geometry,color,width)=>{ctx.beginPath();draw(geometry);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()};
  ctx.save();ctx.lineJoin='round';ctx.globalAlpha=.19+.36*focus;
  line(borders,'#ffeecd',1.08);
  if(R>3500){
   ctx.globalAlpha=E(3500,12000,R)*.63;
   water.forEach((g,j)=>line(g,j===0?'#8ef3ec':'#67c8e8',j===2?1.55:1.1))}
  ctx.restore();
  const mark=E(.77,.98,t);
  ctx.save();ctx.shadowColor='#ffb543';ctx.shadowBlur=11;
  const plots=[];
  for(const [k,r] of rows.entries()){
   const [x,y]=projection(degrees(r.p)),amount=E(k/53,(k+6)/53,mark);
   if(amount<=0||plots.some(q=>Math.hypot(q[0]-x,q[1]-y)<10))continue;
   plots.push([x,y]);ctx.globalAlpha=amount;
   ctx.fillStyle='#fff1a4';ctx.beginPath();ctx.arc(x,y,5.8,0,2*Math.PI);ctx.fill();
   ctx.strokeStyle='#ffbd50';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(x,y,10,0,2*Math.PI);ctx.stroke()
  }
  ctx.restore();
  ctx.save();ctx.globalAlpha=E(.555,.681,t);
  const blocks=tall?[]:[[331,325,420],[343,160,420],[368,412,420]];
  for(const {name,x:lon,y:lat,color} of [{name:'MEDITERRANEAN SEA',x:33.6,y:32.58,color:'#90ddec'}]){
   const [x,y]=projection([lon,lat]),w=name.length*8.5;
   if((!tall&&x<773&&y<531)||x<w+48||x>W-w-48||y<(tall?562:222)||y>H-(tall?505:136)||blocks.some(([u,v,a])=>Math.abs(u-x)<w+a+16&&Math.abs(v-y)<51)||plots.some(([u,v])=>Math.abs(x-u)<w+8&&Math.abs(y-v)<25))continue;
   blocks.push([x,y,w]);
   ctx.save();ctx.font='600 30px Atlas';ctx.letterSpacing='3px';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.strokeStyle='#021623a9';ctx.lineWidth=5;ctx.lineJoin='round';ctx.strokeText(name,x,y);ctx.restore();
   label(name,x,y,30,color,'Atlas',600,3)
  }
  ctx.restore()
 }
}
export function leg(p,q){
 const ll=a=>[35.35+a[0]/94.18,32.25+a[1]/111.17],arc=geoInterpolate(ll(p),ll(q));
 return t=>{const [lon,lat]=arc(t);return [(lon-35.35)*94.18,(lat-32.25)*111.17]}
}
