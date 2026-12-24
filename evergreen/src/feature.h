// EVERGREEN - the full film, 2:58. Twenty-two shots cut to "Winter Journey"; every cut is a frame measured on the recording
#pragma once
static constexpr int CUT[23]={0,270,448,630,815,1005,1125,1306,1558,1740,1933,2278,2381,2499,2639,2764,2916,3195,3358,3573,3758,4152,4272};
static constexpr float T17=6.65f;   // shot 17: the star ignites (frame 3075.5, 128.145 s)

// ---- small tools for staging
static V3 keys(float t,std::initializer_list<std::pair<float,V3>> K){const auto*k=K.begin();int n=(int)K.size();if(t<=k[0].first)return k[0].second;if(t>=k[n-1].first)return k[n-1].second;int i=0;while(i<n-2&&t>k[i+1].first)i++;
  auto m=[&](int j){return j<=0||j>=n-1?V3{}:(k[j+1].second-k[j-1].second)/(k[j+1].first-k[j-1].first);};float h=k[i+1].first-k[i].first,q=(t-k[i].first)/h,q2=q*q,q3=q2*q;return k[i].second*(2*q3-3*q2+1)+m(i)*(h*(q3-2*q2+q))+k[i+1].second*(3*q2-2*q3)+m(i+1)*(h*(q3-q2));}
static V3 flat(V3 v){v.y=0;return norm(v);}
// turn from a resting direction towards something, but no further than lim radians
static V3 gaze(V3 rest,V3 to,float lim,float k=1){rest=flat(rest);to=flat(to);float a0=atan2f(rest.x,rest.z),d=atan2f(to.x,to.z)-a0;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;d=lim*tanhf(d/lim)*k;return {sinf(a0+d),0,cosf(a0+d)};}
static V3 unx(const Xf&x,V3 p){p-=x.T;return {dot(p,x.X)/dot(x.X,x.X),dot(p,x.Y)/dot(x.Y,x.Y),dot(p,x.Z)/dot(x.Z,x.Z)};}
static V3 reach(const Xf&x,float s,V3 target){return norm(unx(x,target)-V3{s*0.225f,1.04f,0});}   // arm direction that points the hand at a world position
struct Actor{int body;float sc,seed,s,o,ph;V3 t[4];};
static vector<Actor> gPlat;static const V3 KID[4]={hex(0xE2A12C),hex(0xF1EDE6),hex(0xC8141F),hex(0x3B4252)},MASTER[4]={hex(0x182C58),hex(0xB3202A),hex(0x182C58),hex(0x1B2030)};
static Actor someone(uint32_t h,float s,float o){static const uint32_t coat[9]={0xB3202A,0x27518C,0x1F6B4A,0xD9952B,0x7A1F3D,0xE8DCC4,0x3B4252,0xC96F4A,0x5B4A8A},scarf[6]={0xF1EDE6,0xE9B44C,0xB3202A,0x2E7D83,0x1F6B4A,0xD98C8C};Rnd k(h);Actor a;a.body=k.i(4);a.sc=k.f()<0.20f?k.r(0.64f,0.76f):k.r(0.95f,1.07f);a.seed=k.f();a.s=s;a.o=o;a.ph=k.r(0,TAU);a.t[0]=hex(coat[k.i(9)]);a.t[1]=hex(scarf[k.i(6)]);a.t[2]=hex(coat[k.i(9)]);a.t[3]=hex(k.f()<0.5f?0x2A2F3A:0x4A3428);return a;}

// ---- where the sets stand
static Xf atticX(){return Frame({10,24,-95},{-0.3665f,0,-0.930f});}                       // a round window high on the dark tree, looking down the viaduct
static V3 wipeAt(float q){float a=2.2f+q*TAU*1.25f,r=0.100f*smooth(0,0.75f,q);return {0.235f+cosf(a)*r,-0.235f+sinf(a)*r*0.92f,0};}  // mitten path on the glass, q in 0..1.9 s

