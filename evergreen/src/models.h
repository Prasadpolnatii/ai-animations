// EVERGREEN - prototype models (all procedural)
#pragma once
#include "mesh.h"
static const V3 WARM{1.0f,0.47f,0.125f}, WARM2{1.0f,0.56f,0.205f}; // amber, honey
static const V3 FAIRY[6]={{1.0f,0.52f,0.11f},{1.0f,0.045f,0.04f},{0.045f,0.85f,0.16f},{0.07f,0.29f,1.0f},{1.0f,0.52f,0.11f},{1.0f,0.23f,0.035f}};

inline void icicles(B&b,V3 a,V3 c,int n,Rnd&r,float mx=0.5f){for(int i=0;i<n;i++){float t=(i+r.f())/n;if(r.f()<0.25f)continue;V3 p=mix(a,c,t);float l=r.r(0.10f,mx)*(0.5f+0.5f*vnoise(p*0.9f));b.cyl(p,p-V3{0,l,0},0.028f+l*0.05f,0.002f,5,M_ICE,false);}}
inline void wreath(B&b,V3 c,V3 ax,float R,uint32_t sd){Rnd r(sd);V3 z=norm(ax);V3 X=norm(cross({0,1,0},z)),Y=cross(z,X);
  for(int i=0;i<46;i++){float a=TAU*i/46;V3 d=X*cosf(a)+Y*sinf(a),t=Y*cosf(a)-X*sinf(a);V3 p=c+d*R;for(int k=0;k<5;k++){V3 q=norm(d*r.r(-1,1)+t*r.r(0.2f,1)+z*r.r(0.0f,1))*(R*0.42f);V3 s=norm(cross(q,z))*(R*0.055f);b.triN(p-s,p+s,p+q,norm(z+d*0.3f),M_NEEDLE);}}
  for(int i=0;i<7;i++){float a=TAU*(i+0.3f)/7;b.sphere(c+(X*cosf(a)+Y*sinf(a))*R+z*R*0.2f,v3(R*0.12f),8,i&1?M_RED:M_GOLD);}
  V3 bw=c-Y*R+z*R*0.25f;b.sphere(bw-X*R*0.28f,{R*0.28f,R*0.17f,R*0.12f},8,M_RED);b.sphere(bw+X*R*0.28f,{R*0.28f,R*0.17f,R*0.12f},8,M_RED);b.sphere(bw,v3(R*0.11f),8,M_RED);
  b.beam(bw,bw-Y*R*0.6f-X*R*0.22f,R*0.14f,R*0.04f,M_RED,z);b.beam(bw,bw-Y*R*0.6f+X*R*0.22f,R*0.14f,R*0.04f,M_RED,z);}

// window centred at (cx,cy) on the plane z=0 facing +z
inline void window(B&b,float cx,float cy,float w,float h,bool shut,bool arch,Rnd&r){
  b.push(Tr(cx,cy,0));float hw=w/2,hh=h/2;
  b.quad({-hw,-hh,0.02f},{hw,-hh,0.02f},{hw,hh,0.02f},{-hw,hh,0.02f},M_WINDOW);
  float t=0.07f,dz=0.075f;b.box({-hw-t/2,0,0.05f},{t/2,hh+t,dz},M_TRIM);b.box({hw+t/2,0,0.05f},{t/2,hh+t,dz},M_TRIM);b.box({0,hh+t/2,0.05f},{hw,t/2,dz},M_TRIM);b.box({0,-hh-t/2,0.05f},{hw,t/2,dz},M_TRIM);
  b.box({0,0,0.05f},{0.024f,hh,0.03f},M_TRIM,0.006f);b.box({0,hh*0.2f,0.05f},{hw,0.022f,0.03f},M_TRIM,0.006f);
  if(arch){b.box({0,hh+t+0.09f,0.07f},{hw+0.16f,0.06f,0.12f},M_TRIM);b.pillow({-hw-0.16f,hh+t+0.15f,-0.02f},{w+0.32f,0,0},{0,0,0.22f},{0,1,0},0.10f,r.i(999),8,5);}
  b.box({0,-hh-t-0.03f,0.13f},{hw+0.14f,0.035f,0.13f},M_TRIM);b.pillow({-hw-0.13f,-hh-t+0.005f,0.03f},{w+0.26f,0,0},{0,0,0.22f},{0,1,0},0.11f,r.i(999),9,5);
  if(shut)for(int s=-1;s<=1;s+=2){float sx=s*(hw+t+0.04f+w*0.23f);b.box({sx,0,0.05f},{w*0.22f,hh+0.04f,0.03f},M_DOOR);for(int k=0;k<5;k++)b.box({sx,-hh+0.12f+k*(h-0.2f)/4.f,0.085f},{w*0.16f,0.03f,0.012f},M_DOOR,0.006f);}
  b.pop();}

struct HouseSpec{float w,d,H;int floors;float pitch;int style;bool dormer,porch,shop,sideRidge;uint32_t sd;};
// roof with ridge along Z for a w x d body, base height H
inline void gableRoof(B&b,float w,float d,float H,float tp,float oh,Rnd&r,bool lights,int side,float snow=0.42f){
  float hw=w/2+oh,hr=(w/2)*tp;float L=sqrtf(hw*hw*(1+tp*tp));float zz=d/2+oh;
  for(int s=-1;s<=1;s+=2){V3 rg{0,H+hr,0},ev{s*hw,H+hr-hw*tp,0};V3 dir=norm(ev-rg);Xf f;f.X=dir;f.Z={0,0,1};f.Y=norm(cross(f.Z,f.X));if(f.Y.y<0)f.Y=-f.Y;f.T=(rg+ev)*0.5f;
    b.push(f);b.box({0,0.05f,0},{L/2,0.08f,zz},M_ROOF);
    int rows=(int)(L/0.32f);for(int k=0;k<rows;k++)b.box({-L/2+(k+0.7f)*L/rows,0.145f,0},{L/rows*0.52f,0.028f,zz-0.02f},M_ROOF,0.012f);b.pop();
    for(int e=-1;e<=1;e+=2){b.beam({0,H+hr+0.10f,e*(zz+0.02f)},{s*(hw+0.04f),H+hr-hw*tp+0.06f,e*(zz+0.02f)},0.07f,0.30f,M_TRIM,{0,0,1});
      int n=(int)(L/0.34f);for(int k=0;k<n;k++){V3 p=mix(rg,ev,(k+0.5f)/n);b.sphere({p.x,p.y-0.13f,e*(zz+0.03f)},{0.13f,0.13f,0.03f},8,M_TRIM);}
      if(lights&&(e==1||side)){int m=(int)(L/0.36f);for(int k=0;k<=m;k++){V3 p=mix(rg,ev,(float)k/m);uint32_t q=r.i(6);b.addB({{p.x,p.y-0.24f-0.05f*sinf(k*2.1f),e*(zz+0.10f)},FAIRY[(k+(s>0))%6]*1.0f,0.045f});(void)q;}}}
    icicles(b,{s*(hw+0.02f),H+hr-hw*tp-0.03f,-zz},{s*(hw+0.02f),H+hr-hw*tp-0.03f,zz},(int)(d*3.2f),r);}
  float sw=hw*0.985f;uint32_t sd=r.i(9999);
  b.grid(34,26,[&](float a,float c){float t=2*a-1;t=t*(1.25f-0.25f*t*t);float zt=2*c-1;zt=zt*(1.3f-0.3f*zt*zt);float x=t*sw,z=zt*(zz-0.03f);
    float y=H+hr+0.12f-tp*(sqrtf(x*x+0.10f)-0.316f);float e=sqrtf(max(0.f,(1-powf(fabsf(t),9))*(1-powf(fabsf(zt),12))));
    float n=vnoise({x*0.9f+sd,y*0.4f,z*0.9f}),n2=vnoise({x*2.6f,y,z*2.6f+sd});float h=snow*e*(0.72f+0.45f*n+0.16f*n2)*(1+0.35f*fabsf(t));
    V3 nn=norm(V3{t>0?tp:-tp,1.f,0});nn=norm(mix(V3{0,1,0},nn,sat(fabsf(x)*2)));return V3{x,y,z}+nn*h+V3{(t>0?1.f:-1.f)*0.08f*powf(fabsf(t),6)*e,0,0};},M_SNOW);
}
inline void chimney(B&b,float x,float y,float z,float h,Rnd&r){b.box({x,y+h/2,z},{0.36f,h/2,0.36f},M_BRICK);b.box({x,y+h,z},{0.44f,0.08f,0.44f},M_STONE);b.box({x,y+h+0.16f,z},{0.22f,0.12f,0.22f},M_BLACK);
  b.pillow({x-0.44f,y+h+0.08f,z-0.44f},{0.88f,0,0},{0,0,0.88f},{0,1,0},0.20f,r.i(999),8,8);b.addS({x,y+h+0.5f,z});}
