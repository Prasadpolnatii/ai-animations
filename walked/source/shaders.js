const common=`
precision highp float;
precision highp int;
uniform vec3 Eye, Right, Up, Front, Sun;
uniform float T, Span, NearView, Time, Seed, Light, Wet, Storm, WaterLevel;
uniform vec2 Pos;
uniform mat4 ShadowView;
uniform highp sampler2D Depth;
uniform vec3 Warm;
uniform float Fov;
uniform vec2 Asp,Scr;
vec4 proj(vec3 w){
 vec3 v=w-Eye;float z=dot(v,Front);
 return vec4(dot(v,Right)*Asp.x*Fov,dot(v,Up)*Asp.y*Fov,z*1.000001-.035,z);}
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
float fb(vec2 p){mat2 a=mat2(1.6,-1.2,1.2,1.6);return .55*noise(p)+.27*noise(a*p)+.13*noise(a*a*p)+.05*noise(a*a*a*p);}
float sat(float v){return clamp(v,0.,1.);}
vec3 sky(vec3 d){
 float c=max(0.,dot(d,Sun)),z=max(.005,d.z);
 vec3 a=mix(vec3(.67,.435,.239),vec3(.063,.223,.374),smoothstep(.0,.30,z));
 a=mix(a,vec3(.019,.052,.091),Storm*.81);
 vec2 uv=d.xy/(z+.094)*vec2(1.25,2.62)+Seed+vec2(Time*.015,0);
 float fog=smoothstep(.368,.745,fb(uv)+.13*(fb(uv*4.1)-.5));
 a=mix(a,vec3(.842,.677,.515)*(1.-.72*Storm),fog*.77);
 return a*(.033+.967*Light*Light)+Warm*(.19*pow(c,9.)+.54*pow(c,256.)+4.9*pow(c,4700.));}
vec3 film(vec3 c,vec2 p){
 c=max(c,vec3(.0));c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
 c=pow(c,vec3(.56));c=mix(c,vec3(dot(c,vec3(.3,.58,.12))),.065);
 return c*(1.-.13*dot(p,p))+(hash(p*1000.)-.5)*.018;}
float shadow(vec3 v){
 vec3 q=(ShadowView*vec4(v,1)).xyz*.5+.5;
 if(any(greaterThan(abs(q.xy-.5),vec2(.5))))return 1.;
 float a=0.;
 for(int i=0;i<4;i++){vec2 o=vec2(i/2,i%2)-.5;a+=step(q.z-.0013,texture(Depth,q.xy+o/1024.).r);}
 return a*.25;}
`
const heightLib=`
uniform highp sampler2D grid0,grid1,grid2,grid3,grid4;
uniform vec4 coords[5];
vec2 lookup(vec2 p,int j,sampler2D sm,vec2 prev){
 vec2 uv=(p-coords[j].xy)/coords[j].zw+.5;
 float edge=max(abs(uv.x-.5),abs(uv.y-.5));
 if(edge>=.5)return prev;
 return mix(prev,texture(sm,uv).xy,1.-smoothstep(.40,.49,edge));}
vec2 alt(vec2 p){
 vec2 a=lookup(p,0,grid0,vec2(0));
 a=lookup(p,1,grid1,a);
 if(p.y>10.)a=lookup(p,2,grid2,a);
 else{a=lookup(p,3,grid3,a);a=lookup(p,4,grid4,a);}
 return a;}
float ht(vec2 p){
 vec2 s=alt(p);
 float r=length(p-Pos);
 float amount=1.-NearView*(1.-smoothstep(3.6,8.8,r));
 float z=mix(WaterLevel,s.x*.001*min(2.8,1.35+Span*.011),amount);
 if(NearView>.01){
  float terrain=fb(p*.52)+.36*fb(p*1.97);
  float ridge=smoothstep(3.62,10.,r)*smoothstep(-.5,4.,p.y-Pos.y);
  z+=NearView*ridge*max(0.,terrain-.31)*mix(2.25,.48,Wet);
  if(abs(Seed-62.5)<.1||abs(Seed-115.)<.1){
   vec2 v=p-Pos;float u=abs(Seed-62.5)<.1?1.:.42;
   z+=NearView*u*(.74+1.7*terrain+.48*fb(v*6.))*max(0.,1.-length((v-vec2(.2,2.05))*vec2(.28,.41)));
  }}
 return z;}
`
const landV=common+heightLib+`
layout(location=0) in vec2 loc;
out vec3 world;
out vec2 g;
out float edgeHeight;
uniform vec2 Center;
uniform float Size;
uniform float Az;
uniform float Detail;
void main(){
 vec2 q=vec2(loc.x,loc.y);
 float k=max(abs(q.x),abs(q.y));
 q*=1.+1.25*k*k;
 vec2 p=Center+mat2(cos(Az),sin(Az),-sin(Az),cos(Az))*q*Size;
 vec2 h=alt(p);
 float z=ht(p);
 float r=length(p-Pos);
 float coastal=NearView*(1.-smoothstep(2.55,7.35,r));
 if(NearView>.01){
 float ripple=(.03*sin(p.x*5.+p.y*11.+Time*1.4)+.018*cos(p.x*17.-p.y*9.-Time*1.845)+.012*sin(p.y*41.+Time*2.3))*Wet;
 z+=coastal*mix((fb(p*1.13)-.49)*.038,ripple*(.32+Storm*1.52),Wet);}
 world=vec3(p-Pos,z);g=h;edgeHeight=coastal;
 gl_Position=proj(world);}
`
const landF=common+heightLib+`
in vec3 world;in vec2 g;in float edgeHeight;
out vec4 frag;
uniform vec2 Resolution;
uniform float Scale;
uniform float Hill;
float wave(vec2 p){
 float tm=Time*.58;
 p=mat2(.85,.53,-.53,.85)*p;
 p.y+=noise(p*.67+tm*.07)*.64;
 float r=0.;float a=.5;
 for(int i=0;i<5;i++){
  vec2 v=p*vec2(.58,1.5);
  float n=noise(v+tm*.28);
  r+=a*abs(sin(v.y+tm+n*3.)*.7+.3*cos(v.x-tm+n));
  p=mat2(1.82,.793,-.793,1.82)*p;tm*=1.27;a*=.48;
 }
 return r;}
void main(){
 vec2 p=world.xy+Pos;
 vec3 v=normalize(Eye-world);
 vec2 uv=gl_FragCoord.xy/Resolution*2.-1.;
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 if(n.z<0.)n=-n;
 float height=g.x,s=0.038+Span*.00046;
 vec2 slope=vec2(alt(p+vec2(s,0)).x-alt(p-vec2(s,0)).x,alt(p+vec2(0,s)).x-alt(p-vec2(0,s)).x)/max(55.,1180.*s);
 vec3 fine=normalize(vec3(-slope,1.));
 n=normalize(mix(n,fine,.58*(1.-edgeHeight)));
 float rough=fb(p*.83),detail=fb(p*8.41),grit=hash(floor(p*198.));
 float wet=mix(1.-smoothstep(40.,122.,-p.y),.37,smoothstep(4.,29.,p.x));
 float green=sat(.23+.27*wet+.26*smoothstep(-65.,58.,p.y)-.57*smoothstep(-11.,18.,p.x)-.32*smoothstep(26.,82.,p.x)+.74*(rough-.5)+.425*(detail-.5));
 green*=smoothstep(-215.,-12.,p.y);
 float wh=abs(n.x)+abs(n.y);
 vec3 stone=mix(vec3(.43,.291,.169),vec3(.72,.529,.31),rough);
 vec3 veg=mix(vec3(.242,.238,.109),vec3(.068,.127,.059),detail);
 vec3 col=mix(stone,veg,smoothstep(.12,.67,green));
 col=mix(col,vec3(.385,.29,.19),sat(wh*.46));
 col*=.74+.47*detail+.24*(grit-.5);
 if(NearView>.01){
  float m=fb(p*31.2),f=fb(p*135.);
  float dust=smoothstep(.2,.88,m*.6+f*.4);
  vec3 field=mix(vec3(.129,.116,.049),vec3(.544,.353,.186),smoothstep(.29,.79,rough*.45+.33*detail+.22*m));
  col=mix(col,field*(.52+.86*dust+.31*(grit-.5)),edgeHeight*.94);
  n=normalize(n+vec3(m-.5,f-.5,0.)*.68*edgeHeight);}
 vec3 sun=normalize(mix(vec3(-.76,.37,.42),Sun,NearView));
 float sunlit=max(.0,dot(n,sun));
 float shad=edgeHeight>.5?shadow(world):1.;
 float amb=clamp(.94-.19*wh,.43,1.);
 col*=amb*(vec3(.29,.35,.45)+vec3(1.32,1.11,.85)*sunlit*shad);
 col*=mix(.75,.49,NearView)*mix(1.,Light,NearView);
 float sea=mix(alt(p).y,Wet,edgeHeight);
 sea*=1.-NearView*step(WaterLevel+.108,world.z);
 if(edgeHeight>.05&&Wet>.5){
  float bank=0.;
  if(Seed==12.5||Seed==87.5)bank=abs(world.x+.174*sin(world.y*1.3))-(Seed==12.5?1.57:.99);
  else if(Seed==7.5||Seed==17.5||Seed==50.||Seed==52.5)bank=world.y-(Seed==17.5?.92:.42);
  else if(Seed==112.5)bank=-world.y-.31;
  else if(Seed==57.5)bank=-world.x-1.32;
  else bank=-10.;
  sea*=1.-edgeHeight*smoothstep(-.13,.1,bank+.34*(detail-.5));}
 if(sea>.015){
  float closeup=NearView*Wet;
  vec2 u=p*mix(2.,4.7,closeup);
  vec2 d=vec2(.016,0);
  float w=wave(u);
  vec2 dd=vec2(wave(u+d.xy)-w,wave(u+d.yx)-w);
  vec3 wn=normalize(vec3(-dd*(2.2+3.3*Storm),1.));
  vec3 refl=reflect(-v,wn);
  float fres=.03+.89*pow(1.-sat(dot(wn,v)),4.);
  float glint=pow(sat(dot(refl,Sun)),130.)*4.+pow(sat(dot(refl,Sun)),17.)*.31;
  vec3 base=mix(vec3(.007,.096,.135),vec3(.008,.316,.32),clamp(.74-abs(height)*.002,.06,.93));
  base*=.63+w*.478;
  vec3 wc=mix(vec3(.004,.057,.094)+vec3(.007,.076,.075)*rough,base*.63,closeup);
  wc+=vec3(.055,.294,.273)*pow(1.-sat(sea),2.)*.9;
  wc=mix(wc,sky(refl)*.78,fres*closeup);
  wc+=Warm*glint*(.08+.87*closeup);
  wc+=vec3(.597,.727,.774)*smoothstep(.795,.938,w)*(.5+Storm*.6)*closeup;
  wc*=mix(1.,.52+.48*shad,edgeHeight);
  if(Seed==32.5&&closeup>.001){
   float keel=world.y*world.y+pow(max(abs(world.x)-1.34,0.),2.);
   wc*=1.-.71*exp(-2.3*keel)*closeup;
   wc+=vec3(.49,.51,.48)*smoothstep(.48,.73,w)*exp(-28.*abs(keel-.38))*closeup;}
  col=mix(col,wc,smoothstep(.08,.79,sea));}
 float distanceTo=length(Eye-world);
 float haze=smoothstep(Span*.92,Span*2.4,distanceTo)*.78;
 haze=mix(haze,1.-exp(-.057*max(0.,distanceTo-5.1)),NearView);
 col=mix(col,mix(vec3(.125,.198,.278),sky(-v)*.67,NearView),haze);
 frag=vec4(film(col,uv),1.);
}
`
const screenV=`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(uv,.999999,1.);}`
const skyF=common+`in vec2 uv;out vec4 frag;void main(){vec3 d=normalize(Front+(Right*uv.x*Scr.x+Up*uv.y*Scr.y)/Fov);vec3 color=sky(d);color+=vec3(.85,.8,.72)*step(.9994,hash(floor(uv*500.)))*(1.-Light);frag=vec4(film(color,uv),1.);}`
const objV=common+`
layout(location=0) in vec3 loc;
layout(location=1) in vec4 material;
out vec3 local;
out vec4 materialV;
uniform float Swing;
uniform float Height;
uniform float Stretch;
void main(){
 vec3 a=loc;
 a.z-=.45;
 if(Swing>0.){float t=Time*1.21;float k=.036*sin(t);a.z+=.044*sin(t*.91)+a.x*k;a.x-=a.z*k;if(a.z>.64&&abs(a.x)<1.2)a.y+=.041*sin(t*1.72+a.x*2.74)*sin(a.z*2.18);}
 local=a+vec3(0,0,Height);
 materialV=material;
 gl_Position=proj(local);}
`
const shadowV=objV.replace('gl_Position=proj(local);','gl_Position=ShadowView*vec4(local,1);')
const objF=common+`
in vec4 materialV;
in vec3 local;
out vec4 frag;
uniform vec2 Resolution;
uniform float Glow;
uniform float Fire;
void main(){
 vec3 p=local;
 vec3 v=normalize(Eye-p);
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 if(dot(n,v)<0.)n=-n;
 vec3 co=materialV.rgb;
 float m=materialV.w;
 vec2 st=abs(n.z)>.68?p.xy:vec2(abs(n.x)>.65?p.y:p.x,p.z);
 float stain=fb(st*4.4),grain=fb(st*58.7);
 float sh=shadow(p);
 vec3 lamp=vec3(0.,-.82,WaterLevel+1.18);
 vec3 del=lamp-p;
 float intensity=Glow*(.19+max(0.,dot(normalize(del),n)))/(.16+dot(del,del));
 float grit=.58+.44*stain+.32*grain;
 bool sail=(Seed==32.5||Seed==50.||Seed==112.5)&&p.z>WaterLevel+.66&&abs(n.y)>.69&&co.b>.33&&m==0.;
 if(sail){
  grit*=.73+.26*noise(vec2(p.x*167.,p.z*12.))+.18*noise(vec2(p.x*12.,p.z*185.));
  grit*=.64+.36*smoothstep(.0,.065,abs(fract(p.x*3.12)-.5));
 }else if(co.g>co.r*1.01&&m==0.){
  float a=fb(p.xy*29.+p.z*14.);
  if(a+.18*grain<.492)discard;
  co*=.37+1.24*a+.76*hash(floor(st*103.));
 }else if(co.r>.52&&m==0.&&abs(n.z)<.54&&co.b>.2){
  vec2 wall=st*vec2(2.17,5.37);wall.x+=floor(wall.y)*.5;
  vec2 e=abs(fract(wall)-.5);
  float joint=1.-smoothstep(.469,.499,max(e.x,e.y)+.011*grain);
  grit*=.616+.269*joint+.21*hash(floor(wall));
 }else if(co.r<.57&&m==0.){
  grit*=.83+.27*noise(st*vec2(12.,179.));}
 vec3 surf=co*co*grit;
 if(co.g>co.r*1.01&&m==0.)surf+=vec3(.084,.105,.024)*max(.0,grain-.21);
 float lam=max(.0,dot(n,Sun));
 vec3 refl=reflect(-v,n);
 vec3 amb=vec3(.24,.325,.43)*(.73+n.z*.23)*(.51+Light*.49);
 float ao=.51+.49*smoothstep(.0,.79,p.z-WaterLevel);
 vec3 rgb=surf*ao*(amb+sh*lam*vec3(1.44,1.162,.813)*Light+vec3(1.,.467,.118)*intensity);
 rgb+=vec3(.13,.075,.037)*grit*sat(n.y+.07)*.61;
 if(sail)rgb+=surf*vec3(.37,.255,.149)*abs(dot(Sun,n));
 if(m>.1)rgb+=co*(.07+.48*pow(sat(refl.z),4.)+.76*pow(sat(dot(refl,Sun)),32.));
 if(m>.45&&m<.61&&co.g>co.r*1.8&&n.z>.6){
  vec3 wn=normalize(n+vec3(fb(st*7.+Time*.26)-.5,fb(st*16.-Time*.48)-.5,.0)*.64);
  rgb=mix(vec3(.009,.071,.073)*(.55+.45*sh),sky(reflect(-v,wn)),.094+.235*pow(1.-sat(dot(wn,v)),3.));}
 if(m>1.6)rgb=co*vec3(1.8,1.,.65)*(.97+.13*sin(8.*Time+p.x*6.));
 if(Fire>.5&&m>1.6)rgb*=.52+1.6*noise(st*5.-Time*2.);
 float haze=clamp((length(Eye-p)-6.7)*.047,.0,.24);
 rgb=mix(rgb,vec3(.348,.283,.19)*Light,haze);
 frag=vec4(film(rgb,gl_FragCoord.xy/Resolution*2.-1.),1.);}
`

