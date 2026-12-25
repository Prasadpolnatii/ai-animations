// EVERGREEN - the world: one colossal fir with a village on its spiral
#pragma once
#include "tracer.h"
// ---- helix ----------------------------------------------------------------------------------------------------------
constexpr float UTOP=8.f,YTOP=152.f,UBOT=-1.35f,STARY=183.f;
inline float hy(float u){if(u<=0)return 23.2f*u;if(u<=UTOP)return YTOP*(1-powf(1-u/UTOP,1.22f));return YTOP+(u-UTOP)*9.5f;}
inline float hR(float u){float y=hy(u);return 62*powf(max(0.f,1-y/178.f),0.9f)+1.5f;}
inline float hW(float u){return 0.32f*hR(u)+2.5f;}
inline float hPitch(float u){return u<0?23.2f:u<7?hy(u+1)-hy(u):u<8?12.f:9.5f;}
constexpr float TRK=3.0f; // track centre, metres in from the rim
inline float hL(float u){return u<8?clampf(hPitch(u)*0.50f,5.2f,11.2f):clampf(mix(5.2f,1.8f,(u-8)/2.f),1.6f,5.4f);}
inline V3 hp(float u,float o,float h=0){float a=TAU*u,r=hR(u)-o;return {r*cosf(a),hy(u)+h,r*sinf(a)};}
inline V3 hrad(float u){float a=TAU*u;return {cosf(a),0,sinf(a)};}
inline V3 htan(float u,float o=TRK){return norm(hp(u+0.0005f,o)-hp(u-0.0005f,o));}

struct Path{ // s=0 at helix start; negative = viaduct
  vector<V3> neg,pos;vector<float> us;float ds=0.25f;float smax=0;
  void build(){float u=0;V3 p=hp(0,TRK);pos.push_back(p);us.push_back(0);while(u<UTOP-0.02f){float st=ds;V3 a=hp(u,TRK),b=hp(u+0.001f,TRK);u+=0.001f*st/len(b-a);pos.push_back(hp(u,TRK));us.push_back(u);}smax=(pos.size()-1)*ds;
    V3 t=htan(0);float ang=atan2f(-t.z,-t.x);p=pos[0];neg.push_back(p);float y0=p.y;for(int i=1;i<5200;i++){float s=i*ds;float k=(1/59.f)*expf(-powf(s/42.f,2))-0.0030f*smooth(70,190,s)*(1-smooth(330,470,s))+0.0022f*smooth(520,700,s);ang-=k*ds;p=p+V3{cosf(ang)*ds,0,sinf(ang)*ds};p.y=y0-1.2f*smooth(10,90,s)-62*powf(sat((s-650)/250),2.f);neg.push_back(p);}}
  bool rev=false;float rS=0;   // key art only: arc positions mirrored about rS, so the train faces the other way
  V3 at(float s)const{if(rev)s=2*rS-s;const auto&v=s<0?neg:pos;float f=fabsf(s)/ds;int i=min((int)v.size()-2,(int)f);return mix(v[i],v[i+1],sat(f-i));}
  V3 tan(float s)const{return norm(at(s+0.4f)-at(s-0.4f));}
  float u(float s)const{if(s<=0)return s/370.f;float f=s/ds;int i=min((int)us.size()-2,(int)f);return mix(us[i],us[i+1],sat(f-i));}
  float s(float uu)const{if(uu<=0)return uu*370.f;auto it=std::lower_bound(us.begin(),us.end(),uu);return min(smax,(float)(it-us.begin())*ds);}
};
struct Walker{bool skip=false;float u,o,dir,speed,phase,seed;int body;float scale;V3 tint[4];bool still;float face;};
struct FarTree{V3 p;float sc,seed;float t;int inst;};

struct World{ Tracer&T;Path path;
  int pHouse[10],pChurch,pStation,pStall[3],pLamp,pBoughL[5],pBoughM[4],pBoughTop[5],pPine[4],pPineLit[3],pHome[2],pBall,pStar,pBody[6],pLeg,pArm,pSnowman,pGifts[3],pBench,pBarrel[2],pHeap[2],pPost,pSleeper,pBeam,pLoco,pTender,pEmber,pCoach[2],pBay,pAxle[4],pRod,pMain,pSleigh,pDeer,pFar;
  int pKid,pCord,pStarSnow,pAttic,pHandLamp,pFlame,pMaster,pHero,pPond,pLeaf;Xf xChurch,xStation,xPond;float uChurch=0,uStation=0,uPond=0;static constexpr float UPLAZA=6.65f; // clearing beside the track where the train is stopped by the storm
  V3 churchTint[4];vector<Walker> walkers;vector<FarTree> far;vector<V3> chimneys;vector<float> chimS;int starInst=-1;vector<std::pair<int,float>> litInst;
  World(Tracer&t):T(t){}
  static B plaster(B b){for(auto&m:b.m.mat)if(m==M_WALL)m=M_PLASTER;return b;}
  Inst& add(int proto,const Xf&x,float s,float seed,const V3*tint=nullptr,int type=0){Inst I;I.proto=proto;I.x=I.prev=x;I.s=s;I.seed=seed;if(tint)for(int k=0;k<4;k++)I.tint[k]=tint[k];const Proto&P=T.protos[proto];
    for(auto&l:P.lights){Light q;q.p=x.pt(l.p);q.dir=norm(x.vec(l.dir));q.col=l.col;q.rad=l.rad;q.hemi=l.hemi;q.s=s;q.seed=hf((uint32_t)(seed*1e6f)+7*(uint32_t)(&l-&P.lights[0]));q.type=type;T.lights.push_back(q);}
    float k=len(x.X);for(size_t i=0;i<P.bulbs.size();i++){auto&b=P.bulbs[i];T.bulbs.push_back({x.pt(b.p),b.col,b.r*k,s,hf((uint32_t)(seed*1e6f)+31*i),type});}
    T.insts.push_back(I);return T.insts.back();}
  int cap(B&&b){return T.addProto(std::move(b));}
  // outward facing frame on the ledge
  Xf spot(float u,float o,float h,bool outward=true,float yaw=0,float sc=1){V3 r=hrad(u);return Frame(hp(u,o,h),outward?r:-r)*Ry(yaw)*Sc(sc);}