inline void doorSet(B&b,float cx,float w,float h,Rnd&r,bool canopy,bool open=false){
  b.push(Tr(cx,0,0));if(open)b.quad({-w/2,0,0.03f},{w/2,0,0.03f},{w/2,h,0.03f},{-w/2,h,0.03f},M_DOORWAY);else{b.box({0,h/2,0.05f},{w/2,h/2,0.05f},M_DOOR);for(int k=0;k<2;k++)b.box({(k?1:-1)*w*0.22f,h*0.28f,0.11f},{w*0.16f,h*0.17f,0.015f},M_DOOR,0.01f);
  b.quad({-w*0.28f,h*0.62f,0.105f},{w*0.28f,h*0.62f,0.105f},{w*0.28f,h*0.88f,0.105f},{-w*0.28f,h*0.88f,0.105f},M_WINDOW);}
  for(int s=-1;s<=1;s+=2)b.box({s*(w/2+0.07f),h/2,0.07f},{0.07f,h/2+0.07f,0.09f},M_TRIM);b.box({0,h+0.08f,0.07f},{w/2+0.14f,0.09f,0.10f},M_TRIM);
  uint32_t wsd=r.i(9999);if(!open){b.sphere({w*0.36f,h*0.48f,0.13f},v3(0.045f),8,M_GOLD);wreath(b,{0,h*0.56f,0.15f},{0,0,1},0.26f,wsd);}
  b.box({0,0.06f,0.45f},{w/2+0.3f,0.07f,0.42f},M_STONE);b.box({0,-0.06f,0.75f},{w/2+0.45f,0.06f,0.45f},M_STONE);
  if(canopy){float cw=w/2+0.45f;b.push(Tr(0,h+0.42f,0)*Rx(0.36f));b.box({0,0,0.55f},{cw,0.05f,0.60f},M_ROOF);b.pillow({-cw,0.05f,0.0f},{2*cw,0,0},{0,0,1.17f},{0,1,0},0.26f,r.i(999),14,9);b.pop();
    for(int s=-1;s<=1;s+=2)b.beam({s*(w/2+0.2f),h-0.25f,0.05f},{s*(w/2+0.2f),h+0.25f,0.85f},0.07f,0.07f,M_TRIM,{1,0,0});icicles(b,{-cw,h+0.0f,1.12f},{cw,h+0.0f,1.12f},8,r,0.28f);}
  for(int s=-1;s<=1;s+=2){V3 p{s*(w/2+0.42f),h*0.82f,0.24f};b.beam({p.x,p.y+0.2f,0},{p.x,p.y+0.2f,0.24f},0.03f,0.03f,M_IRON);b.box(p,{0.07f,0.11f,0.07f},M_LAMP);b.box(p+V3{0,0.13f,0},{0.10f,0.025f,0.10f},M_IRON);b.box(p-V3{0,0.12f,0},{0.08f,0.02f,0.08f},M_IRON);}
  b.addL({{0,h*0.8f,0.75f},{0,-0.35f,0.94f},WARM*5.0f,9,0.7f});b.pop();}

// one facade in local frame (plane z=0, +z outwards)
inline void facade(B&b,float w,float H,int floors,const HouseSpec&s,Rnd&r,bool front){
  float fh=H/floors;
  if(s.style==1||s.style==2){float t=0.10f;for(int e=-1;e<=1;e+=2)b.box({e*(w/2-t),H/2,0.03f},{t,H/2,0.055f},M_TIMBER);
    for(int f=0;f<=floors;f++)b.box({0,max(0.55f,f*fh)-(f==floors?0.1f:0),0.035f},{w/2,0.085f,0.055f},M_TIMBER);
    for(int f=0;f<floors;f++){float y0=max(0.62f,f*fh+0.09f),y1=(f+1)*fh-0.12f;for(int e=-1;e<=1;e+=2){b.beam({e*(w/2-0.2f),y0,0.03f},{e*(w/2-0.95f),y1,0.03f},0.12f,0.09f,M_TIMBER,{0,0,1});
      if(s.style==2)b.beam({e*(w/2-0.95f),y0,0.03f},{e*(w/2-0.2f),y1,0.03f},0.12f,0.085f,M_TIMBER,{0,0,1});}}}
  else {for(int e=-1;e<=1;e+=2)b.box({e*(w/2-0.09f),H/2,0.03f},{0.10f,H/2,0.05f},M_TRIM);for(int f=1;f<floors;f++)b.box({0,f*fh,0.04f},{w/2,0.08f,0.06f},M_TRIM);}
  int nw=max(1,(int)((w-0.7f)/1.75f));
  for(int f=0;f<floors;f++){float cy=f*fh+fh*0.56f;if(front&&f==0){
      if(s.shop){float sw=w*0.60f;window(b,-w*0.14f,1.35f,sw*0.95f,1.35f,false,false,r);doorSet(b,w*0.33f,0.95f,2.05f,r,false);
        // striped awning over the shop window
        int n=9;for(int k=0;k<n;k++){float x0=-w*0.14f-sw*0.56f+sw*1.12f*k/n,x1=x0+sw*1.12f/n;b.quad({x0,2.75f,0.02f},{x1,2.75f,0.02f},{x1,2.25f,1.05f},{x0,2.25f,1.05f},k&1?M_WHITE:M_DOOR);b.sphere({(x0+x1)/2,2.24f,1.05f},{(x1-x0)/2,0.15f,0.03f},8,k&1?M_WHITE:M_DOOR);}
        b.push(Tr(-w*0.14f,2.76f,0.02f)*Rx(0.45f));b.pillow({-sw*0.56f,0,0},{sw*1.12f,0,0},{0,0,0.95f},{0,1,0},0.20f,r.i(999),16,8);b.pop();
        b.addL({{-w*0.14f,1.9f,1.0f},{0,-0.5f,0.86f},WARM2*7.0f,10,0.7f});continue;}
      doorSet(b,s.floors>2?-w*0.22f:0,1.0f,2.05f,r,s.porch);
      if(w>4.6f){float o=w*0.30f;if(s.floors<=2)window(b,-o,1.45f,0.95f,1.15f,w>6.2f,true,r);window(b,s.floors>2?w*0.20f:o,1.45f,s.floors>2?1.6f:0.95f,1.15f,w>6.2f,true,r);}
      continue;}
    for(int k=0;k<nw;k++){float cx=(k-(nw-1)*0.5f)*(w-0.8f)/nw;window(b,cx,cy,0.82f,fh*0.42f,front&&(w-0.8f)/nw>1.62f,front,r);}
    if(front)b.addL({{0,cy,0.8f},{0,-0.45f,0.89f},WARM*3.2f,9,0.7f});}
  if(!front)b.addL({{0,H*0.45f,0.7f},{0,-0.5f,0.86f},WARM*2.4f,7,0.7f});
}
inline B makeHouse(HouseSpec s){B b;Rnd r(s.sd);float tp=tanf(s.pitch);float w=s.w,d=s.d,H=s.H;if(s.sideRidge){b.push(Ry(PI/2));std::swap(w,d);}
  b.box({0,-0.8f,0},{w/2+0.10f,1.32f,d/2+0.10f},M_STONE);b.box({0,H/2,0},{w/2,H/2,d/2},M_WALL,0.01f);
  float hr=w/2*tp;for(int e=-1;e<=1;e+=2)b.triN({-w/2,H,e*d/2},{w/2,H,e*d/2},{0,H+hr,e*d/2},{0,0,(float)e},M_WALL);
  auto gable=[&](int e){b.push(e>0?Tr(0,H,d/2):Tr(0,H,-d/2)*Ry(PI));if(hr>1.7f)window(b,0,hr*0.36f,0.78f,min(1.0f,hr*0.36f),false,true,r);
    if(s.style){b.box({0,0.0f,0.035f},{w/2,0.09f,0.06f},M_TIMBER);b.beam({-w*0.30f,0.1f,0.03f},{-w*0.10f,hr*0.72f,0.03f},0.12f,0.09f,M_TIMBER);b.beam({w*0.30f,0.1f,0.03f},{w*0.10f,hr*0.72f,0.03f},0.12f,0.09f,M_TIMBER);}
    b.sphere({0,hr*0.80f,0.05f},{0.17f,0.17f,0.05f},10,M_TRIM);b.pop();};
  gable(1);gable(-1);
  if(!s.sideRidge){b.push(Tr(0,0,d/2));facade(b,w,H,s.floors,s,r,true);b.pop();for(int e=-1;e<=1;e+=2){b.push(Tr(e*w/2,0,0)*Ry(e*PI/2));facade(b,d,H,s.floors,s,r,false);b.pop();}}
  else {b.push(Tr(-w/2,0,0)*Ry(-PI/2));facade(b,d,H,s.floors,s,r,true);b.pop();for(int e=-1;e<=1;e+=2){b.push(Tr(0,0,e*d/2)*Ry(e>0?0:PI));facade(b,w,H,s.floors,s,r,false);b.pop();}}
  gableRoof(b,w,d,H,tp,0.48f,r,true,1);
  if(s.sideRidge){int m=(int)(d/0.38f);float y=H-0.48f*tp-0.04f;for(int k=0;k<=m;k++)b.addB({{-w/2-0.58f,y-0.10f-0.06f*sinf(k*1.7f),-d/2-0.4f+(d+0.8f)*k/m},FAIRY[k%6],0.045f});}
  float cx=w*0.24f;chimney(b,cx,H+hr-cx*tp-0.4f,-d*0.18f,1.75f,r);
  if(s.dormer){int e=s.sideRidge?-1:1;float x0=e*w*0.27f;float yb=H+hr-fabsf(x0)*tp;b.push(Tr(x0+e*0.35f,yb-0.55f,s.sideRidge?0:0)*Ry(e*PI/2));b.box({0,0.55f,-0.5f},{0.78f,0.95f,0.85f},M_WALL,0.01f);b.push(Tr(0,0,0.35f));window(b,0,0.65f,0.85f,1.0f,false,false,r);b.pop();
    b.triN({-0.78f,1.5f,0.35f},{0.78f,1.5f,0.35f},{0,2.25f,0.35f},{0,0,1},M_WALL);b.push(Tr(0,0,-0.6f));gableRoof(b,1.56f,1.9f,1.5f,0.95f,0.20f,r,false,0,0.26f);b.pop();b.pop();}
  if(s.sideRidge)b.pop();return b;}

