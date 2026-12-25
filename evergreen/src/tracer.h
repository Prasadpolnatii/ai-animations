// EVERGREEN - hybrid path tracer: Embree rays, clustered exact many-light sum with sampled visibility, 1-bounce GI, OIDN
#pragma once
#include "sets.h"
#include <embree4/rtcore.h>
#include <OpenImageDenoise/oidn.hpp>
#include <chrono>
static double now(){return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count();}

struct Proto{Mesh m;vector<Bulb> bulbs;vector<LightP> lights;vector<V3> smoke;RTCScene sc=nullptr;};
struct Inst{int proto;Xf x,prev;V3 tint[4]{{1,1,1},{1,1,1},{1,1,1},{1,1,1}};float lit=0;float seed=0;float s=0;int kind=0;unsigned geom=0;}; // s: arc position for ignition
struct Light{V3 p,dir,col;float rad,hemi,s,seed;int type;float on=0;};      // type 0: ember wave, 1: star wave
struct WBulb{V3 p,col;float r,s,seed;int type;};

struct Env{V3 moonDir=norm({-0.55f,0.42f,-0.72f});V3 moonCol{0.300f,0.365f,0.485f};float duskAz=2.4f;float dusk=1;float aurora=0;float time=0;float ember=1;float starOn=0;float amb=1;float moonSize=0.034f;float cloudGlow=1;float auAz=0,auNear=1,leaf=1;float storm=0;V3 wind;};

struct Cam{V3 p,f,r,u;float th;float asp=16/9.f;float focus=30,ap=0;
  void look(V3 pos,V3 tgt,float fovDeg,float roll=0){p=pos;f=norm(tgt-pos);r=norm(cross(f,V3{0,1,0}));u=cross(r,f);if(roll!=0){V3 r2=r*cosf(roll)+u*sinf(roll);u=u*cosf(roll)-r*sinf(roll);r=r2;}th=tanf(fovDeg*PI/360);}
  V3 dir(float sx,float sy)const{return norm(f+r*(sx*th*asp)+u*(sy*th));}             // sx,sy in [-1,1]
  bool proj(V3 q,float W,float H,float&x,float&y,float&z)const{V3 d=q-p;z=dot(d,f);if(z<0.05f)return false;x=(dot(d,r)/(z*th*asp)*0.5f+0.5f)*W;y=(0.5f-dot(d,u)/(z*th)*0.5f)*H;return true;}};

// ---- 3D cloud noise (tiling) ----
struct Noise3{static constexpr int N=96;vector<float> d;
  static float worley(V3 p,int per){V3 c{floorf(p.x),floorf(p.y),floorf(p.z)};float m=9;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){int x=(int)c.x+i,y=(int)c.y+j,z=(int)c.z+k;uint32_t h=hu(((x%per+per)%per)+97*((y%per+per)%per),(z%per+per)%per+per*131);V3 q{x+hf(h),y+hf(h+1),z+hf(h+2)};V3 e=q-p;m=min(m,dot(e,e));}return 1-min(1.f,sqrtf(m));}
  static float perl(V3 p,int per){auto h=[&](int x,int y,int z){return hf(((x%per+per)%per)*7+13*((y%per+per)%per),((z%per+per)%per)+per*77);};int ix=floorf(p.x),iy=floorf(p.y),iz=floorf(p.z);float x=p.x-ix,y=p.y-iy,z=p.z-iz;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);
    return mix(mix(mix(h(ix,iy,iz),h(ix+1,iy,iz),x),mix(h(ix,iy+1,iz),h(ix+1,iy+1,iz),x),y),mix(mix(h(ix,iy,iz+1),h(ix+1,iy,iz+1),x),mix(h(ix,iy+1,iz+1),h(ix+1,iy+1,iz+1),x),y),z);}
  void build(){d.resize(N*N*N);parfor(N,[&](int k){for(int j=0;j<N;j++)for(int i=0;i<N;i++){V3 p{(float)i/N,(float)j/N,(float)k/N};float w=0.55f*worley(p*5,5)+0.28f*worley(p*11,11)+0.17f*worley(p*23,23);float q=0.6f*perl(p*6,6)+0.4f*perl(p*13,13);d[(k*N+j)*N+i]=sat(w*0.78f+q*0.30f);}});}
  float at(V3 p)const{float x=fract(p.x)*N,y=fract(p.y)*N,z=fract(p.z)*N;int i=(int)x,j=(int)y,k=(int)z;float a=x-i,b=y-j,c=z-k;if(i>=N)i=0;if(j>=N)j=0;if(k>=N)k=0;int i1=i+1==N?0:i+1,j1=j+1==N?0:j+1,k1=k+1==N?0:k+1;
    auto D=[&](int x,int y,int z){return d[(z*N+y)*N+x];};return mix(mix(mix(D(i,j,k),D(i1,j,k),a),mix(D(i,j1,k),D(i1,j1,k),a),b),mix(mix(D(i,j,k1),D(i1,j,k1),a),mix(D(i,j1,k1),D(i1,j1,k1),a),b),c);}
};

constexpr int MAXDYN=64;   // moving lights evaluated exactly at every shading point
struct Surf{V3 p,n,ng,alb,emit,vd;float rough=1,spec=0,metal=0,wrap=0,foliage=0,green=0;int mat=0;};

