// First-century Jerusalem as massing on the real relief. Wall lines follow the common reconstruction (First and Second Walls,
// enlarged Temple Mount); every house is illustrative. Positions in km east/north of the sanctuary.
const CITY0=[(35.2354-35.35)*94.18,(31.778-32.25)*111.17];
const cityKm=(lon,lat)=>[(lon-35.2354)*94.18,(lat-31.778)*111.17];
const MOUNT=[[35.2342,31.7761],[35.2371,31.7762],[35.2366,31.7805],[35.2339,31.7800]].map(q=>cityKm(...q));
const WALL=[[35.2371,31.7762],[35.2368,31.7740],[35.2362,31.7712],[35.2352,31.7696],[35.2322,31.7688],[35.2292,31.7690],[35.2277,31.7712],[35.2272,31.7740],[35.2276,31.7763],[35.2303,31.7766],[35.2309,31.7786],[35.2311,31.7806],[35.2326,31.7812],[35.2339,31.7803]].map(q=>cityKm(...q));
const SITES={temple:[35.2354,31.7780,'TEMPLE'],golgotha:[35.2296,31.7785,'GOLGOTHA'],gethsemane:[35.2400,31.7794,'GETHSEMANE'],olives:[35.2453,31.7783,'MOUNT OF OLIVES'],kidron:[35.2388,31.7745,'KIDRON VALLEY'],bethesda:[35.2358,31.7816,'BETHESDA'],
 palace:[35.2281,31.7752,'HEROD’S PALACE'],upper:[35.2294,31.7722,'UPPER CITY'],antonia:[35.2341,31.7805,'ANTONIA'],siloam:[35.2350,31.7708,'SILOAM'],hasmon:[35.2320,31.7760,'HASMONEAN PALACE']};