inline B makeChurch(uint32_t sd){B b;Rnd r(sd);HouseSpec s{6.2f,9,4.6f,1,0.95f,0,false,false,false,false,sd};float w=s.w,d=s.d,H=s.H,tp=tanf(s.pitch),hr=w/2*tp;
  b.box({0,-0.8f,0},{w/2+0.1f,1.3f,d/2+0.1f},M_STONE);b.box({0,H/2,0},{w/2,H/2,d/2},M_WALL,0.01f);for(int e=-1;e<=1;e+=2)b.triN({-w/2,H,e*d/2},{w/2,H,e*d/2},{0,H+hr,e*d/2},{0,0,(float)e},M_WALL);
  for(int e=-1;e<=1;e+=2){b.push(Tr(e*w/2,0,0)*Ry(e*PI/2));for(int k=-1;k<=1;k++)window(b,k*2.5f,2.6f,0.85f,2.3f,false,true,r);b.addL({{0,2.4f,0.9f},{0,-0.5f,0.86f},WARM*5,10,0.7f});b.pop();}
  gableRoof(b,w,d,H,tp,0.4f,r,true,0);
  float tw=1.75f,tz=d/2+0.9f,TH=9.6f;b.box({0,TH/2-0.5f,tz},{tw,TH/2+0.5f,tw},M_WALL,0.02f);b.box({0,0,tz},{tw+0.12f,0.6f,tw+0.12f},M_STONE);for(int e=-1;e<=1;e+=2)for(int g=-1;g<=1;g+=2)b.box({e*(tw-0.05f),TH/2,tz+g*(tw-0.05f)},{0.14f,TH/2,0.14f},M_TRIM);
  b.box({0,TH,tz},{tw+0.25f,0.14f,tw+0.25f},M_TRIM);b.box({0,TH*0.66f,tz},{tw+0.10f,0.09f,tw+0.10f},M_TRIM);
  for(int k=0;k<4;k++){b.push(Tr(0,0,tz)*Ry(k*PI/2)*Tr(0,0,tw));if(k!=2){b.push(Tr(0,TH*0.82f,0.05f));b.cyl({0,0,0},{0,0,0.10f},1.02f,1.02f,28,M_GOLD);b.cyl({0,0,0.10f},{0,0,0.13f},0.90f,0.90f,28,M_CLOCK);
      for(int i=0;i<12;i++){float a=TAU*i/12;b.box({sinf(a)*0.76f,cosf(a)*0.76f,0.15f},{0.035f,i%3?0.05f:0.09f,0.012f},M_BLACK,0);}b.beam({0,0,0.16f},{0.0f,0.68f,0.16f},0.06f,0.02f,M_BLACK);b.beam({0,0,0.17f},{-0.22f,0.42f,0.17f},0.08f,0.02f,M_BLACK);b.pop();
      window(b,0,TH*0.48f,0.75f,1.5f,false,true,r);b.addL({{0,TH*0.75f,1.0f},{0,-0.2f,0.97f},WARM2*4,11,0.6f});}b.pop();}
  b.push(Tr(0,0,tz+tw));doorSet(b,0,1.3f,2.3f,r,true,true);b.pop();
  // spire
  b.push(Tr(0,TH+0.12f,tz)*Ry(PI/4));b.lathe({{tw*1.52f,0},{tw*0.95f,1.3f},{tw*0.45f,3.6f},{0.05f,6.6f}},4,M_ROOF);b.pop();
  b.push(Tr(0,TH+0.12f,tz)*Ry(PI/4));b.grid(32,14,[&](float u,float v){float a=u*TAU;float sq=1.f/max(fabsf(cosf(fmodf(a,PI/2)-PI/4)),0.7f)*0.72f;float y=v*6.3f;float rr=y<1.3f?mix(tw*1.52f,tw*0.95f,y/1.3f):y<3.6f?mix(tw*0.95f,tw*0.45f,(y-1.3f)/2.3f):mix(tw*0.45f,0.05f,(y-3.6f)/3);
    float e=sqrtf(max(0.f,1-powf(fabsf(2*v-1),8)));float n=0.10f+0.20f*vnoise({cosf(a)*2+5,y*0.9f,sinf(a)*2});rr=rr*sq+n*e*1.1f;return V3{cosf(a+PI/4)*rr,y+0.05f,sinf(a+PI/4)*rr};},M_SNOW,true);b.pop();
  b.sphere({0,TH+6.8f,tz},v3(0.18f),10,M_GOLD);b.beam({0,TH+6.8f,tz},{0,TH+8.2f,tz},0.07f,0.07f,M_GOLD);for(int i=0;i<4;i++){float a=PI*i/4;b.beam({-0.42f*cosf(a),TH+7.8f-0.42f*sinf(a),tz},{0.42f*cosf(a),TH+7.8f+0.42f*sinf(a),tz},0.05f,0.05f,M_GOLD);}
  for(int k=0;k<4;k++)for(int i=0;i<=9;i++){float a=k*PI/2;V3 p{(tw+0.32f),TH-0.18f,(-1+2*i/9.f)*(tw+0.25f)};b.addB({{p.x*cosf(a)+p.z*sinf(a),p.y,tz-p.x*sinf(a)+p.z*cosf(a)},WARM2,0.05f});}
  return b;}

inline B makeStation(uint32_t sd){B b;Rnd r(sd);HouseSpec s{12,5.6f,3.6f,1,0.70f,0,true,false,false,true,sd};b=makeHouse(s);b.x=Xf();
  // long canopy on iron posts in front
  float z=2.8f;b.push(Tr(0,3.15f,z)*Rx(0.12f));b.box({0,0,1.6f},{7.2f,0.07f,1.7f},M_ROOF);b.pillow({-7.2f,0.07f,-0.05f},{14.4f,0,0},{0,0,3.38f},{0,1,0},0.36f,3,40,12);b.pop();
  for(int k=0;k<19;k++)b.sphere({-7.1f+k*0.789f,2.70f,z+3.32f},{0.36f,0.20f,0.03f},8,M_TRIM);icicles(b,{-7.2f,2.62f,z+3.3f},{7.2f,2.62f,z+3.3f},50,r,0.4f);
  for(int k=0;k<6;k++){float x=-6.6f+k*2.64f;b.lathe({{0.16f,0},{0.16f,0.25f},{0.075f,0.35f},{0.06f,2.5f},{0.11f,2.62f},{0.13f,2.85f}},12,M_IRON,{x,0,z+2.9f});b.beam({x,2.2f,z+2.9f},{x-0.6f,2.75f,z+2.9f},0.05f,0.05f,M_IRON);b.beam({x,2.2f,z+2.9f},{x+0.6f,2.75f,z+2.9f},0.05f,0.05f,M_IRON);
    wreath(b,{x,1.95f,z+3.02f},{0,0,1},0.24f,k+77);}
  for(int k=0;k<5;k++){V3 p{-5.3f+k*2.64f,2.45f,z+1.7f};b.sphere(p,{0.17f,0.22f,0.17f},10,M_LAMP);b.cyl(p+V3{0,0.2f,0},p+V3{0,0.55f,0},0.015f,0.015f,5,M_IRON);b.lathe({{0.02f,0.30f},{0.28f,0.16f},{0.30f,0.13f}},12,M_IRON,p);b.addL({p-V3{0,0.35f,0},{0,-1,0},WARM2*7,9,0.35f});}
  for(int k=0;k<=54;k++)b.addB({{-7.1f+k*0.263f,2.46f-0.08f*sinf(k*1.05f),z+3.42f},FAIRY[k%6],0.045f});return b;}

