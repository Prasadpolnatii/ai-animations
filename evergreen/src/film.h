// EVERGREEN - direction: shots, staging, light choreography.  96 BPM: 1 bar = 2.5 s = 60 frames @ 24 fps
#pragma once
#include "post.h"
#include <map>
constexpr float FPS=24;
inline float ease(float t){t=sat(t);return t*t*t*(t*(t*6-15)+10);}
inline float easeIO(float t,float k=0.5f){t=sat(t);return mix(t,ease(t),k);}
struct State{ // everything that varies with time inside a shot
  Cam cam;bool train=true;float s=0,v=8;       // loco arc position, speed (m/s) for wheels/smoke
  float lightS=-1e9f;                          // ember wave front (defaults to ember wagon)
  float tStar=-1;                              // seconds since the star ignited (<0: dark)
  float tFar=-1e9f;                            // seconds since the light left for the other trees
  float expo=1.0f,fade=1,bloom=0.10f,haze=1/12000.f,title=0,titleScale=1;V3 emberAt;float emberFly=0;bool sleigh=false;V3 sl0,sldir;float slS=0,slT=8.1f;
  int snowN=5000;V3 snowBox{46,26,46};float snowSize=0.016f,snowAmt=0.85f;float smokeScale=1;bool people=false;float lamp=0.72f;float skyT=0;Env env;int titleId=0;float glare=0,lift=8,bank=0;bool chim=true;float smokeRate=1;
  // full-film controls
  float lightC=-1e9f;                          // set: the light spreads both ways from this arc position, lightS is its reach
  float emL=1,emAir=1;                         // ember: light on surfaces, light in the clouds
  float outS=1e9f;                             // everything beyond this arc position has gone out (the cold)
  float walkA=0,walkB=-1e9f;                   // lantern-bearers on the line between these arc positions: their glow on the snow
  float gut=1,tl=1,slip=0;                     // ember strength, the train's own lights, wheel slip in metres
  V3 wind;bool turn=false;                     // storm wind (m/s); bystanders turn towards the light as it passes
  bool pane=false;Xf paneX;float paneR=0,breath=0,paneBlur=0;vector<V3> wipe;V3 glowP,glowC; // frosted window: wiped discs are (x,y,radius)
  // key art: ember and star together, a photographer's lamp, and stronger lights on the tree
  bool both=false;V3 keyP,keyC;float boost=1,bulbPx=2.6f,bulbK=1;
  int mirror=0;V3 mirP;float mirR=0;float snowNear=0.6f;};         // 1: mirrored ball, 2: ice at height mirP.y
struct Shot{const char*id;float dur;std::function<State(float)> f;float t0=0;};
struct Pose{float l[2]={0,0};V3 a[2]={{-0.24f,-1,0.02f},{0.24f,-1,0.02f}};float bob=0;}; // leg swing; arm directions, right hand first

static const V3 LOWMOON=norm({-0.80f,0.222f,-0.545f});
struct Film{ World&w;Tracer&T;Post&P;vector<Shot> shots;
  Film(World&w,Post&p):w(w),T(w.T),P(p){define();float t=0;for(auto&s:shots){s.t0=t;t+=s.dur;}size_t n=shots.size();defineFilm();t=0;for(size_t i=n;i<shots.size();i++){shots[i].t0=t;t+=shots[i].dur;}cast();}
  // ---- the full film lives in feature.h: shot list, casting, and what each shot adds to the stage
  void defineFilm();void cast();void stageSets(const Shot&sh,const State&S,const State&S0,float t,float tAbs);void breathe(V3 mouth,V3 fwd,float seed,float tAbs,float k=1);
  // walkers who would brush past the lens at any moment of a shot stay out of that shot altogether
  std::map<const Shot*,vector<char>> lane;const vector<char>&cleared(const Shot&sh){auto it=lane.find(&sh);if(it!=lane.end())return it->second;vector<char>&k=lane[&sh];for(auto&p:w.walkers){char skip=0;for(float t=0;t<=sh.dur&&!skip;t+=0.25f){State S=sh.f(t);float tm=sh.t0+t;float u=p.u+(p.still?0:p.dir*p.speed*tm/(TAU*(hR(p.u)-p.o)));V3 d=hp(u,p.o)-S.cam.p;float fz=dot(d,S.cam.f),rx=dot(d,S.cam.r);if(fz>-0.5f&&fz<3.4f&&fabsf(rx)<3.0f)skip=1;}k.push_back(skip);}return k;}
  static float goOut(float d,float seed,float tm){d+=seed*46-10;if(d<=0)return 0;if(d>5)return 1;return smooth(0,5,d)*(vnoise({tm*9,seed*77,0})>0.45f?1.f:0.25f);}
  static float ign(float d,float seed,float tm){d-=seed*7;if(d<=0)return 0;float a=smooth(0,2.2f,d);float fl=d<9?(0.55f+0.45f*(vnoise({d*2.3f,seed*91,0})>0.42f?1.f:0.2f)):1;return a*fl*(1+0.55f*expf(-d*0.16f))*(0.965f+0.035f*sinf(tm*7+seed*70));}
  float starWave(float tStar,float below,float seed)const{if(tStar<0)return 0;float v=22+tStar*9;float d=tStar*v-below-seed*3;if(d<=0)return 0;return smooth(0,3.5f,d)*(1+2.0f*expf(-d*0.10f));}
  float farOn(float tFar,int i,float yrel,float seed)const{if(tFar<-1e8f)return 0;float t=tFar-w.far[i].t-(1-yrel)*1.5f-seed*0.15f;return t<=0?0:smooth(0,0.35f,t)*(1+1.2f*expf(-t*2.2f));}
  Xf car(float s,float half)const{V3 a=w.path.at(s-half),b=w.path.at(s+half);return Frame((a+b)*0.5f+V3{0,0.165f,0},b-a);}
  static constexpr float OT=-5.25f,OE=-9.65f,OC1=-16.0f,OC2=-23.4f;
  void handheld(Cam&c,float t,float a)const{V3 d=c.f+c.r*(a*(vnoise({t*0.7f,1,0})-0.5f)+0.3f*a*(vnoise({t*2.1f,4,0})-0.5f))+c.u*(a*(vnoise({t*0.6f,9,0})-0.5f)+0.3f*a*(vnoise({t*1.9f,14,0})-0.5f));float th=c.th;c.look(c.p,c.p+d,2*atanf(th)*180/PI);}