function inside(p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [x,y]=poly[i],[u,v]=poly[j];if((y>p[1])!==(v>p[1])&&p[0]<(u-x)*(p[1]-y)/(v-y)+x)c=!c}return c}
function buildCity(){
 let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},U=(a,b)=>lerp(a,b,rnd()),V=[];const EX=1.45;
 const gz=q=>ground([q[0]+CITY0[0],q[1]+CITY0[1]]);
 const tri=(a,b,c,m,b0)=>{for(const v of [a,b,c])V.push(v[0],v[1],v[2],...m,b0)};
 const quad=(a,b,c,d,m,b0)=>{tri(a,b,c,m,b0);tri(c,d,a,m,b0)};
 const prism=(poly,z0,z1,m,b0,cap=m)=>{for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];quad([...a,z0],[...b,z0],[...b,z1],[...a,z1],m,b0)}const c=poly.reduce((s,p)=>[s[0]+p[0]/poly.length,s[1]+p[1]/poly.length],[0,0]);for(let i=0;i<poly.length;i++)tri([...c,z1],[...poly[i],z1],[...poly[(i+1)%poly.length],z1],cap,b0)};
 const rect=(x,y,w,d,a)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*w/2*cos(a)-v*d/2*sin(a),y+u*w/2*sin(a)+v*d/2*cos(a)]);
 const box=(x,y,w,d,h,a,m,z0,cap)=>{const b=gz([x,y]);prism(rect(x,y,w,d,a),z0??-.012,h*EX,m,b,cap)};
 const stone=f=>[.86*f,.71*f,.52*f,0],ramp=f=>[.86*f,.71*f,.52*f,.2],roof=f=>[.93*f,.80*f,.62*f,.2],ivory=[1.02,.94,.80,.2],goldM=[1.0,.66,.20,.6],terra=[.72,.34,.18,.2];
 // houses
 const kidLine=x=>x<.13;let n=0;
 for(let x=-.82;x<.20;x+=.0172)for(let y=-1.06;y<.40;y+=.0172){
  const p=[x+U(-.004,.004),y+U(-.004,.004)];if(!inside(p,WALL)||inside(p,MOUNT))continue;
  if(Math.min(...MOUNT.map((q,i)=>{const b=MOUNT[(i+1)%4],t=clamp(((p[0]-q[0])*(b[0]-q[0])+(p[1]-q[1])*(b[1]-q[1]))/((b[0]-q[0])**2+(b[1]-q[1])**2));return Math.hypot(p[0]-lerp(q[0],b[0],t),p[1]-lerp(q[1],b[1],t))}))<.028)continue;
  if((Math.round(x/.0172)%6===0)||(Math.round((y+x*.3)/.0172)%8===0)||rnd()<.06)continue;            // streets and courts
  const pal=cityKm(35.2281,31.7752);if(Math.abs(p[0]-pal[0])<.075&&Math.abs(p[1]-pal[1])<.16)continue;
  const rich=p[0]<-.38?1.25:1,f=U(.72,1.10),a=.22*sin(p[0]*4+p[1]*5)+U(-.06,.06),w=U(.0105,.0155)*rich,d=U(.0105,.0155)*rich,h=U(.0045,.0095)*rich;
  box(p[0],p[1],w,d,h,a,stone(f),undefined,rnd()<.12?terra:roof(f*U(.85,1.08)));if(rnd()<.42)box(p[0]+w*.18,p[1]-d*.16,w*.5,d*.5,h+U(.003,.006),a,stone(f*.96),undefined,roof(f));n++}
 // suburbs, tombs and terraces
 for(let k=0;k<210;k++){const a=U(0,2*PI),r=U(.75,2.0),p=[r*cos(a)-.25,r*sin(a)-.25];if(inside(p,WALL)||(p[0]>.12&&p[0]<.42&&p[1]<.5))continue;box(p[0],p[1],U(.009,.014),U(.009,.014),U(.004,.007),U(0,3),stone(U(.7,1)),undefined,roof(U(.8,1)))}
 // walls and towers
 const seg=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/.032)),ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
  for(let i=0;i<n;i++){const q=mix(a,b,(i+.5)/n);box(q[0],q[1],L/n*1.04,.0062,.0125,ang,ramp(1.02),undefined,ivory);if(i%2===0){const t=mix(a,b,i/n);box(t[0],t[1],.0125,.0125,.0185,ang,ramp(1.08),undefined,ivory)}}};
 for(let i=0;i<WALL.length-1;i++)seg(WALL[i],WALL[i+1]);
 seg(cityKm(35.2303,31.7766),cityKm(35.2338,31.7768));                                                    // First Wall, north side
 // Temple Mount: retaining walls to one level, porticoes, court, sanctuary facing east
 const lev=747;prism(MOUNT,-.095,.001,ramp(1.12),lev,[.95,.86,.70,.2]);
 for(let i=0;i<4;i++){const a=MOUNT[i],b=MOUNT[(i+1)%4],c=[0,.0],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ang=Math.atan2(b[1]-a[1],b[0]-a[0]),nx=-sin(ang),ny=cos(ang),wd=i===0?.026:.013,hh=i===0?.022:.012;
  const m=mix(a,b,.5),q=[m[0]+nx*wd*.6,m[1]+ny*wd*.6];prism(rect(q[0],q[1],L*.985,wd,ang),hh*.72*EX,hh*EX,ivory,lev,i===0?terra:ivory);
  const N=Math.round(L/.0105);for(let k=0;k<=N;k++)for(const o of [.12,1.05]){const t=mix(a,b,.012+k/N*.976);prism(rect(t[0]+nx*wd*o,t[1]+ny*wd*o,.0024,.0024,ang),0,hh*.72*EX,ivory,lev)}}
 const cx=-.012,cy=.018,Q=(x,y,w,d,h,m,z=0,cap)=>prism(rect(cx+x,cy+y,w,d,0),z*EX,h*EX,m,lev,cap);
 Q(.02,0,.175,.115,.004,ivory);                                                                             // terrace
 for(const [x,y,w,d] of [[-.055,0,.006,.092],[.105,0,.006,.092],[.025,.046,.166,.006],[.025,-.046,.166,.006],[.042,0,.005,.092]])Q(x,y,w,d,.017,ivory,.004,goldM);
 Q(-.018,0,.046,.034,.036,ivory,.004,goldM);Q(.012,0,.013,.054,.046,ivory,.004,goldM);Q(.0192,0,.0018,.017,.034,goldM,.004);Q(.0197,0,.0012,.010,.025,[.62,.06,.07,0],.004);
 for(const s of [-1,1])for(const o of [.011,.022])Q(.0195,s*o,.003,.003,.041,goldM,.004);
 for(let k=-5;k<=5;k++)Q(.012,k*.0046,.0016,.0016,.050,goldM,.046);
 Q(.072,.0,.016,.016,.010,stone(.9),.004);Q(.072,0,.010,.010,.0125,[2.2,1.0,.3,1],.010);                 // altar
 // Antonia, palace, theatre-less upper city
 const An=cityKm(35.2341,31.7806),Pa=cityKm(35.2281,31.7752);box(An[0],An[1],.075,.05,.024,.05,stone(1.05),undefined,roof(1));for(const [u,v,h] of [[-1,-1,.034],[1,-1,.040],[1,1,.034],[-1,1,.034]])box(An[0]+u*.037,An[1]+v*.024,.015,.015,h,.05,stone(1.12),undefined,ivory);
 box(Pa[0],Pa[1],.12,.27,.010,0,stone(1.05),undefined,[.34,.44,.20,.2]);for(const s of [-1,1]){box(Pa[0],Pa[1]+s*.10,.095,.042,.026,0,ivory,undefined,terra);for(let k=-4;k<=4;k++)box(Pa[0]+k*.011,Pa[1]+s*.074,.003,.003,.019,0,ivory)}
 for(const [k,h,w] of [[0,.044,.020],[1,.052,.022],[2,.038,.017]])box(Pa[0]-.02+k*.045,Pa[1]+.150,w,w,h,.1,stone(1.15),undefined,ivory);
 // skull hill, trees
 const G=cityKm(35.2296,31.7785),bg=gz(G);for(let k=0;k<3;k++)prism(Array.from({length:9},(_,i)=>[G[0]+(.030-.008*k)*cos(i*.7)*U(.85,1.1),G[1]+(.026-.007*k)*sin(i*.7)*U(.85,1.1)]),-.01,(.004+.004*k)*EX,[.60,.44,.28,.2],bg);
 for(const [k,h] of [[-1,.012],[0,.016],[1,.012]]){prism(rect(G[0]+k*.0095,G[1],.0011,.0011,0),.010,(.012+h)*EX,[.26,.13,.07,.2],bg);prism(rect(G[0]+k*.0095,G[1],.0068,.0011,0),(.012+h*.70)*EX,(.012+h*.70)*EX+.0012,[.26,.13,.07,.2],bg)}
 const tree=(p,s,m)=>{const b=gz(p),N=6,R=[[.16,.55],[.78,.72],[1,1.12],[.66,1.58],[0,1.80]].map(([r,z])=>[r*s,z*s]),t0=U(0,1),bk=[.24,.15,.09,.2],w=Array.from({length:N},()=>U(.78,1.18)),dk=m.map((v,i)=>i<3?v*.72:v);  // round olive crowns
  for(let i=0;i<N;i++){const a=t0+i/N*2*PI,c=t0+(i+1)/N*2*PI,q=(k,t,j)=>[p[0]+R[k][0]*w[j%N]*cos(t),p[1]+R[k][0]*w[j%N]*sin(t),R[k][1]];quad([p[0]+.13*s*cos(a),p[1]+.13*s*sin(a),-.1*s],[p[0]+.13*s*cos(c),p[1]+.13*s*sin(c),-.1*s],[p[0]+.10*s*cos(c),p[1]+.10*s*sin(c),.7*s],[p[0]+.10*s*cos(a),p[1]+.10*s*sin(a),.7*s],bk,b);tri([p[0]+.35*s,p[1]-.2*s,.03*s],[p[0]+.35*s+.95*s*cos(a),p[1]-.2*s+.95*s*sin(a),.03*s],[p[0]+.35*s+.95*s*cos(c),p[1]-.2*s+.95*s*sin(c),.03*s],[.30,.21,.12,.2],b);for(let k=0;k<4;k++){const mm=k<1?dk:m;if(k<3)quad(q(k,a,i),q(k,c,i+1),q(k+1,c,i+1),q(k+1,a,i),mm,b);else tri(q(k,a,i),q(k,c,i+1),[p[0],p[1],R[4][1]],mm,b)}}};
 for(let k=0;k<1500;k++){const p=[U(.24,1.55),U(-.75,.85)];if(p[0]<.34&&rnd()<.4)continue;tree(p,U(.0036,.0060),[U(.36,.48),U(.44,.53),U(.22,.32),.2])}
 for(let k=0;k<420;k++){const a=U(0,2*PI),r=U(.6,2.2),p=[r*cos(a)-.3,r*sin(a)-.3];if(!inside(p,WALL)&&p[0]<.2)tree(p,U(.004,.007),[U(.32,.44),U(.42,.50),.2,.2])}
 const ar=new Float32Array(V),vao=gl.createVertexArray();gl.bindVertexArray(vao);buffer(ar);
 for(const [i,s,o] of [[0,3,0],[1,4,12],[2,1,28]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,32,o)}
 city={vao,n:V.length/8,houses:n}}