inline B makeStall(uint32_t sd,int kind){B b;Rnd r(sd);float w=3.0f,d=1.7f;
  b.box({0,0.5f,0.45f},{w/2,0.5f,0.32f},M_WOOD);for(int k=0;k<8;k++)b.box({-w/2+0.19f+k*0.374f,0.5f,0.79f},{0.165f,0.46f,0.02f},M_T0);b.box({0,1.03f,0.50f},{w/2+0.12f,0.04f,0.42f},M_WOOD);
  for(int e=-1;e<=1;e+=2){b.box({e*(w/2-0.06f),1.25f,0.62f},{0.06f,1.25f,0.06f},M_TRIM);b.box({e*(w/2-0.06f),1.35f,-d/2+0.1f},{0.06f,1.35f,0.06f},M_TRIM);b.box({e*(w/2-0.04f),1.0f,-0.1f},{0.03f,1.0f,0.7f},M_WOOD);}
  b.box({0,1.2f,-d/2+0.08f},{w/2,1.2f,0.04f},M_WOOD);for(int s=0;s<2;s++)b.box({0,1.25f+s*0.5f,-d/2+0.28f},{w/2-0.1f,0.025f,0.18f},M_WOOD);
  int n=11;for(int k=0;k<n;k++){float x0=-w/2-0.15f+(w+0.3f)*k/n,x1=x0+(w+0.3f)/n;int mt=k&1?M_WHITE:M_T0;b.quad({x0,2.85f,-d/2-0.1f},{x1,2.85f,-d/2-0.1f},{x1,2.36f,1.15f},{x0,2.36f,1.15f},mt);b.quad({x0,2.36f,1.15f},{x1,2.36f,1.15f},{x1,2.18f,1.17f},{x0,2.18f,1.17f},mt);b.sphere({(x0+x1)/2,2.18f,1.16f},{(x1-x0)/2,0.10f,0.02f},8,mt);}
  {V3 o{-w/2-0.12f,2.86f,-d/2-0.08f},ey{0,-0.48f,2.02f};V3 nn=norm(cross(ey,V3{1,0,0}));if(nn.y<0)nn=-nn;b.pillow(o,{w+0.24f,0,0},ey,nn,0.30f,sd,20,14);}
  // goods
  for(int row=0;row<3;row++)for(int k=0;k<11;k++){float x=-w/2+0.25f+k*0.25f;float y=1.09f+row*0.10f,z=0.72f-row*0.20f;int c=r.i(6);int mt=c==0?M_RED:c==1?M_GOLD:c==2?M_GREEN:c==3?M_ORANGE:c==4?M_BLUE:M_CREAM;
    if(kind==0)b.sphere({x,y+0.06f,z},v3(0.095f),10,mt==M_CREAM?M_LACQ:mt);else if(kind==1)b.box({x,y+0.05f,z},{0.09f,r.r(0.05f,0.12f),0.08f},mt);else {b.cyl({x,y-0.02f,z},{x,y+0.15f,z},0.07f,0.085f,10,k&1?M_RED:M_WHITE);b.sphere({x,y+0.16f,z},{0.08f,0.05f,0.08f},8,M_CREAM);}}
  for(int s=0;s<2;s++)for(int k=0;k<9;k++){int c=r.i(5);int mt=c==0?M_RED:c==1?M_GOLD:c==2?M_GREEN:c==3?M_BLUE:M_CREAM;float x=-w/2+0.35f+k*0.29f;float h=r.r(0.08f,0.17f);if(r.f()<0.5f)b.box({x,1.28f+s*0.5f+h,-d/2+0.28f},{0.09f,h,0.09f},mt);else b.sphere({x,1.28f+s*0.5f+0.1f,-d/2+0.28f},v3(0.10f),10,mt);}
  for(int k=0;k<2;k++){V3 p{k?0.8f:-0.8f,1.98f,0.35f};b.sphere(p,{0.12f,0.15f,0.12f},10,M_LAMP);b.cyl(p+V3{0,0.14f,0},p+V3{0,0.6f,0},0.012f,0.012f,5,M_IRON);b.lathe({{0.02f,0.24f},{0.2f,0.12f},{0.21f,0.10f}},12,M_IRON,p);}
  b.addL({{0,1.85f,0.45f},{0,-0.4f,0.9f},WARM2*7.5f,8,0.45f});
  for(int k=0;k<=16;k++)b.addB({{-w/2-0.1f+(w+0.2f)*k/16,2.08f-0.07f*sinf(PI*fract(k/4.f)),1.2f},FAIRY[k%6],0.04f});return b;}

inline B makeLamp(){B b;b.lathe({{0.22f,0},{0.22f,0.10f},{0.15f,0.18f},{0.13f,0.45f},{0.07f,0.55f},{0.055f,2.6f},{0.09f,2.66f},{0.05f,2.75f},{0.13f,2.95f},{0.15f,3.0f}},12,M_IRON);
  b.lathe({{0.11f,3.0f},{0.20f,3.50f}},6,M_LAMP);for(int k=0;k<6;k++){float a=TAU*k/6;b.beam({0.115f*cosf(a),3.0f,0.115f*sinf(a)},{0.21f*cosf(a),3.5f,0.21f*sinf(a)},0.025f,0.025f,M_IRON,{0.3f,0.2f,0.9f});}
  b.lathe({{0.27f,3.48f},{0.25f,3.54f},{0.10f,3.72f},{0.03f,3.80f},{0.04f,3.88f},{0.0f,3.92f}},12,M_IRON);b.grid(12,6,[&](float u,float v){float a=u*TAU,q=v*PI/2;return V3{0.27f*cosf(q)*cosf(a),3.55f+0.26f*sinf(q),0.27f*cosf(q)*sinf(a)};},M_SNOW,true);
  b.beam({-0.42f,2.45f,0},{0.42f,2.45f,0},0.035f,0.035f,M_IRON);wreath(b,{0,2.15f,0.10f},{0,0,1},0.25f,5);
  b.addL({{0,3.25f,0},{0,-1,0},WARM*13.0f,13,0.12f});b.addB({{0,3.25f,0},WARM*1.6f,0.10f});return b;}

// a fir limb pointing along +Z, drooping
inline B makeBough(uint32_t sd,float L,float droop,int stations,float nl,float snow,float wr=0.33f,int sseg=10,int sn=9){B b;Rnd r(sd);
  auto C=[&](float t){return V3{0.25f*sinf(t*3+sd)*t*L*0.12f,-droop*L*powf(t,1.7f)+0.10f*L*powf(t,5),t*L};};
  vector<V3> st;for(int i=0;i<=8;i++)st.push_back(C(i/8.f));for(int i=0;i<8;i++)b.cyl(st[i],st[i+1],0.018f*L*(1.05f-i/8.f),0.018f*L*(1.05f-(i+1)/8.f),5,M_BARK,false);
  auto needles=[&](V3 p,V3 d,float l,float n,float wd){V3 side=norm(cross(V3{0,1,0},d));V3 up=cross(d,side);int k=max(3,(int)(l/(n*0.34f)));
    for(int i=0;i<k;i++){float t=(i+r.f()*0.6f)/k;V3 q=p+d*(l*t);for(int s=-1;s<=1;s+=2){V3 nd=norm(side*(float)s*r.r(0.7f,1.0f)+d*r.r(0.55f,0.95f)+up*r.r(-0.15f,0.45f));float ln=n*(1.05f-0.45f*t)*r.r(0.8f,1.15f);V3 wv=norm(cross(nd,up+side*r.r(-0.5f,0.5f)))*wd;b.triN(q-wv,q+wv,q+nd*ln,norm(up*0.8f+nd*0.35f+V3{0,0.3f,0}),M_NEEDLE);}}
    b.triN(p+d*l*0.85f-side*wd,p+d*l*0.85f+side*wd,p+d*(l+n*0.7f),up,M_NEEDLE);};
  for(int i=0;i<stations;i++){float t=0.06f+0.94f*(i+0.5f)/stations;V3 p=C(t),tg=norm(C(min(1.f,t+0.03f))-C(t-0.03f));V3 sd2=norm(cross({0,1,0},tg));float l=wr*L*powf(1-t,0.62f)*r.r(0.8f,1.12f)*(t<0.18f?t/0.18f*0.6f+0.4f:1)+0.03f*L;
    for(int s=-1;s<=1;s+=2){V3 d=norm(sd2*(float)s*0.85f+tg*r.r(0.55f,0.8f)+V3{0,r.r(-0.16f,0.05f),0});needles(p,d,l,nl,nl*0.115f);}
    if(i%2==0)needles(p,norm(tg+V3{r.r(-.2f,.2f),0.35f,0}),nl*1.2f,nl*0.8f,nl*0.10f);}
  needles(C(0.93f),norm(C(1)-C(0.95f)),0.08f*L,nl,nl*0.12f);
  if(snow>0){int n=sn;for(int i=0;i<n;i++){float t=0.10f+0.84f*(i+r.f()*0.7f)/n;if(r.f()>snow)continue;V3 p=C(t);float wd=wr*L*powf(1-t,0.6f)*r.r(0.40f,0.62f)+0.02f*L;b.push(Tr(p+V3{r.r(-0.3f,0.3f)*wd,0.012f*L,0})*Rx(atanf(droop*1.7f*powf(t,0.7f))));b.sphere({0,0,0},{wd,0.030f*L*r.r(0.8f,1.4f),L*(0.76f/sn)},sseg,M_SNOW,sseg>20?0.26f:sseg>10?0.40f:0.35f,sseg>10?min(2.2f/wd,sseg/(sseg>20?12.f:7.f)):2.2f/wd,sd*31+i);b.pop();}}
  return b;}

inline B makePine(uint32_t sd,float H,bool lit){B b;Rnd r(sd);b.cyl({0,-0.3f,0},{0,H*0.9f,0},H*0.028f,H*0.006f,7,M_BARK,false);
  vector<B> bs;for(int i=0;i<4;i++)bs.push_back(makeBough(sd*7+i,1.0f,0.30f,11,0.115f,0.85f,0.40f));
  int layers=9;for(int k=0;k<layers;k++){float t=(float)k/layers;float y=H*(0.10f+0.84f*t),R=H*0.36f*powf(1-t,0.85f)+H*0.03f;int n=max(5,(int)(11-6*t));
    for(int i=0;i<n;i++){float a=TAU*(i+r.r(-.2f,.2f))/n+k*1.7f;const B&q=bs[r.i(4)];Xf f=Tr(0,y+r.r(-.02f,.02f)*H,0)*Ry(a)*Rx(0.18f-0.35f*t)*Sc(R*r.r(0.9f,1.1f));uint32_t bs0=b.m.p.size();
      for(size_t j=0;j<q.m.p.size();j++){b.m.p.push_back(f.pt(q.m.p[j]));b.m.n.push_back(f.nrm(q.m.n[j]));}b.m.uv.resize(b.m.p.size()*2,0);for(auto id:q.m.idx)b.m.idx.push_back(id+bs0);b.m.mat.insert(b.m.mat.end(),q.m.mat.begin(),q.m.mat.end());
      if(lit&&r.f()<0.75f){float s=r.r(0.55f,0.95f);V3 p=f.pt({0,-0.30f*powf(s,1.7f)+0.05f,s});b.addB({p,FAIRY[r.i(6)],0.045f});}}}
  b.sphere({0,H*0.95f,0},{H*0.016f,H*0.05f,H*0.016f},8,M_SNOW);
  if(lit){b.addB({{0,H*1.0f,0},WARM2*2,0.09f});b.addL({{0,H*0.35f,H*0.33f},{0,0,1},WARM*1.8f,6,0.f});}
  return b;}