  static Xf armX(float s,V3 d){Xf r;r.Y=-norm(d);V3 fw=fabsf(r.Y.z)>0.92f?V3{0,1,0}:V3{0,0,1};r.X=norm(cross(r.Y,fw));r.Z=cross(r.X,r.Y);r.T={s*0.225f,1.04f,0};return r;}
  static V3 hand(const Xf&x,float s,V3 d){return (x*armX(s,d)).pt({0,-0.45f,0.09f});}
  void figure(int body,const Xf&x,const Xf&p,const Pose&a,const Pose&b,float seed,const V3*t){addDyn(body,x*Tr(0,a.bob,0),p*Tr(0,b.bob,0),seed,t);for(int k=0;k<2;k++){float s=k?1.f:-1.f;addDyn(w.pLeg,x*Tr(s*0.105f,0.44f,0)*Rx(-a.l[k]),p*Tr(s*0.105f,0.44f,0)*Rx(-b.l[k]),seed,t);addDyn(w.pArm,x*Tr(0,a.bob,0)*armX(s,a.a[k]),p*Tr(0,b.bob,0)*armX(s,b.a[k]),seed,t);}}
  // a carried lantern hanging from a hand; on = flame, li = how much light it throws
  void lantern(const Xf&x,const Xf&p,float on,float li,float seed,float tAbs,float glow=1){float sc=len(x.X);addDyn(w.pHandLamp,x,p,seed);if(on<=0.001f)return;float fl=0.90f+0.20f*vnoise({tAbs*6.3f,seed*50,0});addDyn(w.pFlame,x*Tr(0,-0.247f,0)*Sc(1,0.55f+0.50f*min(1.6f,on)*fl,1)*Tr(0,0.247f,0),p,seed,nullptr,min(1.5f,on)*fl);V3 f=x.pt({0,-0.212f,0});P.drawn.push_back({f,V3{1.0f,0.52f,0.14f}*(2.4f*on*fl*glow),0.030f*sc});if(li>0){Light l;l.p=f;l.dir={0,-1,0};l.col=V3{1.0f,0.46f,0.13f}*(li*on*fl);l.rad=9;l.hemi=0;l.on=1;T.dyn.push_back(l);}}
  void wagon(int ci,const Xf&x,const Xf&pv,float sv,float sv0,const V3*tint,float seed,float lit){int id[5]={w.pLoco,w.pTender,w.pEmber,w.pCoach[0],w.pCoach[1]};addDyn(id[ci],x,pv,seed,tint,lit);
    for(auto&ax:gAxles)if(ax.car==ci){int w0=ax.R>0.5f?0:ax.R<0.37f?1:ax.R>0.39f?2:3;addDyn(w.pAxle[w0],x*Tr(0,ax.R,ax.z)*Rx(sv/ax.R),pv*Tr(0,ax.R,ax.z)*Rx(sv0/ax.R),0.5f);}
    if(ci==0){auto rod=[&](const Xf&q,float s){float a=s/0.56f;return q*Tr(0,0.56f-0.22f*sinf(a),-0.38f+0.22f*cosf(a));};addDyn(w.pRod,rod(x,sv),rod(pv,sv0),0.5f);for(int e=-1;e<=1;e+=2){auto mr=[&](const Xf&q,float s){float a=s/0.56f;V3 p{e*1.03f,0.56f-0.22f*sinf(a),-0.38f+0.22f*cosf(a)};V3 h{e*1.03f,0.74f,1.45f+0.22f*cosf(a)};Xf f=Frame(p,h-p);f.Z=f.Z*len(h-p);return q*f;};addDyn(w.pMain,mr(x,sv),mr(pv,sv0),0.5f);}}}