struct Tracer{
  RTCDevice dev=nullptr;RTCScene top=nullptr;vector<Proto> protos;vector<Inst> insts;vector<Light> lights;vector<WBulb> bulbs;size_t nStatic=0;Env env;Noise3 cn;
  // light grid
  V3 gmin{-96,-34,-96};float gc=4;int gx=48,gy=56,gz=48;vector<uint32_t> cs;vector<uint32_t> ci;vector<float> px,py,pz,dx,dy,dz,hm,ir,cr,cg,cb;vector<Light> dyn;
  int W,H;vector<float> col,alb,nrm;vector<float> depth,alpha,mvx,mvy;vector<uint8_t> matid;vector<V3> out;
  oidn::DeviceRef od;oidn::FilterRef of;
  void init(int w,int h){W=w;H=h;if(!dev){dev=rtcNewDevice("threads=4,tri_accel=bvh8.triangle4");rtcSetDeviceErrorFunction(dev,[](void*,RTCError,const char*s){fprintf(stderr,"embree: %s\n",s);exit(4);},nullptr);cn.build();} // never draw a film with half the world missing
    size_t n=(size_t)W*H;col.assign(n*3,0);alb.assign(n*3,0);nrm.assign(n*3,0);depth.assign(n,0);alpha.assign(n,0);mvx.assign(n,0);mvy.assign(n,0);matid.assign(n,0);out.assign(n,V3{});
    if(!od){od=oidn::newDevice(oidn::DeviceType::CPU);od.commit();}of=od.newFilter("RT");of.setImage("color",col.data(),oidn::Format::Float3,W,H);of.setImage("albedo",alb.data(),oidn::Format::Float3,W,H);of.setImage("normal",nrm.data(),oidn::Format::Float3,W,H);of.setImage("output",out.data(),oidn::Format::Float3,W,H);of.set("hdr",true);of.set("cleanAux",false);of.set("quality",oidn::Quality::High);of.commit();
    const char*e;if(od.getError(e)!=oidn::Error::None)printf("oidn: %s\n",e);}
  int addProto(B&&b){Proto p;p.m=std::move(b.m);p.bulbs=std::move(b.bulbs);p.lights=std::move(b.lights);p.smoke=std::move(b.smoke);protos.push_back(std::move(p));return protos.size()-1;}
  void buildProtos(){for(auto&p:protos)if(!p.sc){p.sc=rtcNewScene(dev);rtcSetSceneBuildQuality(p.sc,RTC_BUILD_QUALITY_HIGH);RTCGeometry g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);
      p.m.p.push_back({});rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,p.m.p.data(),0,sizeof(V3),p.m.p.size()-1);rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,p.m.idx.data(),0,12,p.m.idx.size()/3);
      rtcCommitGeometry(g);rtcAttachGeometry(p.sc,g);rtcReleaseGeometry(g);rtcCommitScene(p.sc);}}
  // Hero tree + village are flattened into one static BVH (geomID = instance index); only the
  // distant trees and moving things stay instanced. top-level instID 0 = static scene, i+1 = insts[i].
  RTCScene stat=nullptr;vector<RTCGeometry> ig;vector<int> pr;
  void bakeStatic(){stat=rtcNewScene(dev);rtcSetSceneBuildQuality(stat,RTC_BUILD_QUALITY_MEDIUM);vector<RTCGeometry> gs(nStatic,nullptr);parfor(nStatic,[&](int i){const Inst&I=insts[i];if(I.kind==5)return;Mesh&m=protos[I.proto].m;size_t nv=m.p.size()-1;RTCGeometry g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);V3*v=(V3*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(V3),nv);for(size_t k=0;k<nv;k++)v[k]=I.x.pt(m.p[k]);
      rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,m.idx.data(),0,12,m.idx.size()/3);rtcCommitGeometry(g);gs[i]=g;},64);
    for(size_t i=0;i<nStatic;i++)if(gs[i]){rtcAttachGeometryByID(stat,gs[i],i);rtcReleaseGeometry(gs[i]);}rtcCommitScene(stat);}
  void commit(){
    if(!top){bakeStatic();top=rtcNewScene(dev);rtcSetSceneFlags(top,RTC_SCENE_FLAG_DYNAMIC);rtcSetSceneBuildQuality(top,RTC_BUILD_QUALITY_MEDIUM);RTCGeometry g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_INSTANCE);rtcSetGeometryInstancedScene(g,stat);float m[12]={1,0,0,0,1,0,0,0,1,0,0,0};rtcSetGeometryTransform(g,0,RTC_FORMAT_FLOAT3X4_COLUMN_MAJOR,m);rtcCommitGeometry(g);rtcAttachGeometryByID(top,g,0);rtcReleaseGeometry(g);}
    for(size_t i=0;i<max(insts.size(),ig.size());i++){
      if(i>=ig.size()){ig.push_back(nullptr);pr.push_back(-1);}
      if(i<nStatic&&(insts[i].kind!=5||ig[i]))continue;
      if(!ig[i]){ig[i]=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_INSTANCE);rtcAttachGeometryByID(top,ig[i],i+1);}
      if(i>=insts.size()){rtcDisableGeometry(ig[i]);rtcCommitGeometry(ig[i]);continue;}
      Inst&I=insts[i];if(pr[i]!=I.proto){rtcSetGeometryInstancedScene(ig[i],protos[I.proto].sc);pr[i]=I.proto;}
      float m[12]={I.x.X.x,I.x.X.y,I.x.X.z,I.x.Y.x,I.x.Y.y,I.x.Y.z,I.x.Z.x,I.x.Z.y,I.x.Z.z,I.x.T.x,I.x.T.y,I.x.T.z};rtcSetGeometryTransform(ig[i],0,RTC_FORMAT_FLOAT3X4_COLUMN_MAJOR,m);rtcEnableGeometry(ig[i]);rtcCommitGeometry(ig[i]);}
    rtcCommitScene(top);}
  static uint32_t instOf(const RTCRayHit&rh){return rh.hit.instID[0]==0?rh.hit.geomID:rh.hit.instID[0]-1;}
  void buildGrid(){vector<vector<uint32_t>> c((size_t)gx*gy*gz);for(uint32_t i=0;i<lights.size();i++){auto&l=lights[i];int a[3],b[3];float q[3]={l.p.x-gmin.x,l.p.y-gmin.y,l.p.z-gmin.z};int G[3]={gx,gy,gz};for(int k=0;k<3;k++){a[k]=max(0,(int)floorf((q[k]-l.rad)/gc));b[k]=min(G[k]-1,(int)floorf((q[k]+l.rad)/gc));}
      for(int z=a[2];z<=b[2];z++)for(int y=a[1];y<=b[1];y++)for(int x=a[0];x<=b[0];x++){V3 lo=gmin+V3{(float)x,(float)y,(float)z}*gc;V3 cp=vmin(vmax(l.p,lo),lo+v3(gc));if(len(cp-l.p)<l.rad)c[((size_t)z*gy+y)*gx+x].push_back(i);}}
    cs.assign(c.size()+1,0);for(size_t i=0;i<c.size();i++){cs[i+1]=cs[i]+c[i].size();}size_t n=cs.back();ci.resize(n);for(auto*v:{&px,&py,&pz,&dx,&dy,&dz,&hm,&ir,&cr,&cg,&cb})v->assign(n,0);
    size_t k=0,mxl=0;for(auto&v:c){mxl=max(mxl,v.size());for(auto i:v){auto&l=lights[i];ci[k]=i;px[k]=l.p.x;py[k]=l.p.y;pz[k]=l.p.z;V3 d=norm(l.dir);dx[k]=d.x;dy[k]=d.y;dz[k]=d.z;hm[k]=l.hemi;ir[k]=1/(l.rad*l.rad);k++;}}
    printf("light grid: %zu lights, %zu entries, max/cell %zu\n",lights.size(),n,mxl);}
  void updateGrid(){for(size_t k=0;k<ci.size();k++){auto&l=lights[ci[k]];cr[k]=l.col.x*l.on;cg[k]=l.col.y*l.on;cb[k]=l.col.z*l.on;}}

  // ---- sky ----
  V3 skyBase(V3 d)const{float e=d.y;float ae=max(e,0.f);V3 zen{0.0028f,0.0090f,0.054f},mid{0.0070f,0.0330f,0.145f};V3 c=mix(mid,zen,powf(sat(ae*1.35f),0.55f));
    float az=atan2f(d.z,d.x)-env.duskAz;float w=powf(0.5f+0.5f*cosf(az),2.2f)*env.dusk;c+=V3{0.215f,0.048f,0.135f}*(w*expf(-ae*14));c+=V3{0.27f,0.105f,0.060f}*(w*expf(-ae*36));c+=V3{0.024f,0.010f,0.058f}*(w*expf(-ae*4.4f));c+=V3{0.010f,0.026f,0.075f}*(expf(-ae*7)*(0.5f+0.5f*env.dusk));c+=V3{0.046f,0.004f,0.030f}*((1-w)*expf(-ae*9)*env.dusk);
    if(e<0){V3 g{0.018f,0.034f,0.125f};c=mix(c,g+V3{0.034f,0.010f,0.026f}*w,sat(-e*5));}
    return c;}
  V3 skyAmb(V3 d)const{V3 c=(skyBase(d)*1.25f+V3{0.004f,0.025f,0.058f})*env.amb;if(env.aurora>0&&d.y>0)c+=V3{0.010f,0.085f,0.060f}*(env.aurora*d.y);return c;}
  V3 auroraCol(V3 d)const{if(env.aurora<=0||d.y<0.015f)return {};V3 s{};float t=env.time;{float ca=cosf(env.auAz),sa=sinf(env.auAz);d={d.x*ca-d.z*sa,d.y,d.x*sa+d.z*ca};}const float saz=atan2f(d.z,d.x);const int N=34;const float jt=hf(hu((int)(d.x*2.1e5f),(int)(d.y*2.1e5f)),(int)(d.z*2.1e5f));for(int i=0;i<N;i++){float a=(i+jt)/(float)N;float alt=1.0f+0.75f*a;float qx=d.x/(d.y+0.10f)*alt*env.auNear,qz=d.z/(d.y+0.10f)*alt*env.auNear;float I=0;
      for(int k=0;k<3;k++){float ang=0.5f+k*0.35f;float X=qx*cosf(ang)+qz*sinf(ang),Y=-qx*sinf(ang)+qz*cosf(ang);float wv=0.9f*sinf(X*0.62f+k*2.1f+t*0.05f)+0.55f*sinf(X*1.37f+k*4+t*0.083f)+0.9f*(vnoise({X*0.8f,k*7.f,t*0.06f})-0.5f);float dd=Y-(k-1)*2.3f+0.8f-wv;float cur=expf(-fabsf(dd)*(dd>0?13.f:4.6f));float ray=0.32f+1.10f*smooth(0.22f,0.88f,0.60f*vnoise({saz*34+k*9.f+t*0.10f,k*3.f,t*0.20f})+0.40f*vnoise({saz*95+k*5.f-t*0.16f,k*5.f,t*0.32f}));float env2=smooth(0.25f,0.6f,vnoise({X*0.35f+k*5,3.3f,t*0.03f}));I+=cur*ray*env2;}
      float fall=powf(1-a,1.3f)*smooth(0,0.10f,a);V3 c=mix(V3{0.05f,1.0f,0.36f},V3{0.03f,0.72f,0.86f},smooth(0.12f,0.50f,a));c=mix(c,V3{0.85f,0.12f,1.05f},smooth(0.42f,0.85f,a));s+=c*(I*fall);}
    return s*(0.215f*26/34.f*env.aurora*smooth(0.015f,0.16f,d.y));}
  V3 skyFull(V3 d,V3 aur)const{V3 c=skyBase(d);float m=dot(d,env.moonDir);
    if(d.y>0){float R=150;V3 q=d*R;for(int l=0;l<2;l++){V3 c0{floorf(q.x),floorf(q.y),floorf(q.z)};uint32_t h=hu((int)c0.x*73856093^(int)c0.y*19349663,(int)c0.z*83492791+l);float pr=l?0.075f:0.032f;if(hf(h)<pr){V3 sp=c0+V3{0.3f+0.4f*hf(h+1),0.3f+0.4f*hf(h+2),0.3f+0.4f*hf(h+3)};V3 sd=norm(sp);float cosd=dot(sd,d);float ang2=2*(1-cosd);float mag=powf(hf(h+4),6);float sz=l?0.0007f:0.00085f+0.0006f*mag;float tw=0.75f+0.25f*sinf(env.time*(2+4*hf(h+5))+40*hf(h+6));
          V3 sc=mix(V3{0.7f,0.82f,1.0f},V3{1,0.82f,0.6f},hf(h+7));c+=sc*((0.16f+2.6f*mag)*tw*expf(-ang2/(sz*sz))*smooth(0.02f,0.3f,d.y)*(l?0.45f:1.f));}q=q*1.73f+v3(11.3f);}}
    // moon
    float ms=env.moonSize;float ang=acosf(clampf(m,-1,1));if(ang<ms){V3 a=norm(cross(env.moonDir,{0,1,0})),b=cross(a,env.moonDir);float u=dot(d,a)/ms,v=dot(d,b)/ms;float zz=sqrtf(max(0.f,1-u*u-v*v));float cr=0.65f*fbm({u*1.5f+3.7f,v*1.5f+1.2f,zz*1.5f+2.1f},5)+0.35f*fbm({u*4.3f+8.7f,v*4.3f+5.2f,zz*4.3f},3);float mare=smooth(0.40f,0.60f,cr);V3 mc=mix(V3{0.27f,0.30f,0.37f},V3{0.78f,0.76f,0.72f},mare);float limb=sqrtf(max(0.f,1-u*u-v*v));float e=smooth(1.0f,0.97f,ang/ms);c=mix(c,mc*(1.15f*(0.70f+0.30f*limb)),e);}
    c+=V3{0.24f,0.34f,0.62f}*(0.34f*expf(-max(0.f,ang-ms)*21))+V3{0.040f,0.070f,0.215f}*(0.24f*expf(-ang*5.5f));
    return c+aur*mix(1.f,0.30f,smooth(1.0f,0.97f,ang/ms));}

  // ---- materials ----
  static V3 bump(V3 p,V3 n,float f,float a){const float e=0.12f/f;float c=vnoise(p*f);V3 g{vnoise((p+V3{e,0,0})*f)-c,vnoise((p+V3{0,e,0})*f)-c,vnoise((p+V3{0,0,e})*f)-c};g=g*(a/(e*f)*0.35f);return norm(n-(g-n*dot(g,n)));}
  void material(const Inst&I,int mt,V3 po,float u,float v,float dist,bool cheap,Surf&s)const{
    V3 p=s.p;s.mat=mt;s.emit={};
    switch(mt){
      case M_SNOW:{s.alb={0.86f,0.905f,0.965f};if(I.kind==5)s.emit=V3{0.80f,0.70f,0.62f}*(0.19f*I.lit);s.wrap=0.24f;s.rough=0.6f;if(!cheap&&dist<70){float f=1-dist/70;s.n=bump(p,s.n,1.3f,0.45f*f);if(dist<30)s.n=bump(p,s.n,7.f,0.33f*(1-dist/30));if(dist<14)s.n=bump(p,s.n,38.f,0.35f*(1-dist/14));}break;}
      case M_PATH:{float n=cheap?0.5f:fbm(p*0.8f,3);float n2=cheap?0.5f:vnoise(p*3.1f);s.alb=mix(V3{0.65f,0.76f,0.93f},V3{0.79f,0.89f,1.0f},smooth(0.35f,0.65f,n*0.6f+n2*0.4f));s.wrap=0.15f;if(!cheap&&dist<45){float f=1-dist/45;s.n=bump(p,s.n,2.2f,0.75f*f);s.n=bump(p,s.n,5.f,1.0f*f);if(dist<22)s.n=bump(p,s.n,17.f,0.6f*f);float cv=vnoise(p*5.f);s.alb*=0.86f+0.18f*smooth(0.25f,0.6f,cv);}break;}
      case M_WALL:{s.alb=I.tint[0];if(!cheap&&dist<120){float y=po.y/0.24f;float f=fract(y);float g=smooth(0.0f,0.10f,f);s.alb*=mix(0.45f,1.f,g)*(0.86f+0.28f*vnoise({po.x*2.0f+po.z*2.0f,floorf(y)*7.7f,I.seed*9}));s.n=norm(s.n-V3{0,0.22f*(f-0.4f),0});if(dist<20)s.alb*=0.88f+0.24f*vnoise({po.x*9,po.y*40,po.z*9});}s.rough=.7f;break;}
      case M_PLASTER:{s.alb=I.tint[0];if(!cheap&&dist<70){s.alb*=0.84f+0.30f*fbm(po*1.3f+v3(I.seed*20),3);s.n=bump(po,s.n,5,0.25f);}break;}
      case M_BRICK:case M_STONE:{bool br=mt==M_BRICK;s.alb=br?hex(0x9A4A36):hex(0x8A8D98);const V3 pa=s.alb*0.97f,pn=s.n;const float fd=1-smooth(48.f,190.f,dist);if(!cheap&&fd>0.004f){V3 a{fabsf(s.ng.x),fabsf(s.ng.y),fabsf(s.ng.z)};float U,Vv;if(a.y>a.x&&a.y>a.z){U=p.x;Vv=p.z;}else{U=po.x+po.z;Vv=po.y;}float bh=br?0.13f:0.34f,bw=br?0.32f:0.62f;float r=floorf(Vv/bh);float uu=U/bw+0.5f*fmodf(fabsf(r),2.f)+(br?0:0.23f*hf((int)r+500));float c=floorf(uu);float fu=fract(uu),fv=fract(Vv/bh);float e=min(min(fu,1-fu)*bw,min(fv,1-fv)*bh);float h=hf((int)c+1000,(int)r+1000);
          s.alb*=0.66f+0.62f*h;s.alb=mix(hex(0xB8B4AE)*0.75f,s.alb,smooth(0.006f,0.026f,e));s.n=bump(po,s.n,br?14:6,0.4f);s.n=norm(s.n+V3{0,(fv-0.5f)*(e<0.05f?0.5f:0.f),0});s.alb=mix(pa,s.alb,fd);s.n=norm(mix(pn,s.n,fd));}
          if(!cheap&&!br)s.alb=mix(s.alb,V3{0.84f,0.885f,0.95f},mix(smooth(0.62f,0.75f,vnoise(p*1.1f)+0.35f*s.n.y),sat(0.13f+0.65f*s.n.y),smooth(50.f,165.f,dist)));break;} // relief and blown frost settle into an even tone with distance
      case M_TIMBER:s.alb=I.tint[1]*0.0f+hex(0x4A2E20);if(!cheap&&dist<40)s.alb*=0.7f+0.6f*vnoise({po.x*3,po.y*3,po.z*3});break;
      case M_TRIM:s.alb=I.tint[1];s.rough=.5f;s.spec=0.03f;break;
      case M_ROOF:s.alb=I.tint[2];if(!cheap&&dist<60)s.alb*=0.7f+0.6f*vnoise(po*4.2f);break;
      case M_DOOR:s.alb=I.tint[3];s.rough=.4f;s.spec=0.03f;break;
      case M_WINDOW:{uint32_t h=hu((int)floorf(po.x*0.8f+100),(int)floorf(po.y*0.8f+100),(int)floorf(po.z*0.8f+100+I.seed*977));float d=hf(h);float on=smooth(d*0.55f,d*0.55f+0.35f,I.lit)*(hf(h+3)<0.07f?0.18f:1.f);
        V3 c=mix(V3{1.0f,0.42f,0.095f},V3{1.0f,0.54f,0.185f},hf(h+1));float cu=min(u,1-u);float glow=0.62f+0.75f*expf(-((u-0.5f)*(u-0.5f)*5+(v-0.32f)*(v-0.32f)*7));float curt=smooth(0.17f,0.24f,cu+0.045f*sinf(v*9+d*9)*(1-v));V3 e=c*glow;e=mix(e*mix(V3{0.9f,0.18f,0.10f},V3{0.85f,0.72f,0.5f},hf(h+2)>0.5f?1.f:0.f)*0.62f,e,curt);
        if(!cheap&&hf(h+4)<0.40f){float tx=fabsf(u-0.5f),ty=(v-0.05f)/0.62f;if(ty>0&&ty<1){float hw=(1-ty)*0.19f*(0.72f+0.28f*fract(ty*3.99f+0.01f)*1.3f);if(tx<hw)e=mix(e,V3{0.05f,0.12f,0.03f},0.86f);if(tx<hw&&vnoise({u*32,v*32,d*50})>0.72f)e=V3{1.4f,0.9f,0.35f};}}
        s.emit=e*(1.35f*on);s.alb=V3{0.035f,0.05f,0.08f};s.rough=0.05f;s.spec=0.05f;break;}
      case M_GOLD:s.metal=1;s.spec=1;s.rough=0.26f;s.alb=V3{0.95f,0.60f,0.22f};break;
      case M_IRON:s.alb=hex(0x23272E);s.spec=0.05f;s.rough=.4f;break;case M_RAIL:s.alb=V3{0.45f,0.47f,0.52f};s.metal=1;s.spec=1;s.rough=.25f;break;
      case M_WOOD:s.alb=hex(0x8A5A36);if(!cheap&&dist<50)s.alb*=0.6f+0.75f*vnoise({po.x*5,po.y*22,po.z*5});break;
      case M_DECK:{s.alb=hex(0x5A3A26);if(!cheap&&dist<140){float a=atan2f(p.z,p.x)*len(V3{p.x,0,p.z})/0.45f;float f=fract(a);s.alb*=(0.65f+0.6f*hf((int)floorf(a)+4000))*mix(0.3f,1.f,smooth(0,0.09f,min(f,1-f)))*(0.75f+0.5f*vnoise({p.x*2,p.y,p.z*2}));}break;}
      case M_NEEDLE:{float g=hf((uint32_t)(I.seed*1e6f));s.alb=mix(V3{0.014f,0.150f,0.062f},V3{0.042f,0.205f,0.056f},g);if(!cheap){float n=vnoise(p*0.9f);s.alb*=0.70f+0.7f*n;float fr=smooth(0.42f,0.95f,vnoise(p*0.45f+v3(3.3f))+0.30f*s.n.y)*0.24f;s.alb=mix(s.alb,V3{0.52f,0.66f,0.74f},fr);s.green=1-fr;}else {s.alb=mix(s.alb,V3{0.5f,0.6f,0.68f},0.10f);s.green=0.9f;}s.foliage=1;s.wrap=0.45f;break;}
      case M_BARK:s.alb=hex(0x4A3222);if(!cheap&&dist<60)s.alb*=0.55f+0.8f*vnoise({p.x*3,p.y*0.8f,p.z*3});break;
      case M_RED:s.alb=hex(0xCB100F);s.spec=.03f;s.rough=.45f;break;case M_GREEN:s.alb=hex(0x08633C);s.spec=.03f;s.rough=.5f;break;case M_WHITE:s.alb=hex(0xF1EDE6);break;case M_CREAM:s.alb=hex(0xF0DDB4);break;case M_ORANGE:s.alb=hex(0xE8752A);break;case M_BLUE:s.alb=hex(0x1C5EC4);break;
      case M_SKIN:s.alb=mix(hex(0xF1C6A2),hex(0x8A5836),I.seed*I.seed);s.wrap=.2f;break;case M_FACE:s.alb=hex(0xE58A74);break;case M_FUR:s.alb=hex(0x7A4C2C);break;
      case M_T0:s.alb=I.tint[0];break;case M_T1:s.alb=I.tint[1];break;case M_T2:s.alb=I.tint[2];break;case M_T3:s.alb=I.tint[3];break;
      case M_BAUBLE:s.alb=I.tint[0];s.metal=1;s.spec=1;s.rough=0.035f;s.emit=I.tint[0]*(I.lit*0.16f);break;
      case M_LACQ:s.alb=hex(0xB80906);s.spec=0.032f;s.rough=0.10f;break;
      case M_STAR:{s.alb=V3{0.85f,0.53f,0.16f};s.metal=0.6f;s.spec=0.35f;s.rough=0.18f;float q=0.50f+0.95f*fabsf(0.9f*s.n.x+0.45f*s.n.y);s.emit=V3{1.0f,0.50f,0.115f}*(env.starOn*1.9f*q);break;}
      case M_EMBER:{s.alb=v3(0.1f);const float g=min(1.f,env.ember);float heat=0.75f;if(!cheap){V3 q=po*5.f;float n=0.65f*vnoise(q+V3{0,-env.time*0.7f,0})+0.35f*vnoise(q*2.3f+V3{0,-env.time*1.6f,4});heat=sat(powf(sat(-dot(s.n,s.vd)),0.9f)*(0.40f+1.15f*n));} // hottest where it faces us, with darker veins drifting up
        s.emit=mix(V3{1.0f,0.20f*mix(0.6f,1.f,g),0.018f}*2.0f,V3{1.0f,0.56f*mix(0.45f,1.f,g),0.150f*mix(0.2f,1.f,g)}*11.f,heat*heat)*(env.ember*I.lit);break;}
      case M_LAMP:s.alb=V3{0.45f,0.48f,0.52f};s.emit=V3{1.0f,0.47f,0.12f}*(2.3f*I.lit);break;
      case M_TRAINWIN:{float f=cheap?1:0.75f+0.45f*vnoise({po.z*1.1f,2,po.x});s.alb=v3(0.05f);s.emit=V3{1.0f,0.46f,0.125f}*(1.15f*f*I.lit);s.spec=0.04f;s.rough=.05f;break;}
      case M_COACHWIN:{float c=floorf(u*6),x=(fract(u*6)-0.5f)*1.08f,y=v*0.65f;uint32_t h=hu((int)c+7,(int)(I.seed*1e5f),po.x>0?3:9);V3 e=V3{1.0f,0.47f,0.13f}*(0.85f+0.45f*v);if(!cheap){float cu=fabsf(x);e=mix(e,V3{0.55f,0.07f,0.04f},0.8f*smooth(0.33f,0.37f,cu+0.03f*sinf(y*14)));
          if(hf(h)<0.80f){float dx=x-(hf(h+1)-0.5f)*0.22f;float hd=(dx*dx)/(0.105f*0.105f)+(y-0.31f)*(y-0.31f)/(0.125f*0.125f);float sh=(dx*dx)/(0.21f*0.21f)+(y-0.0f)*(y-0.0f)/(0.21f*0.21f);float ht=(dx*dx)/(0.125f*0.125f)+(y-0.385f)*(y-0.385f)/(0.085f*0.085f);V3 cl=hf(h+2)<0.4f?V3{0.30f,0.03f,0.02f}:hf(h+2)<0.7f?V3{0.04f,0.10f,0.05f}:V3{0.05f,0.07f,0.16f};if(sh<1)e=cl*1.1f;if(hd<1)e=V3{0.42f,0.20f,0.10f};if(ht<1&&y>0.35f)e=cl*1.5f;}}
        s.alb=v3(0.05f);s.emit=e*(1.25f*I.lit);s.spec=0.04f;s.rough=.05f;break;}
      case M_HEADLAMP:s.alb=v3(0.3f);s.emit=V3{1.0f,0.66f,0.28f}*(12.f*I.lit);break;
      case M_CLOCK:s.alb=hex(0xF4E6C4);s.emit=V3{1.0f,0.74f,0.42f}*(1.5f*I.lit);break;
      case M_ICE:s.alb=V3{0.62f,0.76f,0.90f};s.spec=0.06f;s.rough=.06f;s.wrap=.4f;break;case M_BLACK:s.alb=hex(0x1A1B20);s.spec=.045f;s.rough=.25f;break;
      case M_FARTREE:{float up=s.n.y;float n=cheap?0.5f:fbm(po*0.22f+v3(I.seed*50),3);float sn=smooth(0.53f,0.70f,up*0.45f+n*0.55f);s.alb=mix(V3{0.017f,0.160f,0.070f},V3{0.72f,0.80f,0.90f},sn);s.green=1-sn;s.wrap=.35f;
        float a=atan2f(po.z,po.x);float yy=po.y;float cu=floorf(a*22),cv=floorf(yy/3.1f);float h=hf((int)cu+900,(int)cv+900,(uint32_t)(I.seed*9999));if(h<0.30f){float fu=fract(a*22)-0.5f,fv=fract(yy/3.1f)-0.5f;float d2=fu*fu*4+fv*fv*4;s.emit=V3{1.0f,0.47f,0.12f}*(1.7f*I.lit*smooth(0.9f,0.1f,d2));}s.emit+=mix(V3{0.05f,0.40f,0.12f}*(0.150f*(1.2f-up)),V3{1.0f,0.74f,0.44f}*0.105f,sn)*I.lit;break;}
      case M_FLAME:{float k=sat((po.y+0.245f)/0.07f);s.alb=v3(0.1f);s.emit=mix(V3{1.0f,0.64f,0.24f}*9.f,V3{1.0f,0.34f,0.045f}*4.2f,smooth(0.25f,1.f,k))*I.lit;break;}
      case M_HEARTH:{float k=sat((po.y+0.90f)/0.27f),n=cheap?0.5f:vnoise({po.x*26,po.y*11-env.time*2.6f,2});s.alb=v3(0.1f);s.emit=mix(V3{1.0f,0.44f,0.075f}*1.9f,V3{1.0f,0.13f,0.012f}*0.75f,sat(k*1.15f+0.7f*(n-0.5f)))*((0.55f+0.9f*n)*I.lit);break;}
      case M_PLANK:{float x=po.x/0.21f+0.01f*sinf(po.y*2),c=floorf(x),f=fract(x);s.alb=hex(0x7A5136)*(0.70f+0.55f*hf((int)c+3000,(int)floorf(po.z*0.02f)+9))*mix(0.22f,1.f,smooth(0,0.07f,min(f,1-f)));if(!cheap){s.alb*=0.72f+0.55f*vnoise({po.x*26+c*7,po.y*2.4f+c*3,po.z*3});s.n=norm(s.n+s.ng*0.f+V3{0.18f*(f-0.5f),0,0});}s.rough=.6f;break;}
      case M_POND:{float n=cheap?0.5f:fbm({p.x*0.55f,3,p.z*0.55f},4),v=cheap?0:smooth(0.62f,0.74f,1-fabsf(2*vnoise({p.x*1.9f+n*2,5,p.z*1.9f})-1)*1.6f);float sc=0;if(!cheap&&dist<40)for(int k=0;k<4;k++){float a=k*0.83f+0.4f*vnoise({p.x*0.12f,(float)k*5,p.z*0.12f})*6;float q=(p.x*cosf(a)+p.z*sinf(a))*2.3f+k*3.7f;float l=fabsf(fract(q)-0.5f);sc=max(sc,smooth(0.030f,0.006f,l)*smooth(0.50f,0.62f,vnoise({p.x*0.5f+k*9,7,p.z*0.5f})));}
        s.alb=mix(V3{0.018f,0.070f,0.125f},V3{0.42f,0.58f,0.74f},sat(0.55f*smooth(0.52f,0.80f,n)+0.30f*v+0.55f*sc));s.spec=0.085f;s.rough=0.045f+0.10f*smooth(0.45f,0.75f,n)+0.12f*sc;if(!cheap)s.n=norm(s.n+V3{0.010f*(vnoise({p.x*1.3f,1,p.z*1.3f})-0.5f),0,0.010f*(vnoise({p.x*1.3f,9,p.z*1.3f})-0.5f)});break;}
      case M_DOORWAY:{float g=0.75f+0.55f*expf(-((u-0.5f)*(u-0.5f)*6+(v-0.45f)*(v-0.45f)*4));s.alb=v3(0.05f);s.emit=V3{1.0f,0.53f,0.17f}*(2.2f*g*I.lit);break;}
      case M_SILVER:s.alb=I.tint[0];s.metal=1;s.spec=1;s.rough=0.02f;break;
      case M_PAPER:{float a=fract(po.x*2.6f),b=fract(po.y*2.6f+(fract(po.x*1.3f)<0.5f?0.5f:0.f));float d=(a-0.5f)*(a-0.5f)+(b-0.5f)*(b-0.5f);s.alb=mix(hex(0xB8862E),hex(0x8E2A22),smooth(0.012f,0.020f,d));if(po.y<-0.30f)s.alb=hex(0x6E4326)*(0.8f+0.3f*vnoise({po.x*30,po.y*3,1}));break;}
      case M_HAIR:{static const V3 c[6]={hex(0x4A2C1C),hex(0x241A18),hex(0xC4934A),hex(0x8E4522),hex(0x6B4428),hex(0xB4AFA8)};s.alb=c[(int)(I.seed*9973)%6];if(!cheap)s.alb*=0.72f+0.55f*vnoise({po.x*46,po.y*6,po.z*46});s.rough=.55f;s.spec=0.03f;break;}
      default:s.alb=v3(0.5f);}
  }
  bool hit(V3 o,V3 d,float tn,float tf,RTCRayHit&rh,bool coh)const{rh.ray.org_x=o.x;rh.ray.org_y=o.y;rh.ray.org_z=o.z;rh.ray.dir_x=d.x;rh.ray.dir_y=d.y;rh.ray.dir_z=d.z;rh.ray.tnear=tn;rh.ray.tfar=tf;rh.ray.time=0;rh.ray.mask=~0u;rh.ray.flags=0;rh.hit.geomID=RTC_INVALID_GEOMETRY_ID;rh.hit.instID[0]=RTC_INVALID_GEOMETRY_ID;
    RTCIntersectArguments a;rtcInitIntersectArguments(&a);a.flags=coh?RTC_RAY_QUERY_FLAG_COHERENT:RTC_RAY_QUERY_FLAG_INCOHERENT;rtcIntersect1(top,&rh,&a);return rh.hit.geomID!=RTC_INVALID_GEOMETRY_ID;}
  bool occ(V3 o,V3 d,float tn,float tf)const{RTCRay r;r.org_x=o.x;r.org_y=o.y;r.org_z=o.z;r.dir_x=d.x;r.dir_y=d.y;r.dir_z=d.z;r.tnear=tn;r.tfar=tf;r.time=0;r.mask=~0u;r.flags=0;RTCOccludedArguments a;rtcInitOccludedArguments(&a);a.flags=RTC_RAY_QUERY_FLAG_INCOHERENT;rtcOccluded1(top,&r,&a);return r.tfar<0;}
  void surface(const RTCRayHit&rh,V3 o,V3 d,bool cheap,Surf&s,V3*poOut=nullptr)const{const Inst&I=insts[instOf(rh)];const Mesh&m=protos[I.proto].m;uint32_t t=rh.hit.primID;uint32_t a=m.idx[t*3],b=m.idx[t*3+1],c=m.idx[t*3+2];float u=rh.hit.u,v=rh.hit.v,w=1-u-v;
    V3 po=m.p[a]*w+m.p[b]*u+m.p[c]*v;V3 n=m.n[a]*w+m.n[b]*u+m.n[c]*v;V3 ng=cross(m.p[b]-m.p[a],m.p[c]-m.p[a]);s.p=o+d*rh.ray.tfar;s.green=0;s.ng=I.x.nrm(ng);s.n=I.x.nrm(n);if(dot(s.ng,d)>0)s.ng=-s.ng;int mt=m.mat[t];if(mt!=M_NEEDLE&&dot(s.n,s.ng)<0)s.n=-s.n;
    s.vd=d;float uu=m.uv[a*2]*w+m.uv[b*2]*u+m.uv[c*2]*v,vv=m.uv[a*2+1]*w+m.uv[b*2+1]*u+m.uv[c*2+1]*v;if(poOut)*poOut=po;material(I,mt,po,uu,vv,rh.ray.tfar,cheap,s);if(mt!=M_NEEDLE&&dot(s.n,d)>-0.02f)s.n=norm(s.n-d*(dot(s.n,d)+0.02f));}
  // exact unshadowed sum over the cell's lights, visibility from one importance-chosen light
  V3 local(const Surf&s,V3 V,float r1,float r2,float r3,bool shadow,V3*spec)const{
    float w[256];float wd[MAXDYN];float T=0;V3 sum{};const V3 p=s.p,n=s.n;float wr=s.wrap,iw=1/(1+wr);
    int gxi=(int)floorf((p.x-gmin.x)/gc),gyi=(int)floorf((p.y-gmin.y)/gc),gzi=(int)floorf((p.z-gmin.z)/gc);size_t b=0,e=0;if(gxi>=0&&gyi>=0&&gzi>=0&&gxi<gx&&gyi<gy&&gzi<gz){size_t c=((size_t)gzi*gy+gyi)*gx+gxi;b=cs[c];e=cs[c+1];}int n0=(int)min<size_t>(256,e-b);
    const float*X=px.data()+b,*Y=py.data()+b,*Z=pz.data()+b,*DX=dx.data()+b,*DY=dy.data()+b,*DZ=dz.data()+b,*HM=hm.data()+b,*IR=ir.data()+b,*R=cr.data()+b,*G=cg.data()+b,*Bb=cb.data()+b;float sr=0,sg=0,sb=0;
    #pragma GCC ivdep
    for(int i=0;i<n0;i++){float lx=X[i]-p.x,ly=Y[i]-p.y,lz=Z[i]-p.z;float d2=lx*lx+ly*ly+lz*lz;float id1=1.f/sqrtf(d2+1e-6f);float nl=((lx*n.x+ly*n.y+lz*n.z)*id1+wr)*iw;nl=nl>0?nl:0;float q=d2*IR[i];float wn=1-q*q;wn=wn>0?wn*wn:0;float hl=-(lx*DX[i]+ly*DY[i]+lz*DZ[i])*id1;hl=hl>0?hl:0;float f=nl*wn/(d2+0.35f)*(1-HM[i]+HM[i]*hl);float a=R[i]*f,bb=G[i]*f,c=Bb[i]*f;sr+=a;sg+=bb;sb+=c;w[i]=a+bb+c;}
    sum={sr,sg,sb};T=sr+sg+sb;int nd=min<int>(dyn.size(),MAXDYN);
    auto one=[&](const Light&l,V3&o)->float{V3 L=l.p-p;float d2=dot(L,L);if(d2>l.rad*l.rad){o={};return 0;}float id1=1/sqrtf(d2+1e-6f);float nl=max(0.f,(dot(L,n)*id1+wr)*iw);float q=d2/(l.rad*l.rad);float wn=1-q*q;float hl=max(0.f,-dot(L,l.dir)*id1);float ang=l.hemi>1?powf(hl,l.hemi):(1-l.hemi+l.hemi*hl);o=l.col*(l.on*nl*wn*wn/(d2+0.35f)*ang);return o.x+o.y+o.z;};
    for(int i=0;i<nd;i++){V3 o;wd[i]=one(dyn[i],o);sum+=o;T+=wd[i];}
    if(T<1e-6f)return {};if(T<0.012f)shadow=false;
    float vis=1;V3 lp;if(shadow||spec){float k=r1*T;int c=-1;for(int i=0;i<n0;i++){k-=w[i];if(k<=0){c=i;break;}}if(c<0){for(int i=0;i<nd;i++){k-=wd[i];if(k<=0){c=n0+i;break;}}}if(c<0)c=n0?0:n0;lp=c<n0?V3{X[c],Y[c],Z[c]}:dyn[c-n0].p;
      V3 j{r2-0.5f,r3-0.5f,fract(r2*7.3f+r3*3.1f)-0.5f};V3 L=lp+j*0.34f-p;float d=len(L);if(shadow&&d>0.55f){V3 o=p+s.ng*0.012f+n*0.01f;vis=occ(o,L/d,0.01f,d-0.45f)?0:1;}
      if(spec&&vis>0&&s.spec>0){V3 h=norm(norm(lp-p)+V);float a=max(0.02f,s.rough*s.rough);float nh=max(0.f,dot(n,h));float dd=nh*nh*(a*a-1)+1;float D=a*a/(PI*dd*dd);*spec+=sum*(min(D,40.f)*0.25f);}}
    return sum*vis;}
  static V3 leafLight(V3 E,float g,float k){return mix(E,V3{0.80f,1.20f,0.72f}*(E.x*0.30f+E.y*0.40f+E.z*0.30f),g*0.60f)*(1+g*(0.10f+4.4f*k*expf(-lum(E)*11)));}
  static V3 cosDir(V3 n,float a,float b){float p=a*TAU,z=1-2*b,r=sqrtf(max(0.f,1-z*z));V3 d=n*1.0001f+V3{r*cosf(p),r*sinf(p),z};return norm(d);}
  V3 moonJ(float a,float b)const{V3 m=env.moonDir;V3 x=norm(cross(m,{0,1,0})),y=cross(x,m);float r=sqrtf(a)*0.035f,p=b*TAU;return norm(m+x*(r*cosf(p))+y*(r*sinf(p)));}
  V3 second(const RTCRayHit&rh,V3 o,V3 d,float r1,float r2,float r3,bool emis)const{Surf s;surface(rh,o,d,true,s);V3 E{};float nl=(dot(s.n,env.moonDir)+s.wrap)/(1+s.wrap);if(s.foliage>0)nl=max(nl,0.25f);V3 q=s.p+s.ng*0.02f;bool pick=r1<0.4f;float r1b=pick?r1/0.4f:(r1-0.4f)/0.6f;if(nl>0&&pick&&!occ(q,moonJ(r1b,r2),0.02f,400))E+=env.moonCol*(nl/0.4f);V3 lo=local(s,-d,r3,r1b,r2,!pick,nullptr);E+=pick?lo*0.62f:lo;E+=skyAmb(s.n)*(0.34f);if(s.green>0)E=leafLight(E,s.green,env.leaf);V3 a=s.metal>0.5f?s.alb*0.55f:s.alb;V3 c=a*E;if(emis)c+=s.emit;return c;}
  struct Samp{uint32_t h;int i;float operator()(int d)const{static const float A[16]={0.7548776662f,0.5698402910f,0.8191725134f,0.6710436067f,0.5497004779f,0.8566748838f,0.7338918566f,0.6287067210f,0.5385972572f,0.8812714616f,0.7766393890f,0.6844301295f,0.6031687406f,0.5315553977f,0.8986537126f,0.8075784952f};return fract(hf(h+d*101)+i*A[d&15]);}};

  void trace(const Cam&cam,const Cam&prev,int spp,uint32_t frame){
    const int TS=16;int tx=(W+TS-1)/TS,ty=(H+TS-1)/TS;
    parfor(tx*ty,[&](int t){int x0=(t%tx)*TS,y0=(t/tx)*TS;for(int y=y0;y<min(H,y0+TS);y++)for(int x=x0;x<min(W,x0+TS);x++){size_t k=(size_t)y*W+x;V3 C{},A{},N{};int hits=0;float D=1e9f;mvx[k]=mvy[k]=0;matid[k]=255;
      Samp S{hu(x+y*W,frame),0};
      for(int i=0;i<spp;i++){S.i=i;float jx=i?S(0):0.5f,jy=i?S(1):0.5f;float sx=((x+jx)/W)*2-1,sy=1-((y+jy)/H)*2;V3 d=cam.dir(sx,sy);RTCRayHit rh;
        if(!hit(cam.p,d,0.05f,1e6f,rh,true)){if(i==0){float px_,py_,pz_;if(prev.proj(prev.p+d*1000,W,H,px_,py_,pz_)){mvx[k]=x+0.5f-px_;mvy[k]=y+0.5f-py_;}}continue;}
        Surf s;V3 po;surface(rh,cam.p,d,false,s,&po);hits++;
        if(i==0){D=rh.ray.tfar;matid[k]=s.mat;const Inst&I=insts[instOf(rh)];V3 q=I.prev.pt(po);float px_,py_,pz_;if(prev.proj(q,W,H,px_,py_,pz_)){mvx[k]=x+0.5f-px_;mvy[k]=y+0.5f-py_;}}
        else if(D>1e8f)D=rh.ray.tfar;
        V3 off=s.p+s.ng*(0.004f+rh.ray.tfar*2e-5f);V3 E{},sp{};bool hasSpec=s.spec>0;
        float nl=(dot(s.n,env.moonDir)+s.wrap)/(1+s.wrap);if(s.foliage>0)nl=max(nl,0.22f);
        if(s.metal<0.9f){if(nl>0&&!occ(off,moonJ(S(2),S(3)),0.01f,400))E+=env.moonCol*nl;}
        E+=local(s,-d,S(4),S(5),S(6),true,hasSpec?&sp:nullptr);
        V3 a=min(s.metal,1.f)>0.9f?v3(0.0f):s.alb*(1-s.metal*0.6f);
        if(s.metal<0.9f){V3 g=cosDir(s.n,S(7),S(8));if(dot(g,s.ng)<0&&s.foliage==0)g=norm(g-s.ng*(2*dot(g,s.ng)));RTCRayHit r2;V3 o2=off;if(hit(o2,g,0.01f,160,r2,false))E+=second(r2,o2,g,S(9),S(10),S(11),false);else E+=skyAmb(g);}
        if(s.green>0)E=leafLight(E,s.green,env.leaf);V3 c=a*E+s.emit;
        if(hasSpec){V3 r=d-s.n*(2*dot(d,s.n));if(s.rough>0.05f){float al=s.rough*s.rough*1.2f;V3 j{hf(S.h+i*7+1)-0.5f,hf(S.h+i*7+2)-0.5f,hf(S.h+i*7+3)-0.5f};r=norm(r+j*al);}if(dot(r,s.ng)<0)r=norm(r-s.ng*(1.9f*dot(r,s.ng)));float ct=sat(-dot(d,s.n));V3 F0=s.metal>0.5f?s.alb:v3(max(0.03f,min(s.spec,0.3f)));V3 F=F0+(v3(1)-F0)*(powf(1-ct,5)*(1-s.rough*0.7f));RTCRayHit r2;V3 R;if(hit(off,r,0.01f,1e5f,r2,false))R=second(r2,off,r,S(12),S(13),S(14),true);else R=skyBase(r)*1.2f+V3{0.55f,0.65f,0.85f}*(smooth(env.moonSize*1.3f,env.moonSize,acosf(clampf(dot(r,env.moonDir),-1,1)))*1.3f);c+=F*(R+vmin(sp,v3(12)));}
        c=vmin(c,v3(24));C+=c;V3 aa=s.metal>0.5f?mix(v3(0.8f),s.alb,0.6f):s.alb;if(lum(s.emit)>0.3f)aa=v3(1);A+=aa;N+=s.n;}
      float is=1.f/max(1,hits);C*=is;A*=is;N*=is; // colour is un-premultiplied: coverage lives in alpha
      col[k*3]=C.x;col[k*3+1]=C.y;col[k*3+2]=C.z;alb[k*3]=min(1.f,A.x);alb[k*3+1]=min(1.f,A.y);alb[k*3+2]=min(1.f,A.z);nrm[k*3]=N.x;nrm[k*3+1]=N.y;nrm[k*3+2]=N.z;alpha[k]=(float)hits/spp;depth[k]=D;}});
    // refine coverage along silhouettes (primary rays only)
    static vector<float> a2;a2=alpha;parfor(H,[&](int y){for(int x=0;x<W;x++){size_t k=(size_t)y*W+x;if(alpha[k]<=0)continue;bool e=alpha[k]<1;if(!e){for(int j=-1;j<=1&&!e;j++)for(int i=-1;i<=1;i++){int xx=x+i,yy=y+j;if(xx>=0&&yy>=0&&xx<W&&yy<H&&alpha[(size_t)yy*W+xx]<1){e=true;break;}}}if(!e)continue;
      const int N=12;int h=0;for(int i=0;i<N;i++){float jx=(i+0.5f)/N,jy=fract(i*0.6180339f+0.31f);RTCRayHit rh;if(hit(cam.p,cam.dir((x+jx)/W*2-1,1-(y+jy)/H*2),0.05f,1e6f,rh,true))h++;}a2[k]=max(1.f/16,(alpha[k]*spp+h)/(spp+N));}},4);alpha=a2;
  }
  void denoise(){of.execute();const char*e;if(od.getError(e)!=oidn::Error::None)printf("oidn: %s\n",e);}
};