// giant glass bauble with a home inside; hangs from local origin
inline B makeBaubleHome(uint32_t sd,float R,float chain,bool home){B b;Rnd r(sd);V3 c{0,-chain-R*1.18f,0};
  int links=(int)(chain/0.34f);for(int i=0;i<links;i++){V3 p{0,-0.17f-i*chain/links,0};b.torus(p,i&1?V3{1,0,0}:V3{0,0,1},0.13f,0.032f,10,6,M_GOLD);}
  b.lathe({{0.06f,R*1.20f},{R*0.13f,R*1.18f},{R*0.21f,R*1.13f},{R*0.22f,R*0.95f},{R*0.30f,R*0.93f}},20,M_GOLD,c);b.torus(c+V3{0,R*1.24f,0},{0,0,1},R*0.09f,R*0.018f,12,6,M_GOLD);
  b.sphere(c,v3(R),64,M_BAUBLE);
  if(!home){for(int k=-1;k<=1;k++)b.torus(c+V3{0,k*R*0.30f,0},{0,1,0},R*sqrtf(1-0.09f*k*k)+0.005f,R*0.022f,48,6,M_GOLD);}
  else {b.torus(c+V3{0,-R*0.42f,0},{0,1,0},R*0.915f,R*0.035f,48,6,M_GOLD);b.torus(c+V3{0,R*0.52f,0},{0,1,0},R*0.862f,R*0.028f,48,6,M_GOLD);
    int nw=7;for(int k=0;k<nw;k++){float a=TAU*k/nw;V3 d{sinf(a),0.06f,cosf(a)};d=norm(d);b.push(Frame(c+d*(R*0.985f),d));float q=R*0.21f;
      if(k==0){b.box({0,-R*0.10f,0.0f},{q*0.8f,q*1.5f,0.10f},M_WOOD);b.quad({-q*.5f,0,0.105f},{q*.5f,0,0.105f},{q*.5f,q*0.9f,0.105f},{-q*.5f,q*0.9f,0.105f},M_WINDOW);b.box({-q*.9f,-R*0.10f,0.02f},{0.05f,q*1.6f,0.13f},M_GOLD);b.box({q*.9f,-R*0.10f,0.02f},{0.05f,q*1.6f,0.13f},M_GOLD);b.box({0,-R*0.10f+q*1.58f,0.02f},{q,0.05f,0.13f},M_GOLD);}
      else{b.cyl({0,0,-0.15f},{0,0,0.05f},q,q,24,M_WINDOW);b.torus({0,0,0.06f},{0,0,1},q,q*0.13f,24,8,M_GOLD);b.box({0,0,0.07f},{q,0.022f,0.02f},M_GOLD,0.004f);b.box({0,0,0.07f},{0.022f,q,0.02f},M_GOLD,0.004f);b.pillow({-q*0.8f,-q*1.02f,0.0f},{q*1.6f,0,0},{0,0,0.25f},{0,1,0},0.13f,k,8,5);}
      if(k%2==0)b.addL({{0,0,0.8f},{0,0,1},WARM*4.2f,9,0.7f});b.pop();}
    // balcony ring + rail
    b.lathe({{R*0.90f,-R*0.46f},{R*1.24f,-R*0.44f},{R*1.24f,-R*0.40f},{R*0.90f,-R*0.40f}},48,M_WOOD,c);for(int k=0;k<28;k++){float a=TAU*k/28;b.cyl(c+V3{R*1.21f*cosf(a),-R*0.42f,R*1.21f*sinf(a)},c+V3{R*1.21f*cosf(a),-R*0.12f,R*1.21f*sinf(a)},0.025f,0.025f,5,M_GOLD);
      b.addB({c+V3{R*1.25f*cosf(a),-R*0.13f,R*1.25f*sinf(a)},FAIRY[k%6],0.05f});}b.torus(c+V3{0,-R*0.12f,0},{0,1,0},R*1.21f,0.035f,56,6,M_GOLD);
    b.grid(48,6,[&](float u,float v){float a=u*TAU;float rr=mix(R*0.99f,R*1.19f,v);float e=sqrtf(max(0.f,1-powf(fabsf(2*v-1),4)));return c+V3{rr*cosf(a),-R*0.40f+0.13f*e*(0.7f+0.6f*vnoise({cosf(a)*4,3,sinf(a)*4})),rr*sinf(a)};},M_SNOW,true);}
  // snow cap
  b.grid(40,14,[&](float u,float v){float a=u*TAU;float edge=0.62f+0.17f*vnoise({cosf(a)*2.2f+sd,1,sinf(a)*2.2f})+0.05f*sinf(a*5+sd);float q=mix(0.26f,edge,v)*1.02f;float e=sqrtf(max(0.f,1-powf(v,5)));float rr=R*(1.004f+0.085f*e);return c+V3{sinf(q)*cosf(a),cosf(q),sinf(q)*sinf(a)}*rr;},M_SNOW,true);
  return b;}

inline B makeStarTop(){B b;float R=5.4f,ri=2.3f,T=1.5f; // faceted five-point star, faces +-Z
  for(int k=0;k<5;k++){float a0=PI/2+TAU*k/5,a1=a0+TAU/10,am=a0-TAU/10;V3 tip{cosf(a0)*R,sinf(a0)*R,0},i1{cosf(a1)*ri,sinf(a1)*ri,0},i0{cosf(am)*ri,sinf(am)*ri,0};
    for(int s=-1;s<=1;s+=2){V3 c{0,0,s*T};b.tri(c,tip,i1,M_STAR);b.tri(c,i0,tip,M_STAR);b.beam(c,tip,0.13f,0.13f,M_GOLD);b.beam(c,i1,0.10f,0.10f,M_GOLD);}b.beam(tip,i1,0.17f,0.17f,M_GOLD);b.beam(tip,i0,0.17f,0.17f,M_GOLD);b.sphere(tip,v3(0.2f),10,M_GOLD);b.addB({tip,WARM2*2.4f,0.25f});
    for(int e=0;e<2;e++)for(int j=1;j<=7;j++)b.addB({mix(tip,e?i1:i0,j/8.f)+V3{0,0,0.0f},WARM2*1.5f,0.09f});}
  b.lathe({{0.9f,-9.2f},{0.55f,-7.5f},{0.4f,-5.6f},{0.75f,-5.2f},{0.4f,-4.6f},{0.3f,-2.3f}},16,M_GOLD);
  for(int k=0;k<4;k++){float a0=PI/2+TAU*k/5;(void)a0;}
  return b;}

// toy-like villagers: big heads, bell coats, mittens
inline B makePersonBody(uint32_t sd,int kind){B b;Rnd r(sd);bool dress=kind&1;
  if(dress)b.lathe({{0.0f,0.29f},{0.33f,0.30f},{0.345f,0.36f},{0.29f,0.58f},{0.235f,0.80f},{0.225f,0.98f},{0.17f,1.12f},{0.08f,1.17f}},22,M_T0);else b.lathe({{0.0f,0.37f},{0.235f,0.38f},{0.265f,0.46f},{0.255f,0.68f},{0.25f,0.92f},{0.185f,1.10f},{0.08f,1.16f}},22,M_T0);
  if(dress){b.torus({0,0.325f,0},{0,1,0},0.335f,0.045f,26,8,M_WHITE);}else b.torus({0,0.70f,0},{0,1,0},0.250f,0.026f,22,6,M_BLACK);
  for(int k=0;k<3;k++)b.sphere({0,0.62f+k*0.145f,dress?0.285f-k*0.022f:0.258f},v3(0.021f),8,M_GOLD);
  b.torus({0,1.155f,0},{0,1,0},0.135f,0.070f,20,10,M_T1);b.beam({0.09f,1.12f,0.17f},{0.15f,0.74f,0.285f},0.115f,0.045f,M_T1,{0,0,1});
  V3 h{0,1.39f,0};b.sphere(h,{0.205f,0.205f,0.20f},24,M_SKIN);b.sphere(h+V3{0,-0.015f,0.205f},v3(0.028f),8,M_FACE);for(int s=-1;s<=1;s+=2){b.sphere(h+V3{s*0.073f,0.030f,0.183f},{0.019f,0.025f,0.014f},8,M_BLACK);b.sphere(h+V3{s*0.115f,-0.045f,0.158f},{0.036f,0.026f,0.018f},8,M_FACE);b.sphere(h+V3{s*0.205f,0.0f,-0.01f},{0.02f,0.04f,0.03f},6,M_SKIN);}
  if(kind%3!=2){b.sphere(h+V3{0,-0.004f,-0.030f},{0.216f,0.204f,0.194f},20,M_HAIR,0.05f,14,sd);for(int q=0;q<9;q++){float a=PI*(1.08f+0.84f*q/8);b.sphere(h+V3{cosf(a)*0.168f,-0.118f-0.018f*(q&1),sinf(a)*0.150f-0.020f},{0.050f,0.066f,0.046f},8,M_HAIR,0.08f,18,sd+q);}}
  if(kind%3==0){b.grid(22,8,[&](float u,float v){float a=u*TAU,q=v*PI/2;return h+V3{0.222f*cosf(q)*cosf(a),0.055f+0.215f*sinf(q),0.222f*cosf(q)*sinf(a)};},M_T2,true);b.torus(h+V3{0,0.075f,0},{0,1,0},0.212f,0.040f,22,8,M_T1);b.sphere(h+V3{0,0.31f,0},v3(0.075f),12,M_T1,0.25f,20);}
  else if(kind%3==1){b.grid(22,10,[&](float u,float v){float a=u*TAU;float rr=0.215f*powf(1-v,0.8f)+0.02f;return h+V3{rr*cosf(a)+0.11f*v*v,0.06f+0.44f*v-0.10f*v*v*v,rr*sinf(a)-0.10f*v*v};},M_RED,true);b.sphere(h+V3{0.115f,0.40f,-0.105f},v3(0.065f),12,M_WHITE);b.torus(h+V3{0,0.075f,0},{0,1,0},0.210f,0.050f,22,8,M_WHITE);}
  else {b.sphere(h+V3{0,0.02f,-0.045f},{0.228f,0.222f,0.205f},16,M_FUR);b.lathe({{0.30f,0.095f},{0.31f,0.115f},{0.205f,0.125f},{0.195f,0.27f},{0.0f,0.29f}},22,M_T2,h);b.torus(h+V3{0,0.145f,0},{0,1,0},0.203f,0.022f,22,6,M_T1);}
  if(kind>=4){b.push(Tr(0,0.80f,0.42f));int m=kind==4?M_RED:M_GREEN;b.box({0,0,0},{0.19f,0.14f,0.14f},m);b.box({0,0,0},{0.03f,0.146f,0.146f},M_GOLD,0.004f);b.box({0,0,0},{0.196f,0.146f,0.028f},M_GOLD,0.004f);b.sphere({0.06f,0.165f,0},{0.07f,0.03f,0.035f},8,M_GOLD);b.sphere({-0.06f,0.165f,0},{0.07f,0.03f,0.035f},8,M_GOLD);b.pop();}
  return b;}