  void define(){ Path&H=w.path;
    // A - on the cloud viaduct: the Ember Express tears past the lens; the camera cranes up and the dark giant is revealed
    shots.push_back({"A",10,[&](float t){State s;s.v=17;s.s=-362+t*17;float k=ease(sat((t-2.0f)/8.4f)),m=ease(sat((t-1.0f)/7.f));V3 p{mix(-49.5f,-40.f,k),mix(3.0f,24.f,k),-306+14*easeIO(t/10,0.5f)};
      float yaw=mix(9.f,1.5f,m)*PI/180,pit=mix(7.5f,5.2f,m)*PI/180;s.cam.look(p,p+V3{-sinf(yaw)*cosf(pit),sinf(pit),cosf(yaw)*cosf(pit)},mix(52,51,k));handheld(s.cam,t,0.010f+0.022f*expf(-(t-2.2f)*(t-2.2f)*1.6f));s.expo=1.28f;s.fade=smooth(0,1.2f,t);s.snowN=6000;s.snowBox={60,40,70};s.snowSize=0.020f;s.snowAmt=0.8f;s.bloom=0.085f;s.smokeScale=1.35f;s.smokeRate=2.6f;
      s.env.dusk=1.0f;s.env.duskAz=0.95f;s.env.moonDir=norm({-0.36f,0.27f,0.90f});s.env.moonSize=0.046f;s.lift=15;s.env.amb=1.25f;s.env.leaf=1.7f;return s;}});
    // B - beside the Ember Express; windows wake as it passes
    shots.push_back({"B",7.5f,[&](float t){State s;s.v=8.5f;s.s=96+t*8.5f;float k=easeIO(t/7.5f,0.7f);float rel=mix(15.5f,-5.6f,k);float cs=s.s+rel;float cu=H.u(cs);V3 p=hp(cu,mix(-3.6f,-5.4f,k),mix(1.9f,2.75f,k));V3 loco=H.at(s.s+1.5f)+V3{0,2.0f,0},em=H.at(s.s+OE)+V3{0,2.7f,0};V3 q=mix(loco,em,smooth(0.30f,0.85f,k));s.cam.look(p,q,mix(36,42,k));s.cam.focus=dot(q-p,s.cam.f);s.cam.ap=6;handheld(s.cam,t,0.012f);s.expo=1.30f;s.env.amb=1.35f;s.bloom=0.095f;s.snowN=7000;s.snowSize=0.014f;return s;}});
    // C - the market lane under the boughs
    shots.push_back({"C",7.5f,[&](float t){State s;s.v=8.5f;s.s=H.s(0.176f)+4+t*9.0f;s.lightS=H.s(0.176f)-10+ (t<0.4f?0:(t-0.4f)*15.5f);float cs=H.s(0.176f)+easeIO(t/7.5f,0.25f)*9.0f;float cu=H.u(cs);float W=hW(cu);(void)W;V3 p=hp(cu,10.9f,1.72f);float qu=H.u(cs+15);V3 q=hp(qu,mix(11.6f,11.0f,t/7.5f),mix(2.9f,2.6f,t/7.5f));s.cam.look(p,q,52);s.cam.focus=9.5f;s.cam.ap=5.5f;handheld(s.cam,t,0.016f);s.expo=1.20f;s.lamp=0.46f;s.env.amb=2.3f;s.people=true;s.bloom=0.095f;s.snowN=5200;s.snowSize=0.013f;s.snowAmt=.8f;return s;}});
    // D - time-lapse climb: the line of light winds up the tree
    shots.push_back({"D",10,[&](float t){State s;float k=t/10;float ue=mix(0.9f,6.95f,easeIO(k,0.2f));s.s=H.s(ue);s.v=60;float az=TAU*(0.02f+0.50f*k);float y=hy(ue)+mix(16.f,30.f,k);float r=mix(176,112,easeIO(k,0.6f));V3 p{cosf(az)*r,y,sinf(az)*r};V3 q{0,hy(ue)+mix(16.f,4.f,k),0};s.cam.look(p,q,mix(46,48,k));s.expo=1.22f;s.skyT=t*14;s.snowN=2200;s.snowBox={90,60,110};s.snowSize=0.030f;s.snowAmt=.6f;s.bloom=0.085f;s.chim=false;s.smokeRate=0.35f;s.env.dusk=0.7f;s.lift=13;return s;}});
    // E - the ember rises, the star wakes, colour pours down the tree
    shots.push_back({"E",7.5f,[&](float t){State s;float e=1-powf(1-sat(t/2.2f),2);s.s=H.smax-13+e*3.5f;s.v=3.2f*(1-sat(t/2.2f));s.lightS=1e5f;float tf=sat((t-0.35f)/2.15f);V3 a=H.at(s.s+OE)+V3{0,2.5f,0};float az=atan2f(a.z,a.x);float k1=easeIO(sat(t/2.5f),0.4f),k2=ease(sat((t-2.55f)/4.6f));float A=az+0.30f+0.05f*t;
      float ey=mix(a.y,STARY,easeIO(tf,0.8f));float er=mix(len(V3{a.x,0,a.z}),max(0.f,(181-ey)*0.46f+3.4f),smooth(0,0.22f,tf))*(1-smooth(0.80f,1.0f,tf))+1.9f*smooth(0.80f,1.0f,tf);float ea=mix(az,A,smooth(0,0.7f,tf))+0.22f*sinf(tf*9)*(1-tf);V3 mid{cosf(ea)*er,ey+0.3f*sinf(t*7)*(1-tf),sinf(ea)*er};
      s.emberAt=mid;s.emberFly=t>0.35f&&tf<1?1.f:0.f;s.tStar=t-2.5f;float r=mix(mix(29.f,27.f,k1),128,k2);float y=mix(mix(158.5f,169.f,k1),166,k2);V3 p{cosf(A)*r,y,sinf(A)*r};V3 fo=mix(V3{a.x*0.75f,a.y+1.2f,a.z*0.75f},V3{0,STARY-3.5f,0},easeIO(sat((t-0.35f)/2.0f),0.85f));V3 q=mix(fo,V3{0,139,0},ease(sat((t-2.75f)/3.6f)));s.cam.look(p,q,mix(50,48,k2));s.cam.focus=len(q-p);s.cam.ap=2.5f*(1-k2);s.expo=1.18f*(1-0.10f*sat(s.tStar));s.bloom=0.085f;s.glare=t<2.5f?0:(1.0f*expf(-(t-2.5f)*1.6f)+0.42f);s.snowN=3000;s.snowBox={60,40,70};s.snowSize=0.020f;s.env.aurora=0.0f+0.9f*smooth(4.0f,7.5f,t);s.env.dusk=0.38f;return s;}});
    // F - one light wakes the world
    shots.push_back({"F",15.f,[&](float t){State s;s.train=true;s.s=H.smax-9.5f;s.v=0;s.lightS=1e5f;s.tStar=20;s.tFar=t-0.8f;float k=easeIO(t/14.5f,0.70f);float az=mix(0.62f,0.33f,k);float r=mix(215,640,k);float y=mix(150,112,k);V3 p{cosf(az)*r,y,sinf(az)*r};V3 q{mix(0,-18,k),mix(114,102,k),mix(0,28,k)};s.cam.look(p,q,mix(42,40,k));s.expo=1.18f;s.bloom=0.065f;s.glare=0.30f;s.env.moonDir=LOWMOON;s.env.moonSize=0.046f;s.env.aurora=mix(0.8f,1.15f,smooth(0,5,t));s.env.auAz=0.42f;s.snowN=3500;s.snowBox={130,90,150};s.snowSize=0.040f;s.snowAmt=.55f;s.title=smooth(9.4f,11.2f,t);s.titleScale=1+0.014f*(t-9)/6;s.fade=1-smooth(13.7f,14.9f,t);s.env.dusk=0.55f;s.lift=17;s.bank=0.30f;
      s.sleigh=true;s.slS=(t-8.1f)*27;s.chim=false;return s;}});
  }

