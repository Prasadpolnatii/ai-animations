const common=`
precision highp float;
precision highp int;
uniform vec3 Eye, Right, Up, Front, Sun;
uniform float T, Span, NearView, Time, Seed, Light, Wet, Storm, WaterLevel;
uniform vec2 Pos;
uniform mat4 ShadowView;
uniform highp sampler2D Depth;
uniform vec3 Warm,SkyLo,SkyHi,SunC,Amb,FogC,Ground,Grass;
uniform float FogD,Stars,Cloud,Expo,GrassAmt;
uniform float Fov;
uniform vec2 Asp,Scr;uniform float Shift;
vec4 proj(vec3 w){
 vec3 v=w-Eye;float z=dot(v,Front);
 return vec4(dot(v,Right)*Asp.x*Fov,dot(v,Up)*Asp.y*Fov+Shift*z,z*1.000001-.035,z);}
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
float fb(vec2 p){mat2 a=mat2(1.6,-1.2,1.2,1.6);return .55*noise(p)+.27*noise(a*p)+.13*noise(a*a*p)+.05*noise(a*a*a*p);}
float sat(float v){return clamp(v,0.,1.);}
vec3 sky(vec3 d){
 float c=max(0.,dot(d,Sun)),z=max(.003,d.z);
 vec3 a=mix(SkyLo,SkyHi,1.-exp(-3.6*z));
 vec2 uv=d.xy/(z+.13)*vec2(.9,1.9)+Seed+vec2(Time*.018,0.);
 float n=fb(uv)+.42*(fb(uv*3.3+7.)-.5);
 float cl=smoothstep(.44,.86,n)*Cloud*smoothstep(.0,.10,z);
 float edge=smoothstep(.44,.6,n)-smoothstep(.6,.9,n);
 a=mix(a,mix(SkyLo*1.15+SunC*.12,SkyHi*.6+Amb*.35,smoothstep(.5,.95,n)),cl*.85);
 a+=SunC*edge*Cloud*.32*pow(c,5.)*smoothstep(.0,.1,z);
 if(Stars>0.){vec2 q=vec2(atan(d.x,d.y)*95.,d.z*120.);vec2 id=floor(q);float h=hash(id);vec2 o=fract(q)-.5-.3*(vec2(hash(id+7.),hash(id+13.))-.5);
  a+=Stars*vec3(.86,.92,1.)*step(.955,h)*exp(-dot(o,o)*90.)*(.55+.45*sin(Time*3.+h*900.))*1.7*(1.-cl)*smoothstep(.02,.2,z);}
 return a+SunC*(.10*pow(c,8.)+.30*pow(c,90.)+3.2*pow(c,3800.));}
vec3 film(vec3 c,vec2 p){
 c=max(c*Expo,vec3(.0));c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
 c=pow(c,vec3(.60));c=mix(vec3(dot(c,vec3(.3,.58,.12))),c,1.10);
 return c*(1.-.10*dot(p,p))+(hash(p*1000.)-.5)*.012;}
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
  float ridge=max(smoothstep(4.6,11.,r)*smoothstep(-.5,4.,p.y-Pos.y),.62*smoothstep(8.,15.,r));
  z+=NearView*ridge*max(0.,terrain-.31)*mix(2.25,.48,Wet);
  if(false){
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
  vec3 field=mix(Ground*.42,Ground*1.15,smoothstep(.29,.79,rough*.45+.33*detail+.22*m));
  field=mix(field,Grass*(.55+.9*m),GrassAmt*smoothstep(.34,.62,rough*.6+.4*detail));
  col=mix(col,field*(.52+.86*dust+.31*(grit-.5)),edgeHeight*.94);
  n=normalize(n+vec3(m-.5,f-.5,0.)*.68*edgeHeight);}
 vec3 sun=normalize(mix(vec3(-.76,.37,.42),Sun,NearView));
 float sunlit=max(.0,dot(n,sun));
 float shad=edgeHeight>.5?shadow(world):1.;
 float amb=clamp(.94-.19*wh,.43,1.);
 col*=amb*(Amb+SunC*sunlit*shad);
 col*=mix(.75,.62,NearView);
 float sea=mix(alt(p).y,Wet,edgeHeight);
 sea*=1.-NearView*step(WaterLevel+.108,world.z);
 if(edgeHeight>.05&&Wet>.5){
  float bank=0.;
  if(Seed==12.5||Seed==87.5)bank=abs(world.x+.174*sin(world.y*1.3))-(Seed==12.5?1.57:.99);
  else if(Seed==7.5||Seed==17.5||Seed==50.||Seed==52.5)bank=world.y-(Seed==17.5?.92:.42);
  else if(Seed==112.5)bank=world.y-.35;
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
  vec3 base=mix(vec3(.006,.085,.135),vec3(.01,.30,.33),clamp(.74-abs(height)*.002,.06,.93))*(Amb*1.5+SunC*.25);
  base*=.63+w*.478;
  vec3 wc=mix(vec3(.004,.057,.094)+vec3(.007,.076,.075)*rough,base*.63,closeup);
  wc+=vec3(.055,.294,.273)*pow(1.-sat(sea),2.)*.9;
  wc=mix(wc,sky(vec3(refl.xy,abs(refl.z)))*.86,fres*closeup);
  wc+=SunC*glint*(.06+.62*closeup);
  wc+=vec3(.597,.727,.774)*smoothstep(.795,.938,w)*(.5+Storm*.6)*closeup;
  wc*=mix(1.,.52+.48*shad,edgeHeight);
  if(Seed==32.5&&closeup>.001){
   float keel=world.y*world.y+pow(max(abs(world.x)-1.34,0.),2.);
   wc*=1.-.71*exp(-2.3*keel)*closeup;
   wc+=vec3(.49,.51,.48)*smoothstep(.48,.73,w)*exp(-28.*abs(keel-.38))*closeup;}
  col=mix(col,wc,smoothstep(.08,.79,sea));}
 float distanceTo=length(Eye-world);
 float haze=smoothstep(Span*.92,Span*2.4,distanceTo)*.78;
 haze=mix(haze,1.-exp(-FogD*max(0.,distanceTo-6.5)),NearView);
 col=mix(col,mix(vec3(.125,.198,.278),mix(FogC,sky(normalize(vec3(-v.xy,.02))),.55),NearView),haze);
 frag=vec4(film(col,uv),1.);
}
`
const screenV=`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(uv,.999999,1.);}`
const skyF=common+`in vec2 uv;out vec4 frag;void main(){vec3 d=normalize(Front+(Right*uv.x*Scr.x+Up*(uv.y-Shift)*Scr.y)/Fov);vec3 color=sky(d);frag=vec4(film(color,uv),1.);}`
const objV=common+`
layout(location=0) in vec3 loc;
layout(location=1) in vec4 material;
out vec3 local;
out vec4 materialV;
uniform float Swing;
uniform float Height;
uniform vec3 Off;uniform vec4 Spin;
void main(){
 vec3 a=loc;
 if(Spin.w>0.){vec2 q=a.xz-Spin.xy;float c=cos(Spin.z),s=sin(Spin.z);if(Spin.w<1.5)a.xz=Spin.xy+vec2(q.x*c+q.y*s,q.y*c-q.x*s);else{vec2 k=a.xy-Spin.xy;a.xy=Spin.xy+vec2(k.x*c-k.y*s,k.y*c+k.x*s);}}
 a+=Off;a.z-=.45;
 if(abs(material.w-2.2)<.05)a.xy+=.030*vec2(sin(Time*9.+a.z*11.+a.y*31.),cos(Time*7.7+a.z*13.+a.x*37.))*smoothstep(.1,.5,a.z);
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
 bool sail=(Seed==32.5||Seed==50.||Seed==112.5||Seed==57.5)&&p.z>WaterLevel+.66&&abs(n.y)>.69&&co.b>.33&&m==0.;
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
 bool cloth=m>.28&&m<.34;
 if(cloth){grit=.86+.10*stain+.05*sin(p.z*150.+3.*grain)+.04*grain;}
 vec3 surf=co*co*grit;
 if(co.g>co.r*1.01&&m==0.)surf+=vec3(.084,.105,.024)*max(.0,grain-.21);
 float lam=max(.0,dot(n,Sun));
 vec3 refl=reflect(-v,n);
 vec3 amb=Amb*(.80+n.z*.30);
 float ao=.51+.49*smoothstep(.0,.79,p.z-WaterLevel);
 bool leaf=co.g>co.r*1.01&&m==0.;vec3 key=leaf?mix(SunC,vec3(dot(SunC,vec3(.3,.5,.2))),.55)*.52:SunC;   // leaves keep their green in low sun
 vec3 rgb=surf*ao*(amb+sh*lam*key+vec3(1.,.467,.118)*intensity*(leaf?.5:1.));
 rgb+=SunC*.06*grit*pow(1.-sat(dot(n,v)),2.5)*(.3+max(0.,dot(n,Sun)));
 if(sail)rgb+=surf*vec3(.37,.255,.149)*abs(dot(Sun,n));
 if(cloth)rgb+=surf*(SunC*.30*pow(1.-sat(dot(n,v)),3.)+Amb*.25);
 else if(m>.1)rgb+=co*(.07+.48*pow(sat(refl.z),4.)+.76*pow(sat(dot(refl,Sun)),32.));
 if(m>.45&&m<.61&&co.g>co.r*1.8&&n.z>.6){
  vec3 wn=normalize(n+vec3(fb(st*7.+Time*.26)-.5,fb(st*16.-Time*.48)-.5,.0)*.64);
  rgb=mix(vec3(.009,.071,.073)*(.55+.45*sh),sky(reflect(-v,wn)),.094+.235*pow(1.-sat(dot(wn,v)),3.));}
 if(m>2.1&&m<2.3){float f=sat(dot(n,v)*1.22-.42*noise(vec2(p.x*11.+p.y*9.,p.z*7.-Time*4.)));rgb=mix(vec3(.62,.045,.006),vec3(1.25,.36,.03),smoothstep(.05,.55,f));rgb=mix(rgb,vec3(2.3,1.55,.50),smoothstep(.52,.95,f));}else if(m>1.6&&m<2.4)rgb=co*vec3(1.5,.92,.60)*(.97+.13*sin(8.*Time+p.x*6.));
 if(m>2.4)rgb=co*(.40+.62*sat(dot(n,v))+.22*max(0.,dot(n,Sun)))*(1.+.05*sin(Time*2.));
 if(Fire>.5&&m>1.6&&m<2.1)rgb*=.52+1.6*noise(st*5.-Time*2.);
 float haze=clamp((length(Eye-p)-6.7)*.047,.0,.24);
 haze=1.-exp(-FogD*max(0.,length(Eye-p)-6.5));rgb=mix(rgb,mix(FogC,sky(normalize(vec3(p.xy-Eye.xy,.02))),.55),haze);
 frag=vec4(film(rgb,gl_FragCoord.xy/Resolution*2.-1.),1.);}
`