inline B makeLeg(){B b;b.cyl({0,0.05f,0},{0,-0.24f,0},0.085f,0.075f,10,M_T3);b.cyl({0,-0.20f,0},{0,-0.39f,0},0.092f,0.085f,10,M_BLACK);b.torus({0,-0.20f,0},{0,1,0},0.085f,0.022f,12,6,M_WHITE);b.sphere({0,-0.385f,0.05f},{0.088f,0.062f,0.145f},10,M_BLACK);return b;}
inline B makeArm(){B b;b.sphere({0,0,0},v3(0.088f),10,M_T0);b.cyl({0,0.0f,0},{0,-0.20f,0.02f},0.086f,0.078f,10,M_T0);b.cyl({0,-0.19f,0.02f},{0,-0.36f,0.07f},0.078f,0.074f,10,M_T0);b.torus({0,-0.36f,0.07f},{0,1,-0.3f},0.066f,0.024f,12,6,M_WHITE);b.sphere({0,-0.43f,0.09f},{0.062f,0.075f,0.066f},10,M_T1);return b;}
inline B makeBarrel(uint32_t sd){B b;Rnd r(sd);for(int k=0;k<2;k++){V3 o{k*0.72f,0,k*0.2f};b.lathe({{0.24f,0},{0.30f,0.22f},{0.315f,0.42f},{0.30f,0.62f},{0.25f,0.82f}},18,M_WOOD,o);for(float y:{0.12f,0.30f,0.55f,0.72f})b.torus(o+V3{0,y,0},{0,1,0},0.285f+0.03f*(1-fabsf(y-0.42f)*2.5f),0.018f,20,6,M_IRON);if(k)for(int i=0;i<26;i++)b.sphere(o+V3{r.r(-0.18f,0.18f),0.82f+r.r(0,0.09f),r.r(-0.18f,0.18f)},v3(0.062f),8,i%3?M_RED:M_GREEN);else b.pillow(o+V3{-0.24f,0.80f,-0.24f},{0.48f,0,0},{0,0,0.48f},{0,1,0},0.14f,sd,8,8);}return b;}
inline B makeSnowHeap(uint32_t sd){B b;Rnd r(sd);for(int i=0;i<4;i++)b.sphere({r.r(-0.7f,0.7f),-0.05f,r.r(-0.35f,0.35f)},{r.r(0.45f,0.8f),r.r(0.22f,0.42f),r.r(0.35f,0.55f)},16,M_SNOW,0.22f,2.2f,sd+i);return b;}
inline B makeSnowman(){B b;b.sphere({0,0.42f,0},{0.52f,0.46f,0.52f},22,M_SNOW,0.05f,3);b.sphere({0,1.08f,0},v3(0.36f),20,M_SNOW,0.05f,3);b.sphere({0,1.58f,0},v3(0.25f),18,M_SNOW,0.04f,3);
  b.cyl({0,1.58f,0.22f},{0,1.54f,0.52f},0.045f,0.004f,8,M_ORANGE);for(int s=-1;s<=1;s+=2)b.sphere({s*0.085f,1.65f,0.225f},v3(0.028f),8,M_BLACK);for(int k=0;k<5;k++){float a=-0.9f+k*0.45f;b.sphere({sinf(a)*0.12f,1.49f-0.03f*cosf(a*1.4f)+0.03f,0.215f},v3(0.017f),6,M_BLACK);}for(int k=0;k<3;k++)b.sphere({0,0.95f+k*0.14f,0.34f},v3(0.033f),8,M_BLACK);
  b.torus({0,1.37f,0},{0,1,0},0.23f,0.065f,20,8,M_RED);b.beam({0.14f,1.34f,0.2f},{0.2f,0.92f,0.36f},0.13f,0.04f,M_RED);b.lathe({{0.33f,1.76f},{0.33f,1.79f},{0.20f,1.80f},{0.19f,2.12f},{0,2.14f}},20,M_BLACK);b.torus({0,1.83f,0},{0,1,0},0.20f,0.025f,20,6,M_RED);
  for(int s=-1;s<=1;s+=2){b.cyl({s*0.3f,1.15f,0},{s*0.85f,1.42f,0.1f},0.022f,0.012f,5,M_BARK);b.cyl({s*0.7f,1.35f,0.08f},{s*0.82f,1.58f,0.1f},0.012f,0.006f,4,M_BARK);}return b;}
inline B makeGifts(uint32_t sd){B b;Rnd r(sd);int mats[6]={M_RED,M_GREEN,M_GOLD,M_BLUE,M_CREAM,M_WHITE};for(int k=0;k<7;k++){float s=r.r(0.16f,0.38f),h=s*r.r(0.6f,1.2f);V3 p{r.r(-0.8f,0.8f),h+(k>4?0.55f:0),r.r(-0.6f,0.6f)};if(k>4)p=p*V3{0.45f,1,0.45f};b.push(Tr(p)*Ry(r.r(0,3)));int m0=r.i(6),m1=(m0+1+r.i(4))%6;b.box({0,0,0},{s,h,s},mats[m0]);b.box({0,0,0},{s*0.14f,h+0.012f,s+0.012f},mats[m1],0.005f);b.box({0,0,0},{s+0.012f,h+0.012f,s*0.14f},mats[m1],0.005f);
    b.sphere({s*0.18f,h+0.05f,0},{s*0.22f,0.06f,s*0.10f},8,mats[m1]);b.sphere({-s*0.18f,h+0.05f,0},{s*0.22f,0.06f,s*0.10f},8,mats[m1]);b.pop();}return b;}
inline B makeBench(){B b;for(int k=0;k<4;k++)b.box({0,0.46f,-0.18f+k*0.12f},{0.85f,0.02f,0.05f},M_WOOD);for(int k=0;k<3;k++)b.box({0,0.62f+k*0.14f,-0.27f-k*0.03f},{0.85f,0.05f,0.02f},M_WOOD);for(int s=-1;s<=1;s+=2){b.beam({s*0.7f,0,0.2f},{s*0.7f,0.46f,0.15f},0.05f,0.05f,M_IRON);b.beam({s*0.7f,0,-0.3f},{s*0.7f,0.95f,-0.34f},0.05f,0.05f,M_IRON);b.beam({s*0.7f,0.44f,-0.25f},{s*0.7f,0.44f,0.22f},0.05f,0.05f,M_IRON);}
  b.pillow({-0.85f,0.48f,-0.24f},{1.7f,0,0},{0,0,0.48f},{0,1,0},0.12f,4,16,8);b.pillow({-0.85f,0.94f,-0.36f},{1.7f,0,0},{0,0,0.07f},{0,1,0},0.07f,5,16,4);return b;}
inline B makeFencePost(){B b;b.cyl({0,-0.4f,0},{0,1.02f,0},0.075f,0.065f,8,M_WOOD);b.sphere({0,1.06f,0},{0.13f,0.10f,0.13f},10,M_SNOW,0.15f,6);return b;}
inline B makeSleeper(){B b;b.box({0,0,0},{1.05f,0.07f,0.13f},M_BARK,0.02f);return b;}
inline B makeUnderBeam(){B b;b.box({0,0,0},{0.16f,0.24f,0.5f},M_BARK,0.03f);return b;}

// ---- the Ember Express. Local: +Z forward, wheels on y=0 -----------------------------------------------------------
// wheels are separate rolling instances: cars only record where their axles sit
struct Axle{int car;float z,R,hw;};inline vector<Axle> gAxles;inline int gCar=0;
inline void wheelSet(B&,float z,float R,float hw,bool){gAxles.push_back({gCar,z,R,hw});}
inline B makeAxle(float R,float hw,int spokes){B b;for(int s=-1;s<=1;s+=2){b.torus({s*hw,0,0},{1,0,0},R*0.88f,R*0.12f,30,8,M_IRON);b.torus({s*(hw+0.03f),0,0},{1,0,0},R*0.76f,R*0.05f,30,6,M_RED);for(int k=0;k<spokes;k++){float a=TAU*k/spokes;b.beam({s*hw,0,0},{s*hw,sinf(a)*R*0.8f,cosf(a)*R*0.8f},0.05f,R*0.085f,M_RED,{1,0,0});}
  b.cyl({s*(hw-0.05f),0,0},{s*(hw+0.09f),0,0},R*0.17f,R*0.13f,12,M_GOLD);if(R>0.5f){b.cyl({s*(hw-0.02f),0,0.22f},{s*(hw+0.20f),0,0.22f},0.055f,0.05f,10,M_GOLD);b.box({s*hw,0,-0.30f},{0.05f,0.17f,0.12f},M_RED);}}b.cyl({-hw,0,0},{hw,0,0},0.05f,0.05f,8,M_IRON);return b;}