  static float ledgeH(float u,float o,float W,V3 p){float n=vnoise(p*0.33f),n2=vnoise(p*1.05f);float h=0.06f+0.34f*n+0.10f*n2;float tw=(u>-0.05f)?1-smooth(1.10f,1.75f,fabsf(o-TRK)):0;h=mix(h,-0.05f+0.03f*n2,tw);
    if(W>11&&u>0.0f){float st=smooth(5.0f,5.7f,o)*(1-smooth(W-9.4f,W-8.2f,o));h=mix(h,0.02f+0.05f*n2,st);}h+=0.22f*(1-smooth(0.2f,1.4f,o))*(0.5f+n);h+=0.9f*smooth(W-1.6f,W+0.4f,o);return h;}
  void ledge(float u0,float u1){B b,k;int nu=(int)((u1-u0)*TAU*hR(u0)/0.55f);static const float prof[][2]={{0.75f,0},{0.4f,0},{0.1f,0},{-0.15f,-0.10f},{-0.32f,-0.30f},{-0.38f,-0.60f},{-0.28f,-0.95f},{0.05f,-1.15f}};
    int NI=34;int nv=NI+7;vector<V3> P((nu+1)*(nv+1)),N(P.size());vector<float> O(nv+1);
    for(int i=0;i<=nu;i++){float u=mix(u0,u1,(float)i/nu);float W=hW(u);for(int j=0;j<=nv;j++){float o,dh=0;if(j<=NI)o=mix(W+0.6f,0.75f,(float)j/NI);else{o=prof[j-NI][0];dh=prof[j-NI][1];}V3 q=hp(u,o);if(o<0.1f&&j>NI){o+=0.16f*(vnoise({q.x*0.8f,3,q.z*0.8f})-0.5f)*2;}float h=ledgeH(u,max(o,0.f),W,q);P[i*(nv+1)+j]=hp(u,o,h*(dh<-0.5f?0.3f:1.f)+dh*(1+0.5f*vnoise({q.x*0.6f,7,q.z*0.6f})));}}
    for(int i=0;i<nu;i++)for(int j=0;j<nv;j++){int a=i*(nv+1)+j;V3 n=cross(P[a+nv+2]-P[a],P[a+1]-P[a+nv+1]);if(n.y<0&&j<NI)n=-n;N[a]+=n;N[a+1]+=n;N[a+nv+1]+=n;N[a+nv+2]+=n;}
    for(size_t i=0;i<P.size();i++)b.vtx(P[i],norm(N[i]));
    for(int i=0;i<nu;i++){float u=mix(u0,u1,(i+0.5f)/nu);float W=hW(u);for(int j=0;j<nv;j++){uint32_t a=i*(nv+1)+j;float o=j<NI?mix(W+0.6f,0.75f,(j+0.5f)/NI):0;int m=M_SNOW;if(u>-0.03f&&j<NI){if(fabsf(o-TRK)<1.35f)m=M_PATH;if(W>11&&o>5.5f&&o<W-8.8f)m=M_PATH;}b.m.idx.insert(b.m.idx.end(),{a,a+1,a+(uint32_t)nv+2,a,a+(uint32_t)nv+2,a+(uint32_t)nv+1});b.m.mat.push_back(m);b.m.mat.push_back(m);}}
    int id=cap(std::move(b));add(id,Xf(),0,0.5f);
    int n2=nu/3+1;k.grid(n2,6,[&](float a,float v){float u=mix(u0,u1,a);return hp(u,mix(0.05f,hW(u)+1.2f,v),-1.12f);},M_DECK);
    k.grid(n2,8,[&](float a,float v){float u=mix(u0,u1,a);float top=min(hy(u+1)-1.1f,YTOP+4)-hy(u);float r0=hR(u)-hW(u)-0.8f,r1=min(r0,hR(u+1)-hW(u+1)*0.55f);float r=mix(r0,max(r1,1.5f),v);V3 d=hrad(u);return V3{d.x*r,hy(u)-1.2f+(top+1.2f)*v,d.z*r};},M_BARK);
    id=cap(std::move(k));add(id,Xf(),0,0.5f);}
  bool nearTrack(V3 p,float d){for(float s=-60;s<2;s+=2){V3 q=path.at(s);if(fabsf(q.y-p.y)<9&&len(V3{q.x-p.x,0,q.z-p.z})<d)return true;}return false;}