void Film::defineFilm(){ Path&H=w.path;static char id[23][8];auto fB=shots[1].f;
  auto shot=[&](int n,std::function<State(float)> f){snprintf(id[n],8,"%02d",n);shots.push_back({id[n],(CUT[n]-CUT[n-1])/FPS,f});};
  // 01 - silence, then the Ember Express tears past the lens on the first chord; the camera cranes up and the dark giant is revealed
  shot(1,[&](float t){State s;s.v=17;s.s=-362+(t-1.43f)*17;float k=ease(sat((t-3.4f)/7.9f)),m=ease(sat((t-2.4f)/7.2f));V3 p{mix(-49.5f,-40.f,k),mix(3.0f,24.f,k),-306+14*easeIO(t/11.25f,0.5f)};
    float yaw=mix(9.f,1.5f,m)*PI/180,pit=mix(7.5f,5.2f,m)*PI/180;s.cam.look(p,p+V3{-sinf(yaw)*cosf(pit),sinf(pit),cosf(yaw)*cosf(pit)},mix(52,51,k));handheld(s.cam,t,0.010f+0.022f*expf(-(t-3.63f)*(t-3.63f)*1.6f));s.expo=1.28f;s.fade=smooth(0.1f,2.0f,t);s.snowN=6000;s.snowBox={60,40,70};s.snowSize=0.020f;s.snowAmt=0.8f;s.bloom=0.085f;s.smokeScale=1.35f;s.smokeRate=2.6f;
    s.env.dusk=1.0f;s.env.duskAz=0.95f;s.env.moonDir=norm({-0.36f,0.27f,0.90f});s.env.moonSize=0.046f;s.lift=15;s.env.amb=1.25f;s.env.leaf=1.7f;return s;});
  // 02 - a child breathes on a frozen window, wipes a small round clear, and there it is
  shot(2,[&](float t){State s;const Xf A=atticX();s.v=17;s.s=-300+(t-3.6f)*17;float k=ease(sat((t-0.1f)/7.3f)),r=ease(sat((t-3.5f)/1.3f));V3 p=A.pt({mix(0.36f,0.175f,k),mix(1.52f,1.375f,k),mix(-2.45f,-1.02f,k)});V3 hole=A.pt({0.205f,1.42f-0.225f,0.0f});V3 q=mix(A.pt({0.02f,1.30f,0}),hole,ease(sat((t-1.2f)/4.6f)));s.cam.look(p,q,mix(43,36,k));handheld(s.cam,t,0.007f);
    const float zp=dot(A.pt({0.2f,1.2f,0.06f})-p,s.cam.f);s.cam.focus=mix(zp*0.96f,90.f,r*r);s.cam.ap=9;s.paneBlur=min(14.f,9*fabsf(1-s.cam.focus/zp));s.pane=true;s.paneX=A*Tr(0,1.42f,0.062f);s.paneR=ATW;s.breath=smooth(0.45f,1.45f,t)*(1-0.55f*smooth(2.4f,7.0f,t));for(float q2=0;q2<=min(1.9f,t-1.7f);q2+=0.035f){V3 c=wipeAt(q2);s.wipe.push_back({c.x,c.y,0.082f*smooth(-0.05f,0.12f,q2)});}
    V3 e=H.at(s.s+OE)+V3{0,2.4f,0};s.glowP=e;s.glowC=V3{1.0f,0.46f,0.13f}*(0.42f*smooth(0.0f,5.0f,t));s.env.moonDir=norm(A.vec({0.42f,0.62f,0.70f}));s.env.amb=1.5f;s.env.dusk=0.75f;s.env.duskAz=atan2f(-0.93f,-0.3665f)+0.5f;s.expo=1.42f;s.lift=12;s.bloom=0.085f;s.snowN=2600;s.snowBox={36,26,46};s.snowNear=3.2f;s.snowSize=0.020f;s.snowAmt=0.8f;s.smokeScale=1.3f;s.smokeRate=2.0f;return s;});
  // 03 - past the dead star, and the long fall to meet the tiny train
  shot(3,[&](float t){State s;s.v=17;s.s=-254+17*t;V3 p=keys(t,{{0.f,{5,193,27}},{1.4f,{7,190.8f,16}},{2.5f,{8.6f,184.5f,3}},{3.5f,{9.5f,161,-16}},{4.5f,{10,118,-39}},{5.5f,{12,74,-57}},{6.5f,{18,43,-67}},{7.6f,{25,28,-71}}});
    V3 q=keys(t,{{0.f,{-12,146,-60}},{1.4f,{-13,140,-66}},{2.5f,{-14,106,-90}},{3.5f,{-22,28,-138}},{4.5f,{-22,2,-150}},{5.5f,{-14,2,-136}},{6.5f,{-5,2,-122}},{7.6f,{3,2.5f,-107}}});s.cam.look(p,q,mix(52,46,ease(t/7.6f)));handheld(s.cam,t,0.010f);s.expo=1.08f;s.env.amb=1.15f;s.env.leaf=1.7f;s.env.dusk=0.9f;s.env.duskAz=-1.9f;s.env.moonDir=norm({0.80f,0.215f,-0.16f});s.lift=14;s.snowN=6000;s.snowBox={60,44,66};s.snowSize=0.020f;s.snowAmt=0.8f;s.bloom=0.085f;s.smokeScale=1.35f;s.smokeRate=2.2f;s.emAir=0.42f;return s;});
  // 04 - Root Station: every lamp is out, everyone has come
  shot(4,[&](float t){State s;s.s=5+7*t-0.2857f*t*t;s.v=7-0.5714f*t;s.lightS=-6;float k=easeIO(t/7.7f,0.6f);V3 p=hp(H.u(mix(45.5f,43.0f,k)),mix(6.0f,5.75f,k),mix(1.78f,1.62f,k)),q=hp(H.u(24),mix(4.4f,4.9f,k),mix(1.9f,1.75f,k));s.cam.look(p,q,mix(42,38,k));handheld(s.cam,t,0.010f);s.cam.focus=mix(12.f,6.5f,ease(sat((t-2.f)/4)));s.cam.ap=5;s.expo=1.42f;s.env.amb=1.9f;s.env.moonDir=norm(hrad(0.09f)*0.72f+htan(0.09f)*0.30f+V3{0,0.62f,0});s.bloom=0.095f;s.snowN=6000;s.snowSize=0.014f;s.smokeRate=1.3f;s.emL=0.6f;return s;});
  // 05 - the stationmaster holds a cold lantern up to the ember. On the beat (5.125 s) it catches
  shot(5,[&](float t){State s;float a=min(t,3.73f);s.s=42.0f+2.60f*a-0.3485f*a*a;s.v=max(0.f,2.60f-0.697f*a);s.lightS=-6;if(t>5.3f){s.lightC=39;s.lightS=(t-5.3f)*13.5f-1.5f;}float k=easeIO(t/7.9f,0.8f);V3 p=hp(H.u(mix(42.55f,41.95f,k)),mix(5.62f,5.72f,k),mix(1.50f,1.42f,k)),q=hp(H.u(38.4f),mix(5.42f,5.50f,k),mix(1.60f,1.46f,k));s.cam.look(p,q,mix(37,33,k));handheld(s.cam,t,0.008f);s.cam.focus=dot(hp(H.u(39.2f),5.85f,1.4f)-p,s.cam.f);s.cam.ap=7.5f;s.expo=1.30f;s.env.amb=1.9f;s.env.moonDir=norm(hrad(0.09f)*0.72f+htan(0.09f)*0.30f+V3{0,0.62f,0});s.bloom=0.095f;s.snowN=5000;s.snowSize=0.010f;s.lamp=0.60f;s.emL=0.34f;return s;});
  // 06 - rods, wheels, steam: she takes the hill
  shot(6,[&](float t){State s;float a=max(0.f,t-0.75f);s.s=46.85f+0.47f*a*a;s.v=0.94f*a;s.slip=2.7f*ease((t-0.45f)/0.75f)+1.3f*ease((t-1.75f)/0.45f);s.lightS=76;float k=easeIO(t/5,0.5f);V3 p=hp(H.u(mix(53.2f,53.0f,k)),mix(5.40f,5.30f,k),mix(0.60f,0.86f,k)),q=H.at(mix(47.8f,51.4f,ease(sat((t-1.4f)/3.8f))))+V3{0,mix(0.95f,1.15f,k),0};s.cam.look(p,q,mix(47,45,k));handheld(s.cam,t,0.016f);s.cam.focus=mix(4.6f,3.0f,k);s.cam.ap=5;s.expo=1.18f;s.env.amb=1.6f;s.bloom=0.095f;s.snowN=5000;s.snowSize=0.011f;s.smokeRate=1.2f;s.emL=0.6f;return s;});
  // 07 - beside the Ember Express; windows wake as it passes
  shot(7,[fB](float t){return fB(t);});
  // 08 - the market lane: the light arrives, faces turn
  shot(8,[&](float t){State s;s.v=8.5f;const float s0=H.s(0.176f);s.s=s0+2.5f+t*9.0f;s.lightS=s0-10+(t<0.9f?0:(t-0.9f)*13.0f);float k=easeIO(t/10.5f,0.25f);float cs=s0-1.2f+k*11.0f;V3 p=hp(H.u(cs),10.9f,1.72f);V3 q=hp(H.u(cs+15),mix(11.6f,11.0f,k),mix(2.9f,2.6f,k));s.cam.look(p,q,52);s.cam.focus=9.5f;s.cam.ap=5.5f;handheld(s.cam,t,0.016f);s.expo=1.20f;s.lamp=0.46f;s.env.amb=2.3f;s.people=true;s.turn=true;s.bloom=0.095f;s.snowN=5200;s.snowSize=0.013f;s.snowAmt=.8f;return s;});
  // 11 - time-lapse climb: the line of light winds up the tree, and weather comes in behind it
  shot(11,[&](float t){State s;float k=t/14.375f;float ue=mix(0.60f,6.62f,easeIO(k,0.2f));s.s=H.s(ue);s.v=60;float az=TAU*(-0.16f+0.68f*k);float y=hy(ue)+mix(12.f,30.f,k);float r=mix(178,112,easeIO(k,0.6f));V3 p{cosf(az)*r,y,sinf(az)*r};V3 q{0,hy(ue)+mix(17.f,4.f,k),0};s.cam.look(p,q,mix(46,48,k));s.expo=1.22f;s.skyT=t*14;s.snowN=2200+(int)(2600*smooth(0.72f,1.f,k));s.snowBox={90,60,110};s.snowSize=0.030f;s.snowAmt=.6f;s.bloom=0.085f;s.chim=false;s.smokeRate=0.35f;s.env.dusk=mix(0.7f,0.45f,smooth(0.6f,1.f,k));s.haze=mix(1/12000.f,1/2600.f,smooth(0.70f,1.f,k));s.lift=13;return s;});
  // 17 - the ember leaves its lantern, climbs the last needles, and the star wakes; colour pours down the tree
  shot(17,[&](float t){State s;const float te=t-(T17-2.5f);float e=1-powf(1-sat(t/2.9f),2);s.s=H.smax-13.5f+e*4.0f;s.v=2.8f*(1-sat(t/2.9f));s.lightS=1e5f;float tf=sat((t-2.35f)/(T17-2.35f));V3 a=H.at(s.s+OE)+V3{0,2.5f,0};float az=atan2f(a.z,a.x);float k1=easeIO(sat(t/T17),0.55f),k2=ease(sat((te-2.55f)/4.6f));float A=az+0.30f+0.022f*min(t,T17)+0.05f*max(0.f,t-T17);
    float ey=mix(a.y,STARY,easeIO(tf,0.8f));float er=mix(len(V3{a.x,0,a.z}),max(0.f,(181-ey)*0.46f+3.4f),smooth(0,0.22f,tf))*(1-smooth(0.80f,1.0f,tf))+1.9f*smooth(0.80f,1.0f,tf);float ea=mix(az,A,smooth(0,0.7f,tf))+0.34f*sinf(tf*11)*(1-tf);V3 mid{cosf(ea)*er,ey+0.3f*sinf(t*4)*(1-tf)*smooth(0,0.1f,tf),sinf(ea)*er};
    s.emberAt=mid;s.emberFly=t>2.35f&&tf<1?1.f:0.f;s.tStar=t-T17;float r=mix(mix(27.5f,26.5f,k1),128,k2);float y=mix(mix(157.5f,169.f,ease(sat((t-1.2f)/(T17-1.6f)))),166,k2);V3 p{cosf(A)*r,y,sinf(A)*r};V3 fo=mix(V3{a.x*0.75f,a.y+1.2f,a.z*0.75f},V3{0,STARY-3.5f,0},easeIO(sat((t-2.1f)/(T17-2.6f)),0.85f));V3 q=mix(fo,V3{0,139,0},ease(sat((te-2.75f)/3.6f)));s.cam.look(p,q,mix(50,48,k2));s.cam.focus=len(q-p);s.cam.ap=2.5f*(1-k2);s.expo=1.18f*(1-0.10f*sat(s.tStar));s.bloom=0.085f;s.glare=s.tStar<0?0:(1.0f*expf(-s.tStar*1.6f)+0.42f);s.snowN=3000;s.snowBox={60,40,70};s.snowSize=0.020f;s.env.aurora=0.9f*smooth(4.0f,7.5f,te);s.env.dusk=0.38f;return s;});
  // 21 - one light wakes the world: the sleigh crosses the moon, and the title
  shot(21,[&](float t){State s;s.train=true;s.s=H.smax-9.5f;s.v=0;s.lightS=1e5f;s.tStar=20;s.tFar=t+4.6f;float k=easeIO(t/15.8f,0.70f);float az=mix(0.62f,0.33f,k);float r=mix(215,640,k);float y=mix(150,112,k);V3 p{cosf(az)*r,y,sinf(az)*r};V3 q{mix(0,-18,k),mix(114,102,k),mix(0,28,k)};s.cam.look(p,q,mix(42,40,k));s.expo=1.18f;s.bloom=0.065f;s.glare=0.30f;s.env.moonDir=LOWMOON;s.env.moonSize=0.046f;s.env.aurora=mix(0.8f,1.15f,smooth(0,5,t));s.env.auAz=0.42f;s.snowN=3500;s.snowBox={130,90,150};s.snowSize=0.040f;s.snowAmt=.55f;s.title=smooth(8.85f,10.5f,t);s.titleScale=1+0.014f*(t-9)/6;s.fade=1-smooth(15.35f,16.35f,t);s.env.dusk=0.55f;s.lift=17;s.bank=0.30f;
    s.sleigh=true;s.slT=6.4f;s.slS=(t-s.slT)*27;s.chim=false;return s;});
  std::sort(shots.begin()+6,shots.end(),[](const Shot&a,const Shot&b){return strcmp(a.id,b.id)<0;});
}