inline B makeSideRod(){B b;for(int s=-1;s<=1;s+=2){b.beam({s*0.95f,0,-1.40f},{s*0.95f,0,1.40f},0.045f,0.10f,M_GOLD,{1,0,0});for(int k=-1;k<=1;k++)b.cyl({s*0.91f,0,k*1.32f},{s*0.99f,0,k*1.32f},0.085f,0.085f,12,M_GOLD);}return b;}
inline B makeMainRod(){B b;b.beam({0,0,0},{0,0,1},0.05f,0.085f,M_RAIL,{1,0,0});return b;}   // unit length, stretched between crank and crosshead
inline B makeLoco(){B b;gCar=0;float R=0.56f;b.box({0,0.98f,0.1f},{0.88f,0.13f,3.2f},M_BLACK);b.box({0,1.13f,0.1f},{1.02f,0.045f,3.25f},M_RED);for(int s=-1;s<=1;s+=2)b.box({s*1.03f,1.13f,0.1f},{0.015f,0.05f,3.25f},M_GOLD,0.004f);
  for(int k=0;k<3;k++)wheelSet(b,-1.7f+k*1.32f,R,0.78f,true);wheelSet(b,2.35f,0.36f,0.70f,false);
  for(int s=-1;s<=1;s+=2){b.beam({s*1.03f,0.74f,1.0f},{s*1.03f,0.74f,1.8f},0.05f,0.05f,M_RAIL,{1,0,0});b.cyl({s*0.95f,0.74f,1.75f},{s*0.95f,0.74f,2.75f},0.23f,0.23f,16,M_RED);b.torus({s*0.95f,0.74f,2.75f},{0,0,1},0.20f,0.035f,16,6,M_GOLD);}
  // boiler
  b.cyl({0,1.98f,-0.9f},{0,1.98f,2.55f},0.80f,0.80f,36,M_LACQ,false);b.cyl({0,1.98f,2.55f},{0,1.98f,3.0f},0.84f,0.84f,36,M_BLACK);b.cyl({0,1.98f,3.0f},{0,1.98f,3.08f},0.70f,0.62f,30,M_IRON);
  for(int k=0;k<5;k++)b.torus({0,1.98f,-0.75f+k*0.82f},{0,0,1},0.81f,0.030f,36,6,M_GOLD);wreath(b,{0,1.98f,3.14f},{0,0,1},0.50f,12);
  // chimney, domes, bell
  b.lathe({{0.30f,2.62f},{0.24f,2.80f},{0.22f,3.45f},{0.30f,3.62f},{0.40f,3.85f},{0.42f,3.95f},{0.34f,3.97f},{0.28f,3.80f}},22,M_BLACK,{0,0,2.35f});b.torus({0,3.92f,2.35f},{0,1,0},0.41f,0.035f,24,6,M_GOLD);b.torus({0,2.85f,2.35f},{0,1,0},0.25f,0.03f,24,6,M_GOLD);
  b.lathe({{0.36f,2.66f},{0.34f,2.95f},{0.27f,3.14f},{0.10f,3.25f},{0,3.27f}},22,M_GOLD,{0,0,1.05f});b.lathe({{0.30f,2.66f},{0.29f,2.9f},{0.2f,3.04f},{0,3.1f}},20,M_LACQ,{0,0,0.0f});b.lathe({{0.17f,2.92f},{0.15f,3.0f},{0.10f,3.14f},{0.0f,3.2f}},16,M_GOLD,{0,0,1.72f});b.torus({0,3.05f,1.72f},{0,0,1},0.23f,0.02f,16,6,M_IRON);
  b.pillow({-0.42f,2.71f,-0.85f},{0.84f,0,0},{0,0,0.55f},{0,1,0},0.12f,8,10,8);
  // cab
  float cz=-2.15f;b.box({0,1.75f,cz},{1.02f,0.62f,0.98f},M_LACQ);for(int s=-1;s<=1;s+=2){b.box({s*0.96f,2.75f,cz+0.9f},{0.06f,0.45f,0.07f},M_LACQ);b.box({s*0.96f,2.75f,cz-0.9f},{0.06f,0.45f,0.07f},M_LACQ);b.box({s*0.96f,2.75f,cz},{0.05f,0.45f,0.05f},M_LACQ);
    b.quad({s*0.93f,2.36f,cz-0.85f},{s*0.93f,2.36f,cz+0.85f},{s*0.93f,3.15f,cz+0.85f},{s*0.93f,3.15f,cz-0.85f},M_TRAINWIN);b.box({s*1.03f,1.75f,cz},{0.012f,0.44f,0.78f},M_GOLD,0.004f);b.box({s*1.04f,1.75f,cz},{0.012f,0.40f,0.74f},M_LACQ,0.004f);}
  b.box({0,2.75f,cz+0.93f},{0.96f,0.45f,0.04f},M_LACQ);for(int s=-1;s<=1;s+=2)b.cyl({s*0.62f,2.80f,cz+0.95f},{s*0.62f,2.80f,cz+1.0f},0.2f,0.2f,16,M_TRAINWIN);
  b.grid(14,10,[&](float u,float v){float x=(2*u-1)*1.22f;return V3{x,3.22f+0.30f*(1-powf(fabsf(2*u-1),2.2f)),cz-1.15f+2.4f*v};},M_BLACK);b.grid(18,12,[&](float u,float v){float t=2*u-1,w=2*v-1;float x=t*1.18f;float e=sqrtf(max(0.f,(1-powf(fabsf(t),8))*(1-powf(fabsf(w),8))));return V3{x,3.23f+0.30f*(1-powf(fabsf(t),2.2f))+0.24f*e*(0.8f+0.4f*vnoise({x*2,0,w*3})),cz-1.12f+2.34f*v};},M_SNOW);
  // cowcatcher + buffer + headlamp
  b.box({0,1.0f,3.35f},{1.05f,0.16f,0.08f},M_RED);for(int k=-4;k<=4;k++)b.beam({k*0.22f,0.92f,3.4f},{k*0.10f,0.18f,4.05f},0.06f,0.06f,M_GOLD);b.beam({-0.9f,0.92f,3.42f},{0,0.15f,4.1f},0.07f,0.07f,M_RED);b.beam({0.9f,0.92f,3.42f},{0,0.15f,4.1f},0.07f,0.07f,M_RED);
  b.cyl({0,2.98f,2.75f},{0,2.98f,3.22f},0.24f,0.29f,20,M_GOLD);b.cyl({0,2.98f,3.215f},{0,2.98f,3.225f},0.25f,0.25f,20,M_HEADLAMP);b.addS({0,4.05f,2.35f});
  b.addB({{0,2.98f,3.22f},WARM2*5,0.25f});
  for(int s=-1;s<=1;s+=2)for(int k=0;k<14;k++)b.addB({{s*0.86f,2.34f-0.07f*sinf(PI*fract(k/3.5f)),-0.85f+k*0.27f},FAIRY[k%6],0.035f});
  return b;}
inline B makeTender(){B b;gCar=1;for(int k=0;k<2;k++)wheelSet(b,-0.75f+k*1.5f,0.40f,0.74f,false);b.box({0,0.98f,0},{0.86f,0.12f,1.5f},M_BLACK);b.box({0,1.62f,0},{1.0f,0.54f,1.4f},M_LACQ);for(int s=-1;s<=1;s+=2){b.box({s*1.01f,1.62f,0},{0.012f,0.38f,1.18f},M_GOLD,0.004f);b.box({s*1.02f,1.62f,0},{0.012f,0.34f,1.14f},M_LACQ,0.004f);}b.torus({0,2.16f,0},{0,1,0},0.01f,0.01f,4,4,M_GOLD);
  Rnd r(5);for(int k=0;k<60;k++)b.sphere({r.r(-0.75f,0.75f),2.12f+r.r(0,0.2f),r.r(-1.1f,1.1f)},v3(r.r(0.10f,0.2f)),6,M_BLACK,0.3f,6,k);b.pillow({-0.6f,2.28f,-0.9f},{1.2f,0,0},{0,0,1.7f},{0,1,0},0.12f,3);return b;}