  // stage dynamic objects for time t; x at t, prev at t-dt
  vector<Puff> puffs;vector<Spark> sparks;
  void addDyn(int proto,const Xf&x,const Xf&pv,float seed,const V3*t=nullptr,float lit=1){Inst I;I.proto=proto;I.x=x;I.prev=pv;I.seed=seed;I.lit=lit;if(t)for(int k=0;k<4;k++)I.tint[k]=t[k];I.kind=9;T.insts.push_back(I);}
  void stage(const Shot&sh,const State&S,const State&S0,float t,float tAbs){
    T.insts.resize(T.nStatic);T.dyn.clear();P.macro.clear();P.drawn.clear();puffs.clear();sparks.clear();float dt=1/FPS;
    float eS=S.lightS>-1e8f?S.lightS:S.s+OE;const bool cold=S.outS<1e8f;auto arc=[&](float s){return S.lightC<-1e8f?s:s<0?-1e6f:fabsf(s-S.lightC);};
    for(size_t i=0;i<T.nStatic;i++){Inst&I=T.insts[i];if(I.kind==5){int fi=0;(void)fi;continue;}I.lit=min(1.15f,ign(eS-arc(I.s),I.seed*0.6f,tAbs));if(cold)I.lit*=goOut(S.outS-I.s,I.seed,tAbs);}
    for(size_t f=0;f<w.far.size();f++)T.insts[w.far[f].inst].lit=min(1.2f,farOn(S.tFar,f,0.3f,0));
    for(auto&l:T.lights)l.on=l.type==0?S.lamp*ign(eS-arc(l.s),l.seed*0.7f,tAbs)*(cold?goOut(S.outS-l.s,l.seed,tAbs):1.f):l.type==1?0.62f*S.boost*starWave(S.tStar,l.s,l.seed):l.type==3?0:0;
    if(S.walkB>S.walkA)for(auto&l:T.lights)if(l.type==0&&l.rad==6.5f&&l.s>S.walkA&&l.s<S.walkB)l.on=max(l.on,1.5f*smooth(0,9,S.walkB-l.s)*(0.8f+0.4f*vnoise({tAbs*2.6f,l.seed*60,0})));
    T.updateGrid();
    float starOn=S.tStar<0?0:smooth(-0.09f,0.14f,S.tStar)*(1+1.6f*expf(-S.tStar*2.0f));T.env.starOn=starOn;
    // bulbs
    for(auto&b:T.bulbs){float on=0;if(b.type==0){on=ign(eS-arc(b.s),b.seed*0.8f,tAbs);if(cold&&on>0)on*=goOut(S.outS-b.s,b.seed,tAbs);}else if(b.type==1){on=starWave(S.tStar,b.s,b.seed);if(on>0)on*=0.62f+0.38f*sinf(tAbs*(1.2f+2.5f*b.seed)+b.seed*50);}else if(b.type==3)on=starOn;else if(b.type==2){int i=(int)b.s;const FarTree&f=w.far[i];on=farOn(S.tFar,i,sat((b.p.y-f.p.y)/(180*f.sc)),b.seed);if(on>0&&b.seed>0)on*=0.7f+0.3f*sinf(tAbs*(1+2*b.seed)+b.seed*40);}
      if(on>0.01f)P.drawn.push_back({b.p,b.col*(on*S.bulbK),b.r});}
    if(S.train){ struct C{int p;float o,h;const V3*t;};static const V3 tA[4]={hex(0x044842),hex(0xF3E3C3),v3(1),v3(1)},tB[4]={hex(0x960C20),hex(0xF3E3C3),v3(1),v3(1)};C cs[5]={{w.pLoco,0,1.7f,nullptr},{w.pTender,OT,0.75f,nullptr},{w.pEmber,OE,1.35f,nullptr},{w.pCoach[0],OC1,2.1f,tA},{w.pCoach[1],OC2,2.1f,tB}};
      for(auto&c:cs){float bob=0.012f*sinf(tAbs*9+c.o);Xf x=car(S.s+c.o,c.h)*Rz(bob*0.6f),pv=car(S0.s+c.o,c.h)*Rz(0.012f*sinf((tAbs-dt)*9+c.o)*0.6f);if(S.tl>0.01f)for(auto&b:T.protos[c.p].bulbs)P.drawn.push_back({x.pt(b.p),b.col*(1.2f*S.tl),b.r});
        int ci=(int)(&c-cs);wagon(ci,x,pv,S.s+S.slip,S0.s+S0.slip,c.t,0.3f+c.o*0.01f,ci==2?1.f:S.tl);
        for(auto&l:T.protos[c.p].lights){Light q;q.p=x.pt(l.p);q.dir=norm(x.vec(l.dir));q.col=l.col;q.rad=l.rad;q.hemi=l.hemi;q.on=S.tl;if(S.tl>0.01f)T.dyn.push_back(q);}}
      Xf x=car(S.s,1.7f);Light h;h.p=x.pt({0,2.98f,3.5f});h.dir=norm(x.vec({0,-0.12f,1}));h.col=V3{1,0.68f,0.32f}*520;h.rad=62;h.hemi=22;h.on=S.tl;T.dyn.push_back(h);Light g;g.p=x.pt({0,1.0f,-1.2f});g.dir={0,-1,0};g.col=V3{1,0.35f,0.08f}*7;g.rad=7;g.hemi=0;g.on=1;T.dyn.push_back(g);
      bool inLamp=S.emberFly<0.5f&&(S.tStar<0||S.both);T.env.ember=inLamp?S.gut:0.0f;const float gu=S.gut;const V3 ec0{1.0f,0.45f*mix(0.42f,1.f,min(1.f,gu)),0.13f*mix(0.15f,1.f,min(1.f,gu))};Xf xe=car(S.s+OE,1.35f);if(inLamp){float fl=0.92f+0.16f*vnoise({tAbs*5,0,0});for(int k=0;k<4;k++){float a=PI/4+k*PI/2;Light e;e.p=xe.pt({1.25f*cosf(a),2.55f,1.25f*sinf(a)});e.dir=norm(xe.vec({cosf(a),-0.05f,sinf(a)}));e.col=ec0*(23*fl*gu*S.emL);e.rad=30;e.hemi=0.55f;e.on=1;T.dyn.push_back(e);}V3 ec=xe.pt({0,2.35f,0});P.macro.push_back({ec,ec0*(300*gu*S.emAir),4});P.drawn.push_back({ec,V3{1.0f,0.53f*mix(0.42f,1.f,min(1.f,gu)),0.12f*mix(0.15f,1.f,min(1.f,gu))}*(4.5f*gu),0.30f});}
      // locomotive smoke, left behind along the line
      V3 stack=T.protos[w.pLoco].smoke[0];float rate=8.5f*S.smokeRate;int n0=(int)floorf(tAbs*rate);for(int i=0;i<(int)(46*S.smokeRate)+4;i++){int id=n0-i;float born=id/rate,age=tAbs-born+hf(id)*0.05f;if(age<0||age>5.2f)continue;float sv=S.s-S.v*age;V3 p=car(sv,1.7f).pt(stack);float rise=2.6f*(1-expf(-age*1.1f))+0.55f*age;p+=S.wind*(age*0.45f)+V3{0.55f*age+0.5f*(hf(id,1)-0.5f)*age,rise,0.25f*age+0.5f*(hf(id,2)-0.5f)*age}+norm(V3{p.x,0,p.z})*(0.35f*age);float r=(0.34f+0.72f*powf(age,0.75f))*S.smokeScale*(0.8f+0.4f*hf(id,3));float a=0.60f*smooth(0,0.12f,age)*powf(1-age/5.2f,2.4f);puffs.push_back({p,r,a,hf(id,4)*10,V3{1.0f,0.42f,0.12f}*(0.55f*expf(-age*2.6f))});}
      // embers shed by the lantern
      if(inLamp&&S.gut>0.45f)for(int i=0;i<90;i++){float life=1.1f+1.4f*hf(i,40);float ph=fract((tAbs/life)+hf(i,41));float age=ph*life;int cyc=(int)floorf(tAbs/life+hf(i,41));uint32_t h=hu(i,cyc+7);float sv=S.s+OE-S.v*age*0.8f;V3 b=car(sv,1.35f).pt({0,3.9f,0});auto pos=[&](float ag){return b+V3{(hf(h)-0.5f)*2.4f*ag+0.25f*sinf(ag*6+i),0.9f*ag+0.6f*hf(h+1)*ag+0.15f*sinf(ag*5+i*2),(hf(h+2)-0.5f)*2.4f*ag};};float f=smooth(0,0.1f,ph)*(1-ph)*(1-ph);sparks.push_back({pos(age),pos(age-dt)-w.path.tan(sv)*(0.0f),V3{1.0f,0.45f,0.10f}*(9*f*min(1.f,S.gut)),0.020f});}
    }
    if(lum(S.keyC)>0){Light l;l.p=S.keyP;l.dir={0,-1,0};l.col=S.keyC;l.rad=60;l.hemi=0;l.on=1;T.dyn.push_back(l);}
    if(S.emberFly>0){V3 e=S.emberAt,e0=S0.emberFly>0?S0.emberAt:S.emberAt;Light l;l.p=e;l.dir={0,-1,0};l.col=V3{1.0f,0.50f,0.16f}*95;l.rad=40;l.hemi=0;l.on=1;T.dyn.push_back(l);P.macro.push_back({e,V3{1,0.48f,0.15f}*900,5});P.drawn.push_back({e,V3{1.0f,0.62f,0.26f}*26,0.34f});for(int i=0;i<150;i++){float a=hf(i,3)*1.3f;float k=1-a/1.3f;State q=sh.f(max(0.f,t-a));if(q.emberFly<=0)continue;V3 j{(hf(i,5)-0.5f),(hf(i,6)-0.5f),(hf(i,7)-0.5f)};V3 p=q.emberAt+j*(0.3f+1.6f*a)-V3{0,0.8f*a*a,0};sparks.push_back({p,p+(e0-e)*0.15f,V3{1,0.55f,0.18f}*(10*k*k),0.028f});}}
    if(S.tStar>=0){float on=starOn;V3 st{0,STARY,0};for(int k=0;k<5;k++){float a=TAU*k/5+0.3f;Light l;l.p=st+V3{cosf(a)*6.5f,-1.5f,sinf(a)*6.5f};l.dir=norm(V3{cosf(a),-0.55f,sinf(a)});l.col=V3{1.0f,0.55f,0.17f}*(210*on*S.boost*S.boost);l.rad=85;l.hemi=0.6f;l.on=1;T.dyn.push_back(l);}P.macro.push_back({st,V3{1.0f,0.48f,0.13f}*(560*on),10});
      if(S.tStar<4)for(int i=0;i<420;i++){V3 d=norm(V3{hf(i,11)-0.5f,hf(i,12)-0.42f,hf(i,13)-0.5f});float v=9+26*hf(i,14);auto pos=[&](float a){return st+d*(v*(1-expf(-a*1.25f))/1.25f+2)-V3{0,1.5f*a*a,0};};float k=max(0.f,1-S.tStar/(1.5f+2.5f*hf(i,15)));sparks.push_back({pos(S.tStar),pos(max(0.f,S.tStar-dt)),mix(V3{1,0.72f,0.35f},V3{1,0.45f,0.15f},hf(i,16))*(12*k*k),0.05f});}}
    // warm breath of the village on the clouds
    {float lit=0;for(int k=0;k<8;k++){float u=k+0.5f;float on=min(1.f,ign(eS-w.path.s(u),0,0))*(cold?goOut(S.outS-w.path.s(u),0.3f,0):1.f);float son=S.tStar>=0?min(1.f,starWave(S.tStar,STARY-hy(u),0)):0;V3 c=V3{1.0f,0.56f,0.110f}*(480*on)+V3{1.0f,0.57f,0.090f}*(640*son);if(lum(c)>0)P.macro.push_back({V3{0,hy(u)*0.45f+6,0},c*(k<3?1.f:0.5f),72});lit+=on;}}
    for(size_t f=0;f<w.far.size();f++){float on=min(1.4f,farOn(S.tFar,f,0.4f,0));if(on>0)P.macro.push_back({w.far[f].p+V3{0,46,0},V3{1.0f,0.58f,0.16f}*(1050*on*w.far[f].sc),62});}
    if(S.chim)for(size_t i=0;i<w.chimneys.size();i++){float on=ign(eS-w.chimS[i],0,0)*(cold?goOut(S.outS-w.chimS[i],0.5f,0):1.f);if(on<=0)continue;V3 c=w.chimneys[i];if(dot(c-S.cam.p,S.cam.f)<0||len(c-S.cam.p)>95)continue;for(int k=0;k<7;k++){float ph=fract(tAbs*0.16f+hf(i,2)+k/7.f);float age=ph*6;V3 p=c+V3{0.35f*age+0.2f*sinf(age+i),0.85f*age,0.12f*age};puffs.push_back({p,0.22f+0.24f*age,0.34f*smooth(0,0.1f,ph)*(1-ph)*min(1.f,on),hf(i,k)*9,{}});}}
    if(S.people){const auto&skip=cleared(sh);for(auto&p:w.walkers){if(skip[&p-&w.walkers[0]])continue;auto xf=[&](float tm,float&ph){float du=p.still?0:p.dir*p.speed*tm/(TAU*(hR(p.u)-p.o));float u=p.u+du;ph=p.still?0:tm*p.speed*4.4f+p.phase;V3 q=hp(u,p.o,0.05f+(p.still?0:0.028f*fabsf(sinf(ph))));V3 fw=p.still?V3{cosf(p.face),0,sinf(p.face)}:htan(u,p.o)*p.dir;if(S.turn&&p.still){float k=ease(sat((eS-w.path.s(p.u)+6-10*p.seed)/16));V3 to=hrad(p.u)*0.9f+htan(p.u,p.o)*0.5f;float a0=atan2f(fw.x,fw.z),a1=atan2f(to.x,to.z),d=a1-a0;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;float a=a0+d*k;fw={sinf(a),0,cosf(a)};}fw.y=0;return Frame(q,fw)*Ry(p.still?0.12f*sinf(tm*0.6f+p.phase):0)*Sc(p.scale);};float ph,ph0;Xf x=xf(tAbs,ph),x0=xf(tAbs-dt,ph0);if(len(x.T-S.cam.p)>75||dot(x.T-S.cam.p,S.cam.f)<-2)continue;if(len(x.T-S.cam.p)<1.5f)continue;
        addDyn(w.pBody[p.body],x,x0,p.seed,p.tint);for(int s=-1;s<=1;s+=2){float a=p.still?0:0.50f*sinf(ph+(s>0?0:PI)),a0=p.still?0:0.50f*sinf(ph0+(s>0?0:PI));addDyn(w.pLeg,x*Tr(s*0.105f,0.44f,0)*Rx(-a),x0*Tr(s*0.105f,0.44f,0)*Rx(-a0),p.seed,p.tint);float ar=p.body>=4?-0.95f:p.still?-0.35f:0.8f*a;addDyn(w.pArm,x*Tr(s*0.225f,1.04f,0)*Rz(s*0.24f)*Rx(ar),x0*Tr(s*0.225f,1.04f,0)*Rz(s*0.24f)*Rx(p.body>=4?-0.95f:p.still?-0.35f:0.8f*a0),p.seed,p.tint);}}}
    if(S.sleigh){V3 m=T.env.moonDir;State c0=sh.f(S.slT);V3 org=c0.cam.p+m*300;V3 dr=norm(cross(m,V3{0,1,0}));dr=norm(dr+V3{0,0.13f,0});auto pos=[&](float s){return org+dr*s+V3{0,7*sinf(s*0.018f)-1,0};};auto fr=[&](float s){return Frame(pos(s),pos(s+0.5f)-pos(s-0.5f));};float s=S.slS,s0=S0.slS;addDyn(w.pSleigh,fr(s)*Sc(1.7f),fr(s0)*Sc(1.7f),0.4f);for(int k=0;k<8;k++){float o=6.2f+(k/2)*4.4f;float sd=(k&1)?1.3f:-1.3f;float gl=0.18f*sinf(tAbs*7+k);addDyn(w.pDeer,fr(s+o)*Tr(sd,0.5f+gl,0)*Rx(0.15f*sinf(tAbs*7+k))*Sc(1.7f),fr(s0+o)*Tr(sd,0.5f+gl,0)*Sc(1.7f),0.5f);}
      for(int i=0;i<620;i++){float a=hf(i,51)*3.2f;float ss=s-a*27-2;V3 p=pos(ss)+V3{hf(i,52)-0.5f,hf(i,53)-0.5f,hf(i,54)-0.5f}*(0.8f+3.0f*a)-V3{0,1.6f*a*a,0};float k=1-a/3.2f;float tw=0.4f+0.6f*sinf(tAbs*9+i);sparks.push_back({p,p,V3{1.0f,0.72f,0.36f}*(8*k*k*max(0.f,tw)),0.13f});}}
    stageSets(sh,S,S0,t,tAbs);if(T.dyn.size()>(size_t)MAXDYN)T.dyn.resize(MAXDYN);
  }
  void frame(const Shot&sh,float t,int spp,uint32_t fi,float t0Abs,vector<uint8_t>&rgb,bool verbose){double a=now();float dt=1/FPS;w.path.rev=false;State S=sh.f(t),S0=sh.f(max(0.f,t-dt));if(t<dt*0.5f){State S1=sh.f(dt);S0=S;(void)S1;}float tAbs=t0Abs+t;T.env=S.env;T.env.time=tAbs+S.skyT;T.env.wind=S.wind;
    P.lift=S.lift;P.bank=S.bank;stage(sh,S,S0,t,tAbs);T.commit();double b=now();T.trace(S.cam,S0.cam,spp,fi);double c=now();T.denoise();double d=now();P.volumetrics(S.cam,fi,S.haze);double e=now();P.composite(S.cam);P.smoke(S.cam,puffs);P.sparks(S.cam,S0.cam,sparks);if(S.pane)P.pane(S.cam,S.paneX,S.paneR,S.breath,S.wipe,S.glowP,S.glowC,S.paneBlur);P.dof(S.cam);P.bulbs(S.cam,S.bulbPx);if(S.mirror)P.mirrorBulbs(S.cam,2.6f,S.mirror,S.mirP,S.mirR);P.snow(S.cam,S0.cam,tAbs,dt*(S.env.storm>0.5f?0.9f:0.5f),S.snowN,S.snowBox,S.snowSize,S.snowAmt,S.wind,S.snowNear);P.motionBlur(0.5f);
    if(S.glare>0)P.glare(S.cam,{0,STARY,0},V3{1.0f,0.60f,0.21f}*(S.glare*3.2f),clampf(26.f/len(S.cam.p-V3{0,STARY,0})*0.9f,0.10f,0.55f),true);P.drawTitle(S.title,V3{1.0f,0.86f,0.62f}*1.35f,S.titleScale);P.bloom(S.bloom);P.grade(S.expo*1.45f,S.fade,fi,rgb);double f=now();
    if(verbose)printf("%s t=%.2f stage %.2f trace %.2f oidn %.2f vol %.2f post %.2f = %.2fs\n",sh.id,t,b-a,c-b,d-c,e-d,f-e,f-a);}
};
#include "feature.h"