// Separate fragment program keeps Original mode on its historical shader.
// The vector overlays and height grid use the same local kilometre coordinates.
const marbleF=landF.replace('uniform float Hill;', `uniform highp sampler2D Marble,Shore,LandT,JeruT,LakeT,Regions;
uniform vec3 RegCol[10],MapSun,MapTint,MapSea;uniform vec2 CityO;uniform float CityMix;uniform float Active,Reveal,LineK,RegionAmt,MapSat,MapFog;uniform vec3 MapFogC;
vec4 box(sampler2D s,vec2 p,vec4 b,vec4 prev,float soft){vec2 u=(p-b.xy)/(b.zw-b.xy);vec2 m=min(u,1.-u);float w=smoothstep(0.,soft,min(m.x,m.y));
 if(w<=0.)return prev;return mix(prev,vec4(textureGrad(s,vec2(u.x,1.-u.y),dFdx(p)*vec2(1.,-1.)/(b.zw-b.xy),dFdy(p)*vec2(1.,-1.)/(b.zw-b.xy)).rgb,1.),w);}`)
.replace('frag=vec4(film(col,uv),1.);',`
 if(NearView>.999){frag=vec4(film(col,uv),1.);return;}
 vec2 ll=vec2(35.35,32.25)+p/vec2(94.18,111.17);
 vec4 ph=vec4(texture(Marble,(ll-vec2(22.5,45.0))/vec2(31.5,-27.0)).rgb*vec3(1.02,.94,.86),0.);
 ph=box(LandT,p,vec4(-113.016,-122.287,94.18,166.755),ph,.06);
 ph=box(LakeT,p,vec4(4.709,45.58,32.963,77.819),ph,.10);
 ph=box(JeruT,p,vec4(-24.487,-64.479,5.651,-40.021),ph,.12);
 vec3 photo=pow(ph.rgb,vec3(1.75));float lum=dot(photo,vec3(.3,.59,.11));photo=mix(vec3(lum),photo,MapSat);photo=photo/(1.+1.1*lum)*.62;lum=dot(photo,vec3(.3,.59,.11));
 float px=length(fwidth(p));
 float s2=max(.05,px*1.2);
 vec2 sl=vec2(alt(p+vec2(s2,0)).x-alt(p-vec2(s2,0)).x,alt(p+vec2(0,s2)).x-alt(p-vec2(0,s2)).x)/(2000.*s2)*(1.6+Span*.022);
 vec3 rn=normalize(vec3(-sl,1.));
 float lit=max(0.,dot(rn,normalize(MapSun)));float flat0=normalize(MapSun).z;
 vec3 rock=photo*(MapTint*(.30+.95*lit/flat0*.78)+vec3(.05,.07,.12)*(1.-lit));
 rock*=.88+.24*fb(p*min(40.,3./px))*smoothstep(.12,.02,px)+.0;
 if(CityMix>0.){float cd=length(p-CityO);float e1=fb(p*9.),e2=fb(p*61.),e3=hash(floor(p*900.));vec3 earth=mix(vec3(.17,.108,.055),vec3(.42,.30,.175),e1*.6+e2*.5);earth=mix(earth,vec3(.075,.095,.032),smoothstep(.45,.62,fb(p*4.3+3.))*.65*smoothstep(-.2,.5,p.x-CityO.x));
  vec3 er=earth*(.86+.2*e3)*(MapTint*(.30+.95*lit/flat0*.78)+vec3(.04,.06,.11)*(1.-lit));float ct=abs(fract(g.x/10.)-.5);er+=vec3(.9,.62,.30)*.10*smoothstep(.46,.5,ct);rock=mix(rock,er,smoothstep(4.2,2.0,cd)*CityMix);}
 // water
 vec2 su=(p-vec2(-113.016,-122.287))/vec2(207.196,289.042);float seaM=sea;
 if(all(greaterThan(su,vec2(.002)))&&all(lessThan(su,vec2(.998)))){float sd=(texture(Regions,vec2(su.x,1.-su.y)).a*255.-150.)/200.;seaM=clamp(.5+sd/max(.05,px*2.),0.,1.);}
 if(p.x<-113.)seaM=max(seaM,smoothstep(.02,.10,ph.b-ph.r));
 vec2 wp=p*min(9.,.55/px);
 float w1=fb(wp+Time*.10)+.5*fb(wp*2.7-Time*.13);
 float glnt=pow(sat(1.-abs(w1-.78)*3.),6.);
 vec3 water=MapSea*(.55+.65*w1)+MapSea.zyx*.0;
 vec3 vv=normalize(Eye-world);float gz=pow(1.-sat(vv.z),3.);
 water=mix(water,SkyLo*.55,gz*.55)+SunC*glnt*(.03+.16*gz);
 water+=vec3(.02,.16,.16)*pow(sat(1.-seaM),1.4)*.8;
 vec3 map=mix(rock,water,smoothstep(.25,.7,seaM));
 // frontiers
 vec2 ru=(p-vec2(-113.016,-122.287))/vec2(207.196,289.042);
 if(all(greaterThan(ru,vec2(.002)))&&all(lessThan(ru,vec2(.998)))&&RegionAmt>0.){
  vec2 rt=vec2(ru.x,1.-ru.y);ivec2 ts=textureSize(Regions,0);
  int id=int(texelFetch(Regions,ivec2(rt*vec2(ts)),0).r*255./20.+.5);
  vec3 g3=texture(Regions,rt).rgb;float dist=g3.g*6.,rv=g3.b*6.;
  float show=RegionAmt*smoothstep(Reveal,Reveal*.86-.5,length(p-Pos));
  float unit=max(px,.026);
  vec3 rc=RegCol[id];float on=abs(float(id)-Active)<.5?1.:0.;float land=1.-smoothstep(.3,.6,seaM);
  float core=1.-smoothstep(1.4,2.8,dist/unit);
  float glow=exp(-dist/(unit*13.))*.75+exp(-dist/(Span*.045+.2))*.55;
  if(id>0){
   map=mix(map,map*.50+rc*lum*1.05+rc*.012,(.10+.24*on)*show*land);
   map+=rc*glow*(.07+.36*on)*show*land;
   map=mix(map,mix(rc*.95,vec3(1.1,1.04,.92),.12+.50*on),core*(.55+.45*on)*show*land);
   // light running along the active frontier
   float run=pow(.5+.5*sin(atan(p.y-Pos.y,p.x-Pos.x)*3.-Time*2.4),22.);
   map+=rc*run*exp(-dist/(unit*7.))*on*show*1.1*land;}
  float riv=1.-smoothstep(1.3,2.7,rv/unit);
  map=mix(map,vec3(.10,.55,.72),riv*.85*land)+vec3(.01,.10,.14)*exp(-rv/(unit*6.))*land*(.6+.3*sin(rv*0.+p.y*4./max(.3,Span*.05)+Time*4.));
 }
 float hz=1.-exp(-max(0.,length(Eye-world)-Span*1.75)*MapFog/Span);
 map=mix(map,mix(MapFogC,sky(normalize(vec3(-vv.xy,.03))),.5),hz);
 frag=vec4(mix(film(map,uv),film(col,uv),smoothstep(.25,.95,NearView)),1.);
`);
// Frontier curtains: a strip that stands on the relief, additive.
const wallV=common+heightLib+`
layout(location=0) in vec4 loc;uniform float WallH,Reveal;out float up;out float ln;out float dd;
void main(){float z=ht(loc.xy);up=loc.z;ln=loc.w;dd=length(loc.xy-Pos);vec3 w=vec3(loc.xy-Pos,z+up*WallH);gl_Position=proj(w);gl_Position.z-=.0006*gl_Position.w;}`;
const wallF=common+`in float up,ln,dd;out vec4 frag;uniform vec3 WallC;uniform float Reveal,WallA;
void main(){float show=smoothstep(Reveal,Reveal*.86-.5,dd);float a=pow(1.-up,1.7);float s=.55+.45*pow(.5+.5*sin(ln*2.2/max(.25,Span*.05)-Time*2.6),4.);
 float rays=.72+.28*noise(vec2(ln*9./max(.25,Span*.05),Time*.8));frag=vec4(WallC*a*s*rays*show*WallA,1.);}`;