// open wagon with the glass lantern that carries the Ember
inline B makeEmberCar(){B b;gCar=2;for(int k=0;k<2;k++)wheelSet(b,-1.35f+k*2.7f,0.40f,0.74f,false);b.box({0,0.98f,0},{0.90f,0.12f,2.2f},M_BLACK);b.box({0,1.16f,0},{1.08f,0.07f,2.25f},M_WOOD);for(int s=-1;s<=1;s+=2)b.box({s*1.09f,1.16f,0},{0.02f,0.08f,2.27f},M_GOLD,0.006f);
  b.lathe({{1.0f,1.22f},{1.0f,1.34f},{0.80f,1.44f},{0.74f,1.60f},{0.86f,1.68f},{0.86f,1.76f}},28,M_GOLD);
  for(int k=0;k<8;k++){float a=TAU*(k+0.5f)/8;b.beam({0.80f*cosf(a),1.76f,0.80f*sinf(a)},{0.92f*cosf(a),3.05f,0.92f*sinf(a)},0.06f,0.06f,M_GOLD,{0.3f,0.1f,1});}
  b.torus({0,2.4f,0},{0,1,0},0.87f,0.025f,40,6,M_GOLD);b.torus({0,3.05f,0},{0,1,0},0.94f,0.05f,40,8,M_GOLD);b.lathe({{1.02f,3.07f},{0.9f,3.22f},{0.55f,3.55f},{0.22f,3.78f},{0.16f,3.95f},{0.22f,4.02f},{0.10f,4.12f},{0,4.16f}},28,M_GOLD);
  b.torus({0,4.3f,0},{1,0,0},0.16f,0.025f,16,6,M_GOLD);b.sphere({0,2.35f,0},v3(0.36f),24,M_EMBER,0.12f,5);for(int s=-1;s<=1;s+=2)for(int e=-1;e<=1;e+=2){b.cyl({s*0.92f,1.2f,e*1.95f},{s*0.92f,1.75f,e*1.95f},0.05f,0.04f,8,M_GOLD);b.sphere({s*0.92f,1.82f,e*1.95f},v3(0.085f),10,M_GOLD);}
  b.push(Tr(0,1.23f,1.55f)*Sc(0.62f));Rnd r(9);b.pop();for(int s=-1;s<=1;s+=2)b.pillow({-0.95f,1.22f,s*1.62f-0.45f},{1.9f,0,0},{0,0,0.9f},{0,1,0},0.13f,s+4,16,8);return b;}
inline B makeCoach(int kind){B b;gCar=3+kind;Rnd r(kind+3);for(int k=0;k<4;k++)wheelSet(b,(k<2?-2.5f:1.7f)+(k&1)*0.95f,0.38f,0.74f,false);b.box({0,0.96f,0},{0.92f,0.13f,3.35f},M_BLACK);b.box({0,1.62f,0},{1.10f,0.55f,3.3f},M_T0);b.box({0,2.95f,0},{1.10f,0.16f,3.3f},M_T1);for(int s=-1;s<=1;s+=2){b.box({s*1.10f,2.14f,0},{0.03f,0.035f,3.32f},M_GOLD,0.008f);b.box({s*1.10f,1.12f,0},{0.03f,0.03f,3.32f},M_GOLD,0.008f);
    for(int k=0;k<7;k++)b.box({s*1.05f,2.5f,-3.24f+k*1.08f},{0.055f,0.36f,k==0||k==6?0.06f:0.14f},M_T1);b.quad({s*1.03f,2.15f,-3.24f},{s*1.03f,2.15f,3.24f},{s*1.03f,2.8f,3.24f},{s*1.03f,2.8f,-3.24f},M_COACHWIN);
    b.addL({{s*1.5f,2.45f,-1.6f},{(float)s,-0.4f,0},WARM2*4.5f,8,0.7f});b.addL({{s*1.5f,2.45f,1.6f},{(float)s,-0.4f,0},WARM2*4.5f,8,0.7f});
    for(int k=0;k<24;k++)b.addB({{s*1.17f,3.0f-0.08f*sinf(PI*fract(k/4.f)),-3.2f+k*0.278f},FAIRY[k%6],0.035f});}
  for(int e=-1;e<=1;e+=2)b.box({0,2.5f,e*3.25f},{1.08f,0.40f,0.05f},M_T0);
  b.grid(14,4,[&](float u,float v){float t=2*u-1;return V3{t*1.24f,3.09f+0.32f*(1-powf(fabsf(t),2.3f)),-3.5f+7*v};},M_BLACK);b.grid(18,30,[&](float u,float v){float t=2*u-1,w=2*v-1;float e=sqrtf(max(0.f,(1-powf(fabsf(t),8))*(1-powf(fabsf(w),20))));return V3{t*1.21f,3.10f+0.32f*(1-powf(fabsf(t),2.3f))+0.25f*e*(0.7f+0.6f*vnoise({t*2,(float)kind,w*7})),-3.47f+6.94f*v};},M_SNOW);
  b.sphere({0,1.9f,-3.36f},v3(0.09f),8,M_RED);return b;}

// one viaduct bay, spans z in [-8,8], deck top at y=0
inline B makeViaductBay(){B b;float W=1.9f,Z=8.02f;b.box({0,-0.35f,0},{W,0.33f,Z},M_STONE,0.02f);b.box({0,-0.78f,0},{W*0.95f,0.12f,Z},M_STONE,0.02f);
  for(int s=-1;s<=1;s+=2){b.box({s*(W-0.12f),0.28f,0},{0.14f,0.36f,Z},M_STONE,0.03f);b.pillow({s*(W-0.12f)-0.17f,0.62f,-Z},{0.34f,0,0},{0,0,2*Z},{0,1,0},0.18f,s+3,6,44);b.pillow({s*0.95f-0.42f,-0.02f,-Z},{0.8f,0,0},{0,0,2*Z},{0,1,0},0.16f,s+9,8,44);}
  const int n=26;const float R=6.7f;auto Y=[&](float z){return -1.35f-R*(1-sqrtf(max(0.f,1-z*z/(R*R))))*1.12f;};
  for(int k=0;k<n;k++){float z0=-R+2*R*k/n,z1=-R+2*R*(k+1)/n;for(int s=-1;s<=1;s+=2){b.quad({s*W*0.88f,-0.8f,z0},{s*W*0.88f,-0.8f,z1},{s*W*0.88f,Y(z1),z1},{s*W*0.88f,Y(z0),z0},M_STONE);b.beam({s*W*0.90f,Y(z0)+0.16f,z0},{s*W*0.90f,Y(z1)+0.16f,z1},0.16f,0.34f,M_BRICK,{1,0,0});}b.quad({-W*0.88f,Y(z0),z0},{W*0.88f,Y(z0),z0},{W*0.88f,Y(z1),z1},{-W*0.88f,Y(z1),z1},M_STONE);}
  b.box({0,-27,-8},{W*0.92f,26.4f,1.32f},M_STONE,0.05f);b.box({0,-9.0f,-8},{W*1.10f,0.24f,1.62f},M_STONE,0.04f);b.pillow({-W*1.1f,-8.76f,-9.6f},{W*2.2f,0,0},{0,0,3.2f},{0,1,0},0.22f,9);return b;}

inline B makeSleigh(){B b;for(int s=-1;s<=1;s+=2){vector<V3> P;for(int i=0;i<=16;i++){float t=i/16.f;P.push_back({s*0.62f,0.12f+(t>0.78f?powf((t-0.78f)/0.22f,2)*0.9f:0),-1.9f+4.2f*t});}b.tube(P,0.05f,6,M_GOLD);for(int k=0;k<3;k++)b.beam({s*0.62f,0.12f,-1.2f+k*1.1f},{s*0.5f,0.6f,-1.2f+k*1.1f},0.05f,0.05f,M_GOLD);}
  b.grid(10,16,[&](float u,float v){float z=-1.7f+3.2f*v;float a=(u-0.5f)*PI*1.05f;float k=1+0.35f*powf(1-v,3);return V3{sinf(a)*0.78f,0.62f+(1-cosf(a))*0.75f*k,z};},M_LACQ);b.sphere({0,1.35f,-1.0f},{0.66f,0.8f,0.62f},16,M_RED,0.15f,2);b.sphere({0,1.55f,0.0f},{0.36f,0.50f,0.32f},14,M_RED);b.sphere({0,2.15f,0.02f},v3(0.2f),12,M_SKIN);b.sphere({0,2.03f,0.14f},{0.19f,0.24f,0.14f},10,M_WHITE);b.lathe({{0.22f,2.24f},{0.13f,2.46f},{0.02f,2.62f}},12,M_RED,{0,0,0});b.torus({0,2.24f,0},{0,1,0},0.2f,0.05f,14,6,M_WHITE);return b;}
inline B makeReindeer(){B b;b.sphere({0,1.05f,0},{0.24f,0.28f,0.62f},14,M_FUR);b.cyl({0,1.2f,0.45f},{0,1.68f,0.80f},0.15f,0.11f,8,M_FUR);b.sphere({0,1.78f,0.95f},{0.12f,0.13f,0.24f},10,M_FUR);b.sphere({0,1.74f,1.18f},v3(0.05f),8,M_RED);
  for(int s=-1;s<=1;s+=2){b.cyl({s*0.05f,1.88f,0.85f},{s*0.25f,2.30f,0.75f},0.025f,0.018f,5,M_CREAM);b.cyl({s*0.25f,2.30f,0.75f},{s*0.22f,2.62f,0.95f},0.018f,0.01f,5,M_CREAM);b.cyl({s*0.17f,2.12f,0.79f},{s*0.32f,2.32f,1.0f},0.016f,0.008f,5,M_CREAM);
    b.cyl({s*0.13f,0.95f,0.42f},{s*0.13f,0.55f,0.72f},0.07f,0.045f,6,M_FUR);b.cyl({s*0.13f,0.55f,0.72f},{s*0.13f,0.28f,0.45f},0.045f,0.035f,6,M_FUR);b.cyl({s*0.13f,0.95f,-0.42f},{s*0.13f,0.5f,-0.68f},0.08f,0.05f,6,M_FUR);b.cyl({s*0.13f,0.5f,-0.68f},{s*0.13f,0.25f,-1.02f},0.045f,0.035f,6,M_FUR);}
  b.sphere({0,1.2f,-0.62f},v3(0.09f),8,M_WHITE);b.torus({0,1.1f,0.25f},{0,0,1},0.27f,0.03f,16,6,M_RED);return b;}