void Film::cast(){
  // Root Station: two loose rows along the platform, leaving room around the stationmaster
  Rnd k(31);int j=0;for(float s=13.5f;s<44.0f;s+=k.r(0.85f,1.55f),j++){float o=(j&1)?k.r(6.75f,7.6f):k.r(5.75f,6.2f);if(fabsf(s-39.2f)<1.5f)o=k.r(7.2f,7.9f);if(s>41)o=k.r(7.1f,7.8f);gPlat.push_back(someone(8800+j,s,o));}
}
void Film::breathe(V3 m,V3 f,float seed,float tAbs,float k){for(int i=0;i<3;i++){float per=3.1f+0.8f*hf((uint32_t)(seed*9e5f),1);float ph=fract(tAbs/per+seed+i*0.045f);if(ph>0.42f)continue;float a=ph/0.42f;V3 p=m+f*(0.10f+0.42f*(1-expf(-a*2.6f)))+V3{0.10f*a,0.13f*a,0.05f*a}+V3{0.03f*(i-1),0,0};puffs.push_back({p,0.035f+0.13f*a,0.34f*k*smooth(0,0.12f,a)*powf(1-a,1.5f),seed*10+i,{}});}}

void Film::stageSets(const Shot&sh,const State&S,const State&S0,float t,float tAbs){int n=atoi(sh.id);if(n==0)return;const float dt=1/FPS;Path&H=w.path;
  // an actor is a function of time: where they stand and how they hold themselves
  typedef std::function<void(float,const State&,Xf&,Pose&)> Act;struct Got{Xf x,x0;Pose p,p0;};
  auto put=[&](int body,float sc,float seed,const V3*tint,const Act&f){Got g;f(t,S,g.x,g.p);f(t-dt,S0,g.x0,g.p0);g.x=g.x*Sc(sc);g.x0=g.x0*Sc(sc);figure(body,g.x,g.x0,g.p,g.p0,seed,tint);return g;};
  auto fill=[&](V3 p,V3 c,float rad){Light l;l.p=p;l.dir={0,-1,0};l.col=c;l.rad=rad;l.hemi=0;l.on=1;T.dyn.push_back(l);};
  if(S.tStar<0)addDyn(w.pStarSnow,Tr(0,STARY,0),Tr(0,STARY,0),0.5f);

  if(n==2){const Xf A=atticX();addDyn(w.pAttic,A,A,0.4f,(const V3*)std::begin({hex(0x2C4A86),hex(0xE9DFC8),v3(1),v3(1)}),0);
    // the toy on the sill is the real thing in miniature, its lantern cold
    static const float off[3]={0,OT,OE};for(int i=0;i<3;i++){Xf x=A*Tr(-0.36f+off[i]*0.047f,0.7385f,-0.125f)*Ry(PI/2)*Sc(0.047f);wagon(i,x,x,0.3f,0.3f,nullptr,0.3f,0);}
    float lean=0;(void)lean;Got g=put(w.pKid,0.70f,0.0004f,KID,[&](float q,const State&,Xf&x,Pose&p){float b=smooth(0.2f,0.9f,q)*(1-smooth(1.35f,1.8f,q)),w2=smooth(1.35f,1.75f,q)*(1-smooth(3.55f,4.1f,q)),look=smooth(3.6f,4.6f,q);x=A*Tr(-0.045f-0.02f*look,0.224f,-0.375f+0.035f*b)*Ry(0.42f+0.05f*b-0.06f*look)*Rx(0.15f+0.07f*b+0.03f*look)*Rz(0.02f*sinf(q*0.9f)+0.035f*look);Xf xs=x*Sc(0.70f);p.bob=0.006f*sinf(q*2.1f);
      V3 sill=A.pt({0.20f,0.80f,-0.20f}),rs=A.pt({-0.26f,0.80f,-0.20f});V3 c=wipeAt(clampf(q-1.7f,0,1.9f));V3 pane=A.pt({c.x,1.42f+c.y,-0.02f});p.a[1]=norm(mix(reach(xs,1,sill),reach(xs,1,pane),w2));p.a[0]=reach(xs,-1,rs);});(void)g;
    const V3 cold{0.22f,0.36f,0.80f};fill(A.pt({0.15f,2.0f,0.9f}),cold*2.6f,7);fill(A.pt({-0.5f,0.35f,-1.5f}),cold*0.10f,4);fill(A.pt({0.9f,1.9f,-2.7f}),cold*0.62f,5.5f);fill(A.pt({0.25f,1.16f,0.75f}),V3{1.0f,0.47f,0.14f}*(0.70f*smooth(1.7f,6.5f,t)),4);
    if(t>0.35f&&t<1.7f){V3 m=A.pt({0.10f,1.16f,-0.10f});for(int i=0;i<5;i++){float a=(t-0.45f-0.13f*i)/0.8f;if(a<=0||a>=1)continue;puffs.push_back({m+A.vec({0.10f*a+0.02f*i,0.03f*a,0.07f*a}),0.03f+0.09f*a,0.22f*smooth(0,0.2f,a)*(1-a),0.3f+i,{}});}}}

  // the platform: people turn to follow the ember as it rolls in
  if(n>=4&&n<=6){for(auto&a:gPlat){float u=H.u(a.s);V3 pos=hp(u,a.o,0.07f);V3 rel=pos-S.cam.p;float z=dot(rel,S.cam.f);if(z<(n==5?1.6f:2.0f)&&len(rel)<3.4f)continue;if(n==5&&a.s>40.4f)continue;
      Got g=put(w.pBody[a.body],a.sc,a.seed,a.t,[&](float q,const State&Q,Xf&x,Pose&p){float ta=sh.t0+q;V3 to=H.at(n==4?max(Q.s+OE*0.5f,-2.f):n==5?mix(Q.s+OE,38.2f,smooth(3,4.4f,q)):Q.s+OE)-pos;V3 fw=gaze(hrad(u)*0.8f-htan(u)*0.5f,to,1.15f,0.92f);if(n==5&&q>4.6f){V3 m=hp(H.u(39.2f),5.9f)-pos;float k=ease((q-4.8f-0.5f*a.seed)/0.9f);fw=flat(mix(fw,flat(m),0.75f*k));}
        float joy=n==5?smooth(5.3f+0.5f*a.seed,6.1f+0.5f*a.seed,q):n==6?1.f:0.f;x=Frame(pos,fw)*Ry(0.07f*sinf(ta*0.6f+a.ph))*Rz(0.022f*sinf(ta*0.8f+a.ph*2));p.bob=0.007f*sinf(ta*1.5f+a.ph)+joy*0.035f*fabsf(sinf(ta*3.6f+a.ph));V3 hug{0.15f,-0.72f,0.55f};float w2=joy*(a.seed>0.45f?1.f:0.25f);for(int s=0;s<2;s++){float d=s?1.f:-1.f;p.a[s]=mix(V3{-d*0.10f,-0.74f,0.58f},V3{d*(0.55f+0.22f*sinf(ta*7+a.ph+s)),0.85f,0.25f},(s==0||a.seed>0.75f)?w2:0.f);}});
      if(len(rel)<26)breathe(g.x.pt({0,1.33f,0.23f}),norm(g.x.Z),a.seed,tAbs,1);}}
  // the stationmaster
  if(n>=4&&n<=6){const float u=H.u(39.2f);const V3 pos=hp(u,5.95f,0.07f);const float TC=5.125f;const float up5=n==5?1.f:0.f;
    auto act=[&](float q,const State&Q,Xf&x,Pose&p){float ta=sh.t0+q;V3 to=H.at(Q.s+OE)-pos;float lift=n==4?0:n==5?ease((q-2.6f)/1.7f):0.30f;float after=n==5?ease((q-TC-0.10f)/0.9f):n==6?1.f:0.f;V3 fw=n==6?gaze(hrad(u)+htan(u)*0.8f,H.at(Q.s)-pos,0.9f):gaze(hrad(u)*1.0f+htan(u)*0.22f,to,0.55f,n==5?1-0.75f*lift:1.f);fw=flat(mix(fw,flat(hrad(u)+htan(u)*0.62f),after*up5));
      x=Frame(pos,fw)*Rx(0.05f*lift-0.045f*after)*Rz(0.012f*sinf(ta*0.8f));p.bob=0.006f*sinf(ta*1.4f)+0.03f*after*up5*fabsf(sinf((q-TC)*5))*expf(-max(0.f,q-TC)*1.2f);V3 down{-0.20f,-0.97f,0.16f},high{-0.12f,mix(0.52f,0.64f,after),mix(0.85f,0.77f,after)};p.a[0]=n==6?norm(V3{-0.45f,0.92f+0.05f*sinf(ta*5),0.25f+0.22f*sinf(ta*5)}):norm(mix(down,high,lift));if(after*up5>0){V3 tg=pos+hrad(u)*(0.62f)+htan(u)*0.16f+V3{0,1.30f+0.10f*after,0};p.a[0]=norm(mix(p.a[0],reach(x*Sc(1.03f),-1,tg),after));}p.a[1]=norm(mix(V3{0.17f,-0.95f,0.22f},V3{-0.05f,-0.55f,0.82f},n==5?0.55f*lift:0.f));};
    Got g=put(w.pMaster,1.03f,0.12f,MASTER,act);
    // his lantern: cold until the ember answers
    auto hang=[&](const Got&q,const Xf&x,const Pose&p,float tt){V3 h=hand(x,-1,p.a[0]);(void)q;return Frame(h,x.Z)*Rx(0.10f*sinf(tt*2.3f))*Rz(0.05f*sinf(tt*1.7f+1))*Sc(1.18f);};float on=n==4?0:n==6?1.f:t<TC?0:smooth(TC,TC+0.10f,t)*(1+1.5f*expf(-(t-TC)*3.0f));Xf L=hang(g,g.x,g.p,t),L0=hang(g,g.x0,g.p0,t-dt);lantern(L,L0,on,n==6?1.6f:1.45f,0.37f,tAbs,1.0f);breathe(g.x.pt({0,1.31f,0.24f}),norm(g.x.Z),0.61f,tAbs,1.1f);
    if(n==5){ // a thread of sparks leaves the great lantern; one of them finds the wick
      V3 b=L.pt({0,-0.235f,0});auto way=[&](float k,int i){V3 a=H.at(37.2f)+V3{0,3.05f,0}+hrad(u)*(-1.15f);V3 c=mix(a,b,0.45f)+V3{0,0.62f+0.25f*(hf(i,3)-0.5f),0}+htan(u)*(0.5f*(hf(i,4)-0.5f));V3 p=mix(mix(a,c,k),mix(c,b,k),k);float wob=(1-k)*0.16f;return p+V3{wob*sinf(k*9+i),wob*sinf(k*7+i*2.1f),wob*cosf(k*8+i*1.3f)};};
      for(int i=0;i<34;i++){float born=3.15f+1.95f*i/33.f*(i==33?0:1)+(i==33?0.62f:0),life=i==33?TC-born:1.25f+0.5f*hf(i,2);float a=(t-born)/life;if(a<=0||a>=1)continue;float k=easeIO(a,0.6f),k0=easeIO(max(0.f,a-dt/life),0.6f);bool hero=i==33;float reachK=hero?1.f:0.35f+0.6f*hf(i,6);sparks.push_back({way(k*reachK,i),way(k0*reachK,i),V3{1.0f,0.50f,0.13f}*(hero?22.f:11.f*smooth(0,0.1f,a)*(1-a)),hero?0.016f:0.0085f});}
      if(t>=TC)for(int i=0;i<46;i++){float a=(t-TC)/(0.5f+0.8f*hf(i,21));if(a>=1)continue;V3 d=norm(V3{hf(i,22)-0.5f,hf(i,23)-0.25f,hf(i,24)-0.5f});auto pos2=[&](float q){float e=(1-expf(-q*4));return b+d*(0.42f*e)-V3{0,0.35f*q*q,0};};float q=t-TC;sparks.push_back({pos2(q),pos2(max(0.f,q-dt)),V3{1.0f,0.58f,0.20f}*(9*(1-a)*(1-a)),0.0065f});}}}
  if(n==6){ // drain cocks open: steam low along the platform
    for(int side=-1;side<=1;side+=2)for(int i=0;i<30;i++){float rate=11,age=fract(tAbs*rate)/rate+i/rate,b=t-age;if(b<0.35f||age>2.6f)continue;float jet=smooth(0.35f,0.6f,b)*(1-0.55f*smooth(1.6f,3.4f,b));State Q=sh.f(b);Xf x=car(Q.s,1.7f);V3 p=x.pt({side*(1.15f+1.9f*(1-expf(-age*2.6f))),0.42f+0.42f*age*age*0.8f,2.35f+0.9f*(hf(i+(int)floorf(tAbs*rate)-i,5)-0.5f)+0.5f*age});int id=(int)floorf(tAbs*rate)-i;p+=V3{0.3f*(hf(id,1)-0.5f),0.2f*hf(id,2),0.3f*(hf(id,3)-0.5f)}*(0.4f+age);puffs.push_back({p,0.16f+0.62f*powf(age,0.7f),0.62f*jet*smooth(0,0.08f,age)*powf(1-age/2.6f,1.6f),hf(id,4)*10,{}});}}
}