// First-century Jerusalem massing: boxes on the elevation grid. base.x = ground height in metres.
const cityV=common+`layout(location=0) in vec3 loc;layout(location=1) in vec4 material;layout(location=2) in float base;uniform float Mag,Grow;uniform vec2 CityO;out vec3 local;out vec4 materialV;
void main(){float g=smoothstep(0.,1.,Grow*1.6-.6*length(loc.xy)/1.1);local=vec3(loc.xy+CityO-Pos,base*.001*Mag+loc.z*g);materialV=material;gl_Position=proj(local);}`;
const cityF=common+`in vec3 local;in vec4 materialV;out vec4 frag;uniform vec2 Resolution;uniform vec3 MapSun,MapTint,MapFogC;uniform float MapFog,Lamps;
void main(){vec3 n=normalize(cross(dFdx(local),dFdy(local)));vec3 v=normalize(Eye-local);if(dot(n,v)<0.)n=-n;vec3 co=materialV.rgb;float m=materialV.a;
 float lam=max(0.,dot(n,normalize(MapSun)));vec2 st=abs(n.z)>.6?local.xy:vec2(abs(n.x)>.6?local.y:local.x,local.z);
 float g=.80+.28*noise(st*900.)+.12*noise(st*220.);
 vec3 rgb=co*co*g*.52*(MapTint*(.34+.0*Light)+MapTint*lam*1.25);
 if(abs(n.z)<.4&&m<.1){vec2 c=st*vec2(170.,210.);vec2 id=floor(c);vec2 f=fract(c)-.5;float w=step(max(abs(f.x)*1.5,abs(f.y)),.26)*step(.62,hash(id+floor(local.xy*61.)));rgb=mix(rgb,vec3(2.3,1.15,.34),w*Lamps);rgb*=1.-w*(1.-Lamps)*.5;}
 if(m>.9)rgb=co*1.35*(.8+.2*sin(Time*2.+local.x*30.));
 else if(m>.5)rgb+=co*(.10+.65*pow(sat(dot(reflect(-v,n),normalize(MapSun))),14.));
 float hz=1.-exp(-max(0.,length(Eye-local)-Span*1.75)*MapFog/Span);rgb=mix(rgb,mix(MapFogC,sky(normalize(vec3(-v.xy,.03))),.5),hz);
 frag=vec4(film(rgb,gl_FragCoord.xy/Resolution*2.-1.),1.);}`;