  void build(){
    path.build();Rnd R(2024);
    HouseSpec hs[10]={{5.6f,6.2f,5.2f,2,0.92f,1,false,true,false,false,11},{5.4f,6.4f,7.8f,3,0.98f,2,false,true,false,false,12},{7.6f,5.8f,5.0f,2,0.80f,0,true,true,false,true,13},{6.4f,6.2f,5.8f,2,0.90f,0,false,false,true,false,14},{5.8f,6.2f,8.2f,3,0.95f,1,false,false,true,false,15},
      {5.6f,5.0f,3.1f,1,0.95f,0,false,true,false,false,16},{6.6f,4.8f,3.1f,1,0.92f,1,true,true,false,true,17},{4.2f,3.6f,2.7f,1,0.95f,0,false,false,false,false,18},{3.8f,3.4f,2.7f,1,0.95f,1,false,false,false,false,19},{6.2f,6.0f,5.4f,2,0.86f,2,true,false,true,true,20}};
    const bool fine=B::fine;B::fine=false; // houses, branches and small baubles are copied by the thousand and never fill the frame
    for(int i=0;i<10;i++){B b=makeHouse(hs[i]);pHouse[i]=cap(hs[i].style?plaster(std::move(b)):std::move(b));}
    B::fine=fine;pChurch=cap(makeChurch(31));pStation=cap(makeStation(32));for(int i=0;i<3;i++)pStall[i]=cap(makeStall(40+i,i));pLamp=cap(makeLamp());
    B::fine=false;for(int i=0;i<5;i++)pBoughL[i]=cap(makeBough(50+i,9.0f,0.26f,30,0.62f,0.80f,0.30f,fine?16:10));for(int i=0;i<4;i++)pBoughM[i]=cap(makeBough(60+i,4.6f,0.24f,20,0.42f,0.42f,0.36f,fine?16:10));
    for(int i=0;i<5;i++)pBoughTop[i]=fine?cap(makeBough(50+i,9.0f,0.26f,30,0.62f,0.80f,0.30f,36)):pBoughL[i]; // the crown is seen from close by in shot 17
    for(int i=0;i<4;i++)pPine[i]=cap(makePine(70+i,4.0f+1.3f*i,false));for(int i=0;i<3;i++)pPineLit[i]=cap(makePine(80+i,2.6f+1.5f*i,true));
    pBall=cap(makeBaubleHome(92,1.0f,1.3f,false));B::fine=fine;pHome[0]=cap(makeBaubleHome(90,2.5f,2.2f,true));pHome[1]=cap(makeBaubleHome(91,2.2f,4.0f,true));pStar=cap(makeStarTop());
    for(int i=0;i<6;i++)pBody[i]=cap(makePersonBody(100+i,i));pLeg=cap(makeLeg());pArm=cap(makeArm());pSnowman=cap(makeSnowman());for(int i=0;i<3;i++)pGifts[i]=cap(makeGifts(110+i));pBench=cap(makeBench());for(int i=0;i<2;i++){pBarrel[i]=cap(makeBarrel(200+i));pHeap[i]=cap(makeSnowHeap(210+i));}pPost=cap(makeFencePost());pSleeper=cap(makeSleeper());pBeam=cap(makeUnderBeam());
    pLoco=cap(makeLoco());pTender=cap(makeTender());pEmber=cap(makeEmberCar());pCoach[0]=cap(makeCoach(0));pCoach[1]=cap(makeCoach(1));pBay=cap(makeViaductBay());pAxle[0]=cap(makeAxle(0.56f,0.78f,10));pAxle[1]=cap(makeAxle(0.36f,0.70f,8));pAxle[2]=cap(makeAxle(0.40f,0.74f,8));pAxle[3]=cap(makeAxle(0.38f,0.74f,8));pRod=cap(makeSideRod());pMain=cap(makeMainRod());pSleigh=cap(makeSleigh());pDeer=cap(makeReindeer());
    pKid=cap(makeKid());pCord=cap(makeCord());pStarSnow=cap(makeStarSnow());pAttic=cap(makeAttic());pHandLamp=cap(makeHandLamp());pFlame=cap(makeFlame());pMaster=cap(makeStationmaster());pHero=cap(makeHeroHome());pPond=cap(makePond());pLeaf=cap(makeDoorLeaf());
    B::fine=false;{B b;auto rad=[](float y){return 62*powf(max(0.f,1-y/178.f),0.92f)+1.0f;};b.grid(64,16,[&](float u,float v){float a=u*TAU,y=-20+196*v;float r=rad(max(y,0.f))*0.80f;return V3{r*cosf(a),y,r*sinf(a)};},M_FARTREE,true);
      vector<B> bs;for(int i=0;i<5;i++)bs.push_back(makeBough(300+i,1.0f,0.30f,10,0.17f,0.85f,0.46f,5,5));Rnd r(310);
      for(int k=0;k<15;k++){float y=-8+184*powf(k/15.f,0.94f);float R0=rad(max(0.f,y));float L=clampf(R0*0.55f,3.0f,23);int n=max(9,(int)(TAU*R0*0.80f/(L*0.40f)));for(int i=0;i<n;i++){float a=TAU*(i+r.r(-.25f,.25f))/n+k;float an=r.r(0.42f,0.72f);V3 d{cosf(a),0,sinf(a)};V3 p=d*(R0*0.62f);p.y=y+7+r.r(-1.5f,1.5f);Xf f=Frame(p,norm(d*cosf(an)-V3{0,sinf(an),0}))*Sc(L*r.r(0.9f,1.15f));const B&q=bs[r.i(5)];uint32_t b0=b.m.p.size();for(size_t j=0;j<q.m.p.size();j++){b.m.p.push_back(f.pt(q.m.p[j]));b.m.n.push_back(f.nrm(q.m.n[j]));}b.m.uv.resize(b.m.p.size()*2,0);for(auto id:q.m.idx)b.m.idx.push_back(id+b0);b.m.mat.insert(b.m.mat.end(),q.m.mat.begin(),q.m.mat.end());}}
      pFar=cap(std::move(b));}B::fine=fine;

    for(float u=UBOT;u<UTOP-0.01f;u+=0.45f)ledge(u,min(UTOP,u+0.45f));
    // top cap
    {B b;b.lathe({{0.1f,YTOP-3},{hR(UTOP)*0.75f,YTOP-3},{hR(UTOP)*0.55f,YTOP+4},{3.0f,YTOP+16},{0.8f,YTOP+23},{0.5f,STARY-8}},24,M_BARK);int id=cap(std::move(b));add(id,Xf(),0,.5f);}
    // ---- foliage: rim boughs in three drooping rows, wall boughs, fairy lights in the needles
    float sEnd=path.smax;
    for(int row=0;row<3;row++){float u=UBOT;int i=0;while(u<9.95f){float r=hR(u);float pit=hPitch(u);float L=hL(u);(void)pit;float step=(row==0?1.05f:1.15f)*(0.35f+0.65f*L/9);Rnd q(hu(i,row+5));
        float ang=row==0?0.20f:row==1?0.56f:0.98f;ang+=q.r(-0.10f,0.10f);float o=row==0?0.55f:row==1?1.0f:1.7f,h=row==0?-0.35f:row==1?-0.85f:-1.25f;if(u>UTOP){o=r*0.55f;h+=1.0f;}V3 p=hp(u,o,h);V3 rd=hrad(u),tg=htan(u);float yaw=q.r(-0.24f,0.24f);V3 d=norm(rd*cosf(yaw)+tg*sinf(yaw));d=norm(d*cosf(ang)-V3{0,sinf(ang),0});float sc=L/9.0f*q.r(0.82f,1.10f)*(row==0?0.86f:1.f);
        V3 mid=p+d*(4.5f*sc);if(!(u<0.03f&&(nearTrack(mid,6.0f)||nearTrack(p+d*9*sc,5.0f)))){Xf f=Frame(p,d)*Rz(q.r(-0.2f,0.2f))*Sc(sc);float s=u>=UTOP?sEnd:path.s(max(u,0.f));add(pBoughL[q.i(5)],f,s,q.f());
          if(row<2)for(int k=0;k<3;k++){float t=0.30f+0.27f*k+q.r(-0.08f,0.08f);V3 lp{q.r(-0.10f,0.10f)*9,-0.26f*9*powf(t,1.7f)+0.42f,t*9};V3 c=FAIRY[q.i(6)];T.bulbs.push_back({f.pt(lp),c*1.55f,0.085f+0.03f*q.f(),STARY-hy(u),q.f(),1});}
          if(row==0&&i%6==0){Light l;l.p=f.pt({0,0.35f,5.2f});l.dir={0,1,0};l.col=FAIRY[(i/6)%6]*V3{1.0f,1.0f,1.0f}*3.4f*(0.4f+0.6f*sc)+WARM2*5.0f;l.rad=9*(0.5f+0.5f*sc);l.hemi=0;l.s=STARY-hy(u);l.seed=q.f();l.type=1;T.lights.push_back(l);}}
        u+=step/(TAU*max(2.f,r+L*0.35f));i++;}}
    for(int i=0;;i++){static float u=UBOT;float r=hR(u)-hW(u);if(u>7.9f)break;Rnd q(hu(i,77));float gap=(u<7?hPitch(u):14.f)-1.5f;float r1=hR(u+1)-hW(u+1)*0.55f;float hs0=u>0.0f?2.2f:0.2f;for(float h=hs0+q.r(0,1.5f);h<gap;h+=q.r(1.7f,2.5f)){float v=h/gap;V3 rd=hrad(u+q.r(-.002f,.002f));float rr=mix(r-0.6f,min(r-0.6f,max(1.5f,r1)),v)+0.1f;V3 p=rd*rr;p.y=hy(u)+h;float a=1.02f+q.r(-0.15f,0.15f);V3 tg=htan(u);V3 d=norm(rd*cosf(a)+tg*q.r(-0.3f,0.3f)-V3{0,sinf(a),0});add(pBoughM[q.i(4)],Frame(p,d,rd)*Sc(q.r(0.8f,1.1f)),0,q.f());}
      u+=1.75f/(TAU*max(4.f,r));}
    for(int i=0;;i++){static float u=0.0f;if(u>7.0f)break;Rnd q(hu(i,78));float W=hW(u);V3 rd=hrad(u);float o=q.r(1.5f,min(W*0.8f,9.f));float a=q.r(0.9f,1.35f);add(pBoughM[q.i(4)],Frame(hp(u,o,-1.1f),norm(rd*cosf(a)*(o>5&&q.f()<0.5f?-1.f:1.f)-V3{0,sinf(a),0}),rd)*Sc(q.r(0.55f,0.8f)),0,q.f());u+=1.5f/(TAU*hR(u));}
    {Rnd q(515);for(int i=0;i<900;i++){float t=powf((i+q.f())/900,0.85f);float y=YTOP+0.5f+t*24.5f;float r=mix(hR(UTOP)*0.70f,0.6f,powf(t,0.8f));float L=mix(6.2f,1.5f,t);float a=i*2.399963f;V3 d{cosf(a),0,sinf(a)};float an=q.r(0.45f,0.85f);V3 p=d*(r*0.8f);p.y=y+1;Xf f=Frame(p,norm(d*cosf(an)-V3{0,sinf(an),0}))*Sc(L/9*q.r(0.85f,1.15f));add(pBoughTop[q.i(5)],f,sEnd,q.f());for(int k=0;k<2;k++){float z=0.45f+0.4f*k+q.r(-0.1f,0.1f);T.bulbs.push_back({f.pt({q.r(-0.8f,0.8f),-0.26f*9*powf(z,1.7f)+0.5f,z*9}),FAIRY[q.i(6)]*1.55f,0.085f,STARY-y,q.f(),1});}}}
    // radial beams under the deck
    for(float u=0;u<7.2f;u+=3.2f/(TAU*hR(u))){float W=hW(u);V3 a=hp(u,0.6f,-1.32f),b=hp(u,W,-1.32f);Xf f=Frame((a+b)*0.5f,norm(b-a));f.Z=f.Z*(len(b-a));add(pBeam,f,0,.3f);}
    // ---- railway
    for(float s=-900;s<path.smax;s+=0.72f){V3 p=path.at(s);add(pSleeper,Frame(p+V3{0,s<0?0.02f:-0.02f,0},path.tan(s)),0,hf((int)(s*10)+90000));}
    for(int side=-1;side<=1;side+=2){for(float a=-900;a<path.smax;a+=120){B b;vector<V3> P;for(float s=a;s<=min(a+120.f,path.smax-0.5f);s+=0.9f){V3 t=path.tan(s);V3 x=norm(cross({0,1,0},t));P.push_back(path.at(s)+x*(0.72f*side)+V3{0,0.115f,0});}if(P.size()>2){b.tube(P,0.052f,6,M_RAIL);add(cap(std::move(b)),Xf(),0,.5f);}}}
    for(float s=-900;s<-6;s+=16){V3 p=path.at(s);add(pBay,Frame(p-V3{0,0.06f,0},path.tan(s)),0,.5f);{V3 x=norm(cross({0,1,0},path.tan(s)));Xf f=Frame(p+x*1.75f+V3{0,0.55f,0},path.tan(s))*Sc(0.72f);add(pLamp,f,s,hf((int)-s));}}
    // ---- the village
    static const uint32_t wall[10]={0xF6DFB2,0xBE1E26,0xF0AE2E,0x2B7DB8,0x5BAE7E,0xF8F1E4,0xDA6638,0xE07A86,0x1A7C76,0xF0CB80};static const uint32_t roof[5]={0x6B2B25,0x3B4252,0x5A3A2A,0x7A3B2E,0x2F4A4A};static const uint32_t door[6]={0xC2182A,0x0F7A4A,0x1D52A8,0xE59A1E,0x8A1645,0x1C8792};
    auto tints=[&](Rnd&q,V3*t,int last)->int{int w;do w=q.i(10);while(w==last);t[0]=hex(wall[w]);t[1]=(w==5||w==0)?hex(0xB3262A)*0.9f:hex(0xF7F1E4);if(w==9||w==2)t[1]=hex(0xFAF5EA);t[2]=hex(roof[q.i(5)]);t[3]=hex(door[q.i(6)]);return w;};
    float u=0.018f;int last=-1,lastH=-1;Rnd q(99);bool church=false,station=false;
    while(u<7.45f){float W=hW(u);int h;bool big=W>15,med=W>11.5f;V3 t[4];last=tints(q,t,last);float s=path.s(u);float sc=1;
      if(!station&&u>0.045f){station=true;t[0]=hex(0xB3262A);t[1]=hex(0xF7F1E4);t[2]=hex(0x3B4252);t[3]=hex(0x1F6B4A);float du=8.2f/(TAU*(hR(u)-10));u+=du;auto x=spot(u,TRK+1.75f+3.55f+2.8f,0.12f);xStation=x;uStation=u;Inst&I=add(pStation,x,s,q.f(),t);for(auto&c:T.protos[pStation].smoke){chimneys.push_back(I.x.pt(c));chimS.push_back(s);}u+=du;continue;}
      if(!church&&u>0.52f){church=true;t[0]=hex(0xF6F1E7);t[1]=hex(0xF7F1E4);t[2]=hex(0x3B4252);t[3]=hex(0xB3202A);float du=4.6f/(TAU*(hR(u)-14));u+=du;uChurch=u;xChurch=spot(u-0.5f/(TAU*(hR(u)-14)),W-7.4f,0.10f)*Ry(PI/4);for(int k=0;k<4;k++)churchTint[k]=t[k];add(pChurch,xChurch,s,q.f(),t);u+=du;continue;}
      if(big){static const int c[7]={0,1,2,3,4,9,0};do h=c[q.i(7)];while(h==lastH);}else if(med){static const int c[5]={5,6,0,5,2};do h=c[q.i(5)];while(h==lastH);}else if(W>9.2f){h=q.f()<0.5f?7:8;if(q.f()<0.3f)h=5;}else {h=q.f()<0.5f?7:8;sc=clampf((W-4.9f)/3.9f,0.55f,0.9f);}
      lastH=h;static const float ww[10]={5.6f,5.4f,7.6f,6.4f,5.8f,5.6f,6.6f,4.2f,3.8f,6.2f},dd[10]={6.2f,6.4f,5.8f,6.2f,6.2f,5.0f,4.8f,3.6f,3.4f,6.0f};float w=(ww[h]+1.2f)*sc,d=dd[h]*sc;float gap=q.r(0.5f,W<9?7.f:u<0.36f?0.9f:2.8f);float rb=max(3.f,hR(u)-W+1.0f);float du=(w*0.5f)/(TAU*rb);u+=du;
      const bool skip=fabsf(u-UPLAZA)<0.115f;Xf hx=spot(u,W-1.0f-d*0.5f,0.10f,true,q.r(-0.05f,0.05f),sc);float hsd=q.f();if(!skip)add(pHouse[h],hx,path.s(u),hsd,t);for(auto&c:T.protos[pHouse[h]].smoke)if(q.f()<0.6f&&!skip){chimneys.push_back(hx.pt(c));chimS.push_back(path.s(u));}
      if(q.f()<0.5f&&W>10)add(pGifts[q.i(3)],spot(u+du*0.55f,W-1.0f-d-0.9f,0.12f,true,q.r(-1,1),0.85f),s,q.f());
      u+=du;if(gap>1.3f){add(pPine[q.i(3)],spot(u+gap*0.5f/(TAU*rb),W-q.r(1.5f,2.6f),0.0f,true,q.r(0,6),clampf(gap/3.2f,0.45f,0.95f)),0,q.f());}u+=gap/(TAU*rb);}
    // the skating pond, one stop before the church
    uPond=uChurch-13.6f/(TAU*(hR(uChurch)-9.4f));{V3 p=hp(uPond,9.35f,0.52f);xPond=Frame(p,hrad(uPond));add(pPond,xPond,path.s(uPond),0.5f);}
    auto onPond=[&](float s,float o){return fabsf(s-path.s(uPond))<9.6f&&o>4.6f;};
    // lamps, posts, garland along the rim
    for(float s=6;s<path.smax-4;s+=9.5f){float uu=path.u(s);if(hW(uu)<5.5f)break;if(onPond(s,5.05f))continue;add(pLamp,spot(uu,5.05f,0.05f,true,PI/2),s,hf((int)s+3000));}
    {float s=1;int i=0;V3 pr;bool have=false;while(s<path.smax-1){float uu=path.u(s);V3 p=hp(uu,0.45f,0.10f+0.15f);add(pPost,Frame(p,hrad(uu)),0,.5f);V3 top=p+V3{0,0.92f,0};if(have){for(int k=0;k<5;k++){float t=(k+0.5f)/5;V3 b=mix(pr,top,t)-V3{0,0.26f*4*t*(1-t),0};T.bulbs.push_back({b,WARM2*1.25f,0.055f,s,hf(i*5+k),0});}if(i%2==0){Light l;l.p=mix(pr,top,0.5f)+V3{0,-0.1f,0}+hrad(uu)*0.35f;l.dir={0,1,0};l.col=WARM*2.6f;l.rad=6.5f;l.hemi=0;l.s=s;l.seed=hf(i+900);l.type=0;T.lights.push_back(l);}}pr=top;have=true;s+=2.45f;i++;}
      B b;V3 a;bool h2=false;for(float s2=1;s2<path.smax-1;s2+=2.45f){float uu=path.u(s2);V3 top=hp(uu,0.45f,0.10f+0.15f+0.92f);if(h2){vector<V3> P;for(int k=0;k<=5;k++){float t=k/5.f;P.push_back(mix(a,top,t)-V3{0,0.26f*4*t*(1-t)-0.03f,0});}b.tube(P,0.022f,4,M_WOOD);}a=top;h2=true;}add(cap(std::move(b)),Xf(),0,.5f);}
    // outer-edge decorated pines, benches, snowmen
    for(float s=22;s<path.smax-20;){float uu=path.u(s);Rnd k(hu((int)s,5));float W=hW(uu);if(k.f()<0.45f&&W>8&&!(uu>0.10f&&uu<0.40f))add(pPineLit[k.i(W>12?2:1)],spot(uu,0.95f,0.05f,true,k.r(0,6),0.85f),s,k.f());else if(onPond(s,6.f)){}else if(W>11&&k.f()<0.5f)add(pSnowman,spot(uu,W>14?6.0f:5.6f,0.05f,false,k.r(-0.6f,0.6f),0.9f),s,k.f());else if(W>11)add(pBench,spot(uu,5.9f,0.05f,true,PI,1),s,k.f());s+=k.r(9,17);}
    // ---- the market street (u 0.115..0.36)
    {int i=0;for(float uu=0.125f;uu<0.36f;uu+=4.3f/(TAU*(hR(uu)-7)),i++){Rnd k(hu(i,500));V3 t[4]={i%3==0?hex(0xC4172A):i%3==1?hex(0x0F7A4A):hex(0xC4172A),hex(0xF7F1E4),hex(0x6B2B25),hex(0x27518C)};add(pStall[i%3],spot(uu,6.75f,0.04f,false,k.r(-0.05f,0.05f)),path.s(uu),k.f(),t);float g=2.15f/(TAU*(hR(uu)-7));int z=k.i(4);if(z==0)add(pPineLit[0],spot(uu+g,7.3f,0.02f,true,k.r(0,6),0.72f),path.s(uu),k.f());else if(z==1)add(pBarrel[k.i(2)],spot(uu+g,7.2f,0.03f,true,k.r(0,6),1.0f),0,k.f());else add(pHeap[k.i(2)],spot(uu+g,7.2f,0.0f,true,k.r(0,6),0.62f),0,k.f());
        float W=hW(uu);if(k.f()<0.55f)add(pHeap[k.i(2)],spot(uu+g*0.4f,W-8.35f,-0.02f,true,k.r(-0.3f,0.3f),k.r(0.55f,0.9f)),0,k.f());if(k.f()<0.35f)add(pBarrel[k.i(2)],spot(uu+g*1.3f,W-8.5f,0.03f,true,k.r(0,6),0.95f),0,k.f());}
      // strings of bulbs, zig-zag across the lane
      int n=0;for(float uu=0.115f;uu<0.365f;uu+=2.9f/(TAU*(hR(uu)-8)),n++){float W=hW(uu);float du=2.9f/(TAU*(hR(uu)-8));V3 a=hp(uu,5.55f,4.7f),b=hp(uu+du*(n&1?1.f:0.6f),W-7.6f,5.1f);B w;vector<V3> P;int m=22;for(int k=0;k<=m;k++){float t=(float)k/m;V3 p=mix(a,b,t)-V3{0,0.75f*4*t*(1-t),0};P.push_back(p);if(k>0&&k<m)T.bulbs.push_back({p-V3{0,0.07f,0},FAIRY[(k+n)%6]*1.5f,0.062f,path.s(uu),hf(n*31+k),0});}w.tube(P,0.012f,4,M_BLACK);if(n%2==0)w.cyl(hp(uu,5.55f,0),a+V3{0,0.15f,0},0.05f,0.04f,8,M_IRON);add(cap(std::move(w)),Xf(),0,.5f);
        for(int k=0;k<2;k++){Light l;l.p=mix(a,b,k?0.72f:0.3f)-V3{0,0.9f,0};l.dir={0,-1,0};l.col=WARM2*3.6f+FAIRY[(n+k*2)%6]*1.4f;l.rad=8;l.hemi=0.2f;l.s=path.s(uu);l.seed=hf(n*2+k+50);l.type=0;T.lights.push_back(l);}}
      static const uint32_t coat[9]={0xB3202A,0x27518C,0x1F6B4A,0xD9952B,0x7A1F3D,0xE8DCC4,0x3B4252,0xC96F4A,0x5B4A8A};static const uint32_t scarf[6]={0xF1EDE6,0xE9B44C,0xB3202A,0x2E7D83,0x1F6B4A,0xD98C8C};
      for(int j=0;j<74;j++){Rnd k(hu(j,600));Walker w;w.u=k.r(0.075f,0.42f);float W=hW(w.u);w.o=k.r(8.6f,W-7.9f);w.dir=k.f()<0.5f?-1:1;w.speed=k.r(0.7f,1.15f);w.phase=k.r(0,6);w.seed=k.f();w.body=k.i(6);w.scale=k.f()<0.22f?k.r(0.62f,0.74f):k.r(0.94f,1.08f);w.still=k.f()<0.32f;w.face=k.r(0,TAU);if(fabsf(w.o-10.9f)<1.5f)w.o=w.o<10.9f?k.r(8.7f,9.5f):k.r(12.3f,12.9f);if(w.still)w.o=k.f()<0.6f?k.r(8.4f,8.9f):k.r(W-8.4f,W-7.8f);w.tint[0]=hex(coat[k.i(9)]);w.tint[1]=hex(scarf[k.i(6)]);w.tint[2]=hex(coat[k.i(9)]);w.tint[3]=hex(k.f()<0.5f?0x2A2F3A:0x4A3428);walkers.push_back(w);}}
    // ---- hanging homes and baubles
    static const V3 ball[6]={hex(0xDC1420),hex(0xF0A61E),hex(0x0C9E58),hex(0x1F5AD8),hex(0xDA541E),hex(0xC9D3E0)};
    {int i=0;for(float s=30;s<path.smax-20;i++){Rnd k(hu(i,700));float uu=path.u(s);float sc=clampf(hPitch(uu)/23.2f,0.45f,1.f);float L=hL(uu);V3 rd=hrad(uu);V3 p=hp(uu,-(L*0.52f),-0.30f-L*0.30f);V3 t[4]={ball[i%4],v3(1),v3(1),hex(door[k.i(6)])};add(pHome[i&1],Frame(p,rd)*Ry(k.r(-0.5f,0.5f))*Sc(sc*k.r(0.85f,1.0f)),s,k.f(),t);s+=k.r(17,27);}
      i=0;for(float s=8;s<path.smax;i++){Rnd k(hu(i,800));float uu=path.u(s);float L=hL(uu);float f=k.r(0.42f,0.80f);V3 p=hp(uu,-(L*f),-0.25f-L*(0.18f+0.36f*f));V3 t[4]={ball[k.i(6)],v3(1),v3(1),v3(1)};add(pBall,Frame(p,hrad(uu))*Ry(k.r(0,6))*Sc(k.r(0.65f,1.15f)*(0.5f+0.5f*L/9.6f)),s,k.f(),t);s+=k.r(3.2f,6.5f);}}
    // star
    starInst=T.insts.size();add(pStar,Tr(0,STARY,0),sEnd,.5f,nullptr,3);
    // ---- a small wood on the bare terrace where the viaduct meets the tree
    {Rnd k(9191);vector<std::pair<V3,float>> wood;for(int i=0;i<900&&wood.size()<96;i++){float uu=-0.015f-0.46f*powf(k.f(),1.2f),W=hW(uu);int size=k.i(4);float sc=k.r(0.62f,1.05f);V3 p=hp(uu,k.r(1.6f,W-1.5f));float rad=(0.95f+0.32f*size)*sc;bool ok=!nearTrack(p,4.2f+rad);for(auto&q:wood)if(len(q.first-p)<(q.second+rad)*0.92f){ok=false;break;}if(!ok)continue;wood.push_back({p,rad});add(pPine[size],Tr(p-V3{0,0.12f,0})*Ry(k.r(0,TAU))*Sc(sc),0,k.f());}}
    // ---- the forest of other trees beyond the clouds
    {Rnd k(4242);int tries=0;while(far.size()<84&&tries++<6000){float a=k.r(0,TAU);float d=430+3300*powf(k.f(),1.45f);V3 p{cosf(a)*d,k.r(-62,-30),sinf(a)*d};bool ok=true;for(auto&f:far)if(len(f.p-p)<150+0.10f*d)ok=false;for(float s=-1200;s<0;s+=20)if(len(V3{path.at(s).x-p.x,0,path.at(s).z-p.z})<110)ok=false;for(V3 c:{V3{548,0,196},V3{402,0,118},V3{605,0,207},V3{420,0,190}})if(len(V3{p.x-c.x,0,p.z-c.z})<250)ok=false;if(!ok)continue;float sc=k.r(0.62f,1.12f);FarTree f{p,sc,k.f(),0,(int)T.insts.size()};Inst I;I.proto=pFar;I.x=I.prev=Tr(p)*Ry(k.r(0,6))*Sc(sc);I.seed=f.seed;I.kind=5;int fi=far.size();
        T.insts.push_back(I);int nb=340;for(int j=0;j<nb;j++){float t=(j+k.f())/nb;float y=178*(1-powf(1-t,1.35f));float r=62*powf(1-y/178,0.92f)*1.0f+2.0f;float an=j*2.399963f;T.bulbs.push_back({I.x.pt({r*cosf(an),y-2,r*sinf(an)}),FAIRY[j%6]*2.0f,0.30f,(float)fi,k.f(),2});}
        T.bulbs.push_back({I.x.pt({0,181,0}),WARM2*22.f,1.9f*sc,(float)fi,0,2});far.push_back(f);}}
    T.nStatic=T.insts.size();T.buildProtos();T.buildGrid();size_t tr=0;for(auto&I:T.insts)tr+=T.protos[I.proto].m.idx.size()/3;size_t ut=0;for(auto&p:T.protos)ut+=p.m.idx.size()/3;
    printf("instances %zu, prototypes %zu, unique tris %zu, instanced tris %.1fM, bulbs %zu, track %.0fm\n",T.insts.size(),T.protos.size(),ut,tr/1e6,T.bulbs.size(),path.smax);
  }
};