// The opening and closing globe: a lit 3D sphere with the political map painted on in code (see paintGlobe in viewer.js),
// three texture levels for the zoom into the region, clouds, an atmosphere and stars.
const globeV=common+`
layout(location=0) in vec2 loc;
out vec3 world;
void main(){float lon=loc.x*3.14159265,lat=loc.y*1.5707963;world=vec3(cos(lat)*cos(lon),cos(lat)*sin(lon),sin(lat));gl_Position=proj(world);}
`
const globeF=common+`
in vec3 world;out vec4 frag;
uniform highp sampler2D gC0,gM0,gC1,gM1,gC2,gM2;
uniform vec4 gB1,gB2;
uniform vec3 SunG;
uniform float Fade,Hl,Cloud;
uniform vec2 Resolution;
float inside(vec2 uv){vec2 e=min(uv,1.-uv);return smoothstep(0.,.04,min(e.x,e.y));}
void main(){
 vec3 n=normalize(world),v=normalize(Eye-world);
 float lat=degrees(asin(n.z)),lon=degrees(atan(n.y,n.x));
 vec2 uv=vec2((lon+180.)/360.,(90.-lat)/180.);
 vec3 c=texture(gC0,uv).rgb;vec3 m=texture(gM0,uv).rgb;
 vec2 u1=vec2((lon-gB1.x)/(gB1.z-gB1.x),(gB1.w-lat)/(gB1.w-gB1.y));float e1=inside(u1);
 c=mix(c,texture(gC1,u1).rgb,e1);m=mix(m,texture(gM1,u1).rgb,e1);
 vec2 u2=vec2((lon-gB2.x)/(gB2.z-gB2.x),(gB2.w-lat)/(gB2.w-gB2.y));float e2=inside(u2);
 c=mix(c,texture(gC2,u2).rgb,e2);m=mix(m,texture(gM2,u2).rgb,e2);
 c=pow(c,vec3(2.1));
 float land=m.b,hl=m.r*Hl;
 vec3 muted=mix(vec3(dot(c,vec3(.3,.59,.11))),vec3(.52,.42,.27),.55);
 vec3 col=mix(muted,c*1.25,hl);
 col*=.84+.3*fb(vec2(lon,lat)*2.1)+.12*fb(vec2(lon,lat)*17.);
 float deep=fb(vec2(lon,lat)*.35);
 vec3 sea=mix(vec3(.004,.04,.11),vec3(.01,.12,.23),deep);
 col=mix(sea,col,land);
 float dif=max(0.,dot(n,SunG));
 col*=.3+1.05*dif;
 vec3 h=normalize(SunG+v);
 col+=(1.-land)*(pow(max(0.,dot(n,h)),70.)*.9+pow(max(0.,dot(n,h)),8.)*.05)*vec3(1.,.86,.62);
 float pulse=.8+.2*sin(Time*5.);
 col=mix(col,vec3(1.,.93,.74)*1.6,m.g*Hl*pulse);
 float cl=smoothstep(.66,.9,fb(vec2(lon/11.+Time*.012,lat/7.))+.22*fb(vec2(lon,lat)*.9))*Cloud;
 col=mix(col,vec3(.95,.97,1.)*(.25+.9*dif),cl*.6);
 float rim=pow(1.-max(0.,dot(n,v)),3.);
 col+=vec3(.18,.45,1.)*rim*(.35+.8*dif);
 frag=vec4(film(col,gl_FragCoord.xy/Resolution*2.-1.),Fade);}
`
const spaceF=common+`
in vec2 uv;out vec4 frag;uniform float Fade;
void main(){
 vec3 d=normalize(Front+(Right*uv.x*Scr.x+Up*uv.y*Scr.y)/Fov);
 vec3 col=vec3(.002,.006,.018);
 vec2 s=vec2(atan(d.y,d.x),asin(d.z))*300.;vec2 f=floor(s);
 col+=step(.997,hash(f))*vec3(.8,.85,1.)*(.3+hash(f+7.))*(1.-smoothstep(.1,.5,length(fract(s)-.5)));
 float t=-dot(Eye,d),b=length(Eye+max(t,0.)*d);
 col+=vec3(.12,.36,1.)*(t>0.?exp(-max(0.,b-1.)*16.)*.9:0.);
 frag=vec4(film(col,uv),Fade);}
`
