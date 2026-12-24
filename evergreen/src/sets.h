// EVERGREEN - hero sets and characters for the full film (all procedural, same toolkit as models.h)
#pragma once
#include "models.h"

// ---- the dead star's coat: snow piled on every edge that faces up, icicles under every edge that faces down. Same frame as makeStarTop
inline B makeStarSnow(){B b;Rnd r(4100);const float R=5.4f,ri=2.3f,T=1.5f;
  for(int k=0;k<5;k++)for(int e=-1;e<=1;e+=2){float a0=PI/2+TAU*k/5,a1=a0+e*TAU/10;V3 tip{cosf(a0)*R,sinf(a0)*R,0},in{cosf(a1)*ri,sinf(a1)*ri,0};V3 t=norm(in-tip);V3 n{-t.y,t.x,0};if(dot(n,(tip+in)*0.5f)<0)n=-n;
    if(n.y>0.12f){float th=0.18f+0.62f*n.y;b.grid(40,12,[&](float u,float v){V3 p=mix(tip+t*0.02f,in,u);float zw=0.24f+(T*0.92f)*powf(u,1.15f)*(len(in-tip)>0?0.62f:1.f);float a=(v-0.08f)*PI/0.84f;float e2=sqrtf(max(0.f,1-powf(fabsf(2*u-1),5)));float lum_=0.72f+0.55f*vnoise({p.x*1.4f+k*3,p.y*1.4f,2.f+v})+0.25f*vnoise({p.x*4,p.y*4,v*3});return p+V3{0,1,0}*(th*e2*lum_*max(0.f,sinf(a)))+V3{0,0,-cosf(a)*zw*(0.35f+0.65f*e2)}-V3{0,0.10f,0};},M_SNOW);}
    else if(n.y<-0.05f){for(int s=-1;s<=1;s+=2)icicles(b,mix(tip,in,0.10f)+V3{0,-0.10f,s*0.16f},mix(tip,in,0.96f)+V3{0,-0.06f,s*0.42f},11,r,1.5f);}}
  // drifts caught on the facets
  for(int s=-1;s<=1;s+=2)for(int i=0;i<30;i++){int k=i%5;float a0=PI/2+TAU*k/5+r.r(-0.30f,0.30f);float q=r.r(0.16f,0.80f)*R*(0.62f+0.30f*cosf((a0-(PI/2+TAU*k/5))*5));float z=T*max(0.f,1-q/(R*0.93f));V3 p{cosf(a0)*q,sinf(a0)*q,s*(z+0.02f)};b.sphere(p,{r.r(0.20f,0.62f),r.r(0.12f,0.34f),0.13f},12,M_SNOW,0.35f,3,900+i);}
  b.sphere({0,R*0.99f,0},{0.42f,0.36f,0.42f},14,M_SNOW,0.2f,3);for(int i=0;i<7;i++){float a=TAU*i/7;b.sphere({cosf(a)*0.62f,-5.1f+0.1f*sinf(a*3),sinf(a)*0.62f},{0.42f,0.26f,0.42f},12,M_SNOW,0.25f,2,40+i);}return b;}

// ---- dark attic. Local: +Z looks out, round window centred at (0,1.42,0); the room closes behind the camera
constexpr float ATW=0.66f;
inline B makeAttic(){B b;Rnd r(4200);const float cy=1.42f;
  // window wall: from the circular opening out to a rectangle
  b.grid(96,10,[&](float u,float v){float a=u*TAU;float c=cosf(a),s=sinf(a);float k=min(3.0f/max(fabsf(c),1e-3f),(s>0?2.2f:1.55f)/max(fabsf(s),1e-3f));float q=mix(ATW,k,v*v);return V3{c*q,cy+s*q,0};},M_PLANK,true);
  b.grid(64,2,[&](float u,float v){float a=u*TAU;return V3{cosf(a)*ATW,cy+sinf(a)*ATW,v*0.20f};},M_TRIM,true);
  b.torus({0,cy,-0.02f},{0,0,1},ATW+0.045f,0.050f,72,10,M_TRIM);b.torus({0,cy,-0.045f},{0,0,1},ATW+0.10f,0.020f,72,8,M_WOOD);
  b.box({0,cy,0.055f},{0.017f,ATW,0.020f},M_TRIM,0.006f);b.box({0,cy,0.055f},{ATW,0.017f,0.020f},M_TRIM,0.006f);
  // snow lying in the bottom of the round, outside the glass
  b.grid(40,8,[&](float u,float v){float a=-PI/2+(u-0.5f)*2.0f;float h=0.17f*powf(max(0.f,1-powf(fabsf(2*u-1),2.2f)),0.8f)*(0.7f+0.6f*vnoise({u*6,2,1}));float q=ATW-h*sinf(v*PI*0.5f);return V3{cosf(a)*q,cy+sinf(a)*q,0.09f+0.11f*cosf(v*PI*0.5f)};},M_SNOW);
  // sill, room shell
  b.box({0,0.71f,-0.11f},{0.98f,0.028f,0.17f},M_WOOD);b.box({0,0.665f,-0.05f},{0.90f,0.03f,0.06f},M_WOOD);
  b.box({0,-0.05f,-2.6f},{3.0f,0.05f,2.7f},M_PLANK,0);b.box({0,1.9f,-5.2f},{3.0f,2.0f,0.05f},M_PLANK,0);
  for(int s=-1;s<=1;s+=2){b.quad({s*2.35f,0,0.0f},{s*2.35f,0,-5.2f},{s*0.10f,3.35f,-5.2f},{s*0.10f,3.35f,0.0f},M_PLANK);for(int k=0;k<5;k++){float z=-0.10f-1.05f*k;b.beam({s*2.30f,0.0f,z},{s*0.0f,3.33f,z},0.13f,0.17f,M_BARK,{0,0,1});}b.beam({s*1.36f,1.42f+0.0f,-0.02f},{s*1.36f,1.42f,-5.2f},0.10f,0.13f,M_BARK);}
  b.beam({-0.86f,2.10f,-1.10f},{0.86f,2.10f,-1.10f},0.12f,0.14f,M_BARK,{0,0,1});
  // curtains
  for(int s=-1;s<=1;s+=2){b.beam({s*0.62f,2.20f,-0.09f},{s*1.22f,2.20f,-0.09f},0.02f,0.02f,M_GOLD,{0,0,1});b.grid(46,12,[&](float u,float v){float gather=1-0.42f*expf(-powf((v-0.60f)/0.20f,2));float x=s*(0.98f+(u-0.5f)*0.44f*gather);return V3{x+0.02f*sinf(v*5+s),2.20f-1.52f*v,-0.10f-0.035f*sinf(u*TAU*5.5f+v*1.5f)*gather};},M_T0);b.torus({s*0.98f,2.20f-1.52f*0.60f,-0.10f},{0,1,0},0.115f,0.018f,20,6,M_GOLD);}
  // on the sill: an unlit candle and a paper star in the window
  b.lathe({{0.0f,0.740f},{0.075f,0.742f},{0.085f,0.765f},{0.030f,0.772f},{0.027f,0.772f}},18,M_GOLD,{0.70f,0,-0.13f});b.cyl({0.70f,0.77f,-0.13f},{0.70f,0.93f,-0.13f},0.024f,0.022f,14,M_CREAM);b.cyl({0.70f,0.93f,-0.13f},{0.704f,0.955f,-0.13f},0.003f,0.002f,5,M_BLACK);b.torus({0.785f,0.765f,-0.13f},{0,0,1},0.028f,0.006f,14,6,M_GOLD);
  b.cyl({-0.24f,2.08f,-0.05f},{-0.24f,1.86f,-0.05f},0.0025f,0.0025f,4,M_CREAM);for(int k=0;k<5;k++){float a=PI/2+TAU*k/5,a1=a+TAU/10,a2=a-TAU/10;V3 c{-0.24f,1.79f,-0.05f};auto P=[&](float q,float an,float z){return c+V3{cosf(an)*q,sinf(an)*q,z};};b.tri(P(0,0,-0.012f),P(0.085f,a,0),P(0.036f,a1,0),M_CREAM);b.tri(P(0,0,-0.012f),P(0.036f,a2,0),P(0.085f,a,0),M_CREAM);b.tri(P(0,0,0.012f),P(0.036f,a1,0),P(0.085f,a,0),M_CREAM);b.tri(P(0,0,0.012f),P(0.085f,a,0),P(0.036f,a2,0),M_CREAM);}
  // stool, and the end of a bed with a quilt
  b.box({-0.03f,0.205f,-0.46f},{0.20f,0.018f,0.17f},M_WOOD);for(int s=-1;s<=1;s+=2)for(int e=-1;e<=1;e+=2)b.beam({-0.03f+s*0.15f,0.0f,-0.46f+e*0.13f},{-0.03f+s*0.13f,0.20f,-0.46f+e*0.11f},0.035f,0.035f,M_WOOD);
  b.box({-1.35f,0.30f,-1.35f},{0.50f,0.12f,0.85f},M_WOOD);for(int e=-1;e<=1;e+=2)b.cyl({-1.35f+e*0.50f,0,-0.52f},{-1.35f+e*0.50f,0.80f,-0.52f},0.035f,0.032f,10,M_WOOD);b.box({-1.35f,0.62f,-0.52f},{0.48f,0.10f,0.02f},M_WOOD);
  for(int i=0;i<5;i++)for(int j=0;j<7;j++)b.pillow({-1.86f+i*0.205f,0.42f,-0.62f-j*0.22f},{0.20f,0,0},{0,0,-0.215f},{0,1,0},0.075f,i*7+j,6,6,0.2f,(i+j)%3==0?M_RED:(i+j)%3==1?M_CREAM:M_BLUE);
  return b;}

// ---- the child: mustard duffle coat, red knitted hat, cream scarf (same proportions as every villager, but built for close-ups)
inline B makeKid(){B b;b.lathe({{0.0f,0.355f},{0.262f,0.36f},{0.286f,0.40f},{0.278f,0.62f},{0.262f,0.88f},{0.190f,1.09f},{0.08f,1.16f}},32,M_T0);b.torus({0,0.372f,0},{0,1,0},0.272f,0.016f,30,8,M_T0);
  b.beam({0,0.38f,0.281f},{0,1.02f,0.226f},0.018f,0.012f,M_CREAM,{0,0,1});for(int k=0;k<4;k++){float y=0.52f+k*0.135f,z=0.292f-0.012f*k*k*0.35f-0.007f*k;b.cyl({-0.075f,y,z-0.012f},{0.075f,y,z-0.012f},0.007f,0.007f,6,M_CREAM);b.cyl({0.052f,y,z-0.010f},{0.112f,y,z-0.022f},0.0145f,0.0125f,10,M_WOOD);b.sphere({-0.075f,y,z-0.016f},{0.016f,0.016f,0.010f},8,M_CREAM);}
  for(int s=-1;s<=1;s+=2)b.box({s*0.168f,0.60f,0.218f},{0.062f,0.060f,0.026f},M_T0,0.016f);
  b.grid(26,12,[&](float u,float v){float a=PI*(0.98f+1.04f*u),q=v*PI;return V3{cosf(a)*(0.165f+0.085f*sinf(q)),1.150f-0.070f+0.150f*(v-0.35f)*1.1f-0.03f,sinf(a)*(0.130f+0.120f*sinf(q))-0.035f};},M_T0);
  b.torus({0,1.160f,0},{0,1,0},0.142f,0.074f,28,14,M_T1);b.beam({-0.10f,1.13f,0.17f},{-0.135f,0.83f,0.285f},0.110f,0.044f,M_T1,{0,0,1});for(int k=0;k<5;k++)b.cyl({-0.095f-k*0.019f,0.83f,0.283f},{-0.094f-k*0.021f,0.775f,0.292f},0.007f,0.005f,5,M_T1,false);
  V3 h{0,1.39f,0};b.sphere(h,{0.207f,0.205f,0.202f},34,M_SKIN);b.sphere(h+V3{0,-0.022f,0.206f},{0.025f,0.022f,0.022f},12,M_FACE);
  for(int s=-1;s<=1;s+=2){b.sphere(h+V3{s*0.076f,0.026f,0.180f},{0.0235f,0.0315f,0.0165f},16,M_BLACK);b.sphere(h+V3{s*0.076f+0.008f,0.037f,0.1955f},v3(0.0065f),8,M_CREAM);b.sphere(h+V3{s*0.121f,-0.046f,0.150f},{0.040f,0.029f,0.021f},12,M_FACE);b.beam(h+V3{s*0.052f,0.076f,0.187f},h+V3{s*0.103f,0.078f+0.002f*s,0.170f},0.010f,0.008f,M_HAIR,{0,1,0});}
  {vector<V3> P;for(int i=0;i<=10;i++){float a=(i/10.f-0.5f)*1.5f;P.push_back(h+V3{sinf(a)*0.048f,-0.075f-0.024f*cosf(a),0.186f-0.012f*sinf(a)*sinf(a)});}b.tube(P,0.0045f,6,M_BRICK);}
  // hair under the hat: a shell with a fringe and loose locks round the neck
  b.sphere(h+V3{0,0.004f,-0.030f},{0.219f,0.206f,0.194f},32,M_HAIR,0.05f,14,7);for(int q=0;q<15;q++){float a=PI*(1.02f+0.96f*q/14);float dn=0.100f+0.030f*hf(q,9);V3 p0=h+V3{cosf(a)*0.196f,0.0f,sinf(a)*0.176f-0.022f},p1=h+V3{cosf(a)*0.176f,-dn,sinf(a)*0.160f-0.020f},p2=h+V3{cosf(a)*0.142f+0.012f*(hf(q,3)-0.5f),-dn-0.058f,sinf(a)*0.136f-0.022f};b.cyl(p0,p1,0.034f,0.037f,10,M_HAIR,false);b.cyl(p1,p2,0.037f,0.012f,10,M_HAIR,true);b.sphere(p1,v3(0.037f),10,M_HAIR);}for(int q=0;q<5;q++){float a=PI*(0.30f+0.10f*q);b.sphere(h+V3{cosf(a)*0.180f,0.094f-0.010f*(q&1),sinf(a)*0.176f},{0.036f,0.030f,0.020f},8,M_HAIR,0.06f,18,40+q);}
  // the hat: ribs, a rolled brim, a pompom that is mostly snow by now
  b.grid(96,18,[&](float u,float v){float a=u*TAU,q=v*PI/2;float rb=1+0.022f*cosf(a*24)*(1-v*v);return h+V3{0.229f*cosf(q)*cosf(a)*rb,0.062f+0.226f*sinf(q),0.225f*cosf(q)*sinf(a)*rb-0.006f};},M_T2,true);b.grid(96,12,[&](float u,float v){float a=u*TAU,q=v*TAU;float r=0.219f+0.040f*cosf(q)*(1+0.10f*cosf(a*28));return h+V3{r*cosf(a),0.082f+0.044f*sinf(q),r*sinf(a)-0.006f};},M_T1,true,true);b.sphere(h+V3{0,0.330f,-0.008f},v3(0.082f),20,M_T1,0.30f,20);return b;}

// ---- a lantern small enough to carry. Local origin: the top of its handle; the flame sits at y=-0.215
inline B makeHandLamp(){B b;vector<V3> P;for(int i=0;i<=14;i++){float a=PI*i/14;P.push_back({cosf(a)*0.070f,-0.105f+sinf(a)*0.105f,0});}b.tube(P,0.0055f,6,M_GOLD);
  b.lathe({{0.012f,-0.052f},{0.026f,-0.062f},{0.030f,-0.078f},{0.040f,-0.086f},{0.084f,-0.122f},{0.092f,-0.134f},{0.078f,-0.138f}},20,M_GOLD);
  for(int k=0;k<4;k++){float a=PI/4+k*PI/2;b.cyl({cosf(a)*0.068f,-0.136f,sinf(a)*0.068f},{cosf(a)*0.074f,-0.300f,sinf(a)*0.074f},0.0065f,0.0065f,6,M_GOLD);}
  b.torus({0,-0.215f,0},{0,1,0},0.071f,0.0040f,24,5,M_GOLD);b.lathe({{0.066f,-0.296f},{0.084f,-0.300f},{0.090f,-0.316f},{0.090f,-0.340f},{0.0f,-0.344f}},20,M_GOLD);b.cyl({0,-0.300f,0},{0,-0.250f,0},0.026f,0.024f,12,M_CREAM);b.cyl({0,-0.250f,0},{0.001f,-0.238f,0},0.0025f,0.002f,5,M_BLACK);
  return b;}
inline B makeFlame(){B b;b.lathe({{0.0f,-0.247f},{0.0095f,-0.238f},{0.0155f,-0.222f},{0.0135f,-0.204f},{0.0070f,-0.186f},{0.0f,-0.170f}},12,M_FLAME);return b;}

// ---- the stationmaster: navy greatcoat, two rows of brass, white moustache
inline B makeStationmaster(){B b;b.lathe({{0.0f,0.30f},{0.300f,0.31f},{0.318f,0.37f},{0.290f,0.56f},{0.262f,0.74f},{0.262f,0.90f},{0.250f,1.02f},{0.185f,1.12f},{0.08f,1.17f}},28,M_T0);
  b.torus({0,0.325f,0},{0,1,0},0.306f,0.018f,30,8,M_GOLD);b.torus({0,0.735f,0},{0,1,0},0.264f,0.026f,28,8,M_BLACK);b.box({0,0.735f,0.284f},{0.045f,0.036f,0.012f},M_GOLD);
  for(int s=-1;s<=1;s+=2){for(int k=0;k<4;k++){float y=0.82f+k*0.075f;b.sphere({s*0.072f,y,0.262f-0.012f*k*k*0.55f},v3(0.0165f),10,M_GOLD);}for(int k=0;k<3;k++)b.sphere({s*0.072f,0.42f+k*0.10f,0.316f-0.022f*k},v3(0.0165f),10,M_GOLD);
    b.box({s*0.180f,1.095f,0},{0.055f,0.012f,0.045f},M_GOLD,0.008f);for(int k=0;k<6;k++)b.cyl({s*0.232f,1.092f,-0.040f+k*0.016f},{s*0.242f,1.045f,-0.042f+k*0.017f},0.006f,0.005f,5,M_GOLD,false);}
  b.torus({0,1.160f,0},{0,1,0},0.140f,0.072f,24,12,M_T1);b.beam({0.10f,1.13f,0.18f},{0.155f,0.80f,0.275f},0.11f,0.042f,M_T1,{0,0,1});for(int k=0;k<5;k++)b.cyl({0.115f+k*0.018f,0.80f,0.272f},{0.118f+k*0.019f,0.74f,0.280f},0.007f,0.005f,5,M_T1,false);
  V3 h{0,1.40f,0};b.sphere(h,{0.206f,0.208f,0.202f},28,M_SKIN);b.sphere(h+V3{0,-0.008f,0.212f},{0.036f,0.034f,0.036f},12,M_FACE);
  for(int s=-1;s<=1;s+=2){b.sphere(h+V3{s*0.074f,0.040f,0.180f},{0.021f,0.027f,0.016f},12,M_BLACK);b.sphere(h+V3{s*0.074f+0.007f,0.050f,0.1945f},v3(0.0055f),8,M_CREAM);b.sphere(h+V3{s*0.120f,-0.035f,0.152f},{0.038f,0.028f,0.020f},10,M_FACE);b.sphere(h+V3{s*0.206f,0.0f,-0.01f},{0.022f,0.042f,0.032f},8,M_SKIN);
    b.push(Tr(h+V3{s*0.078f,0.092f,0.178f})*Rz(-s*0.22f));b.sphere({0,0,0},{0.050f,0.017f,0.020f},10,M_WHITE,0.25f,30,7+s);b.pop();
    b.push(Tr(h+V3{s*0.066f,-0.062f,0.196f})*Rz(-s*0.34f));b.sphere({0,0,0},{0.080f,0.032f,0.036f},14,M_WHITE,0.18f,24,17+s);b.pop();b.sphere(h+V3{s*0.146f,-0.078f,0.166f},{0.030f,0.024f,0.024f},10,M_WHITE,0.15f,24,27+s);
    b.sphere(h+V3{s*0.186f,-0.062f,0.055f},{0.026f,0.070f,0.036f},12,M_WHITE,0.16f,22,37+s);
    b.torus(h+V3{s*0.074f,0.038f,0.203f},{s*0.10f,0,1},0.043f,0.0045f,24,6,M_GOLD);}
  b.cyl(h+V3{-0.031f,0.044f,0.206f},h+V3{0.031f,0.044f,0.206f},0.004f,0.004f,5,M_GOLD);b.sphere(h+V3{0,-0.150f,0.100f},{0.120f,0.105f,0.105f},18,M_WHITE,0.20f,22,47);
  b.sphere(h+V3{0,-0.022f,-0.036f},{0.222f,0.170f,0.188f},28,M_WHITE,0.06f,16,53);for(int q=0;q<11;q++){float a=PI*(1.06f+0.88f*q/10);b.sphere(h+V3{cosf(a)*0.172f,-0.122f-0.012f*(q&1),sinf(a)*0.150f-0.022f},{0.044f,0.050f,0.040f},10,M_WHITE,0.12f,18,60+q);}
  b.lathe({{0.213f,0.070f},{0.216f,0.135f},{0.236f,0.165f},{0.276f,0.212f},{0.270f,0.236f},{0.200f,0.252f},{0.0f,0.262f}},32,M_T0,h+V3{0,0.02f,-0.008f});b.torus(h+V3{0,0.122f,-0.008f},{0,1,0},0.217f,0.020f,32,8,M_T1);b.torus(h+V3{0,0.090f,-0.008f},{0,1,0},0.216f,0.0075f,32,6,M_GOLD);
  b.grid(24,6,[&](float u,float v){float a=(u-0.5f)*2.35f;float q=mix(0.200f,0.330f-0.030f*powf(fabsf(2*u-1),3),v);return h+V3{sinf(a)*q,0.100f-0.040f*v-0.022f*v*v,cosf(a)*q-0.008f};},M_BLACK);
  b.sphere(h+V3{0,0.165f,0.226f},{0.034f,0.040f,0.012f},12,M_GOLD);for(int s=-1;s<=1;s+=2)b.sphere(h+V3{s*0.034f,0.158f,0.222f},{0.020f,0.010f,0.008f},8,M_GOLD);
  b.pillow(h+V3{-0.15f,0.272f,-0.16f},{0.30f,0,0},{0,0,0.30f},{0,1,0},0.030f,6,10,10,0.5f);return b;}

// ---- one bauble, seen close: mirrored glass with a real room behind its round window. Hangs from the origin, window faces +Z
constexpr float HBR=2.5f,HBC=1.7f,HBW=1.02f;   // radius, chain, window radius
inline V3 heroC(){return {0,-HBC-HBR*1.18f,0};}
inline B makeHeroHome(){B b;Rnd r(4300);const float R=HBR;V3 c=heroC();const float q0=asinf(HBW/R);
  int links=(int)(HBC/0.34f);for(int i=0;i<links;i++){V3 p{0,-0.17f-i*HBC/links,0};b.torus(p,i&1?V3{1,0,0}:V3{0,0,1},0.13f,0.034f,14,8,M_GOLD);}
  b.lathe({{0.06f,R*1.20f},{R*0.13f,R*1.18f},{R*0.21f,R*1.13f},{R*0.22f,R*0.95f},{R*0.30f,R*0.93f}},32,M_GOLD,c);b.torus(c+V3{0,R*1.24f,0},{0,0,1},R*0.09f,R*0.018f,18,8,M_GOLD);
  b.push(Tr(c)*Rx(0.0f));b.grid(128,72,[&](float u,float v){float a=u*TAU,q=mix(q0,PI,v);return V3{sinf(q)*cosf(a),sinf(q)*sinf(a),cosf(q)}*R;},M_SILVER,true);
  // painted bands with gold edges, left and right of the window (great circles would cross it)
  for(int s=-1;s<=1;s+=2){float y0=s*R*0.56f;b.grid(96,5,[&](float u,float v){float a=u*TAU,y=y0+(v-0.5f)*0.42f;float q=sqrtf(R*R-y*y)+0.012f;return V3{q*cosf(a),y,q*sinf(a)};},M_LACQ,true);for(int e=-1;e<=1;e+=2){float y=y0+e*0.23f,q=sqrtf(R*R-y*y)+0.012f;b.torus({0,y,0},{0,1,0},q,0.028f,96,8,M_GOLD);}
    for(int k=0;k<28;k++){float a=TAU*k/28,q=sqrtf(R*R-y0*y0)+0.030f;b.sphere({q*cosf(a),y0,q*sinf(a)},v3(0.050f),10,M_GOLD);}}
  // the round window: frame, thin bars, snow in the bottom
  float zf=R*cosf(q0);b.torus({0,0,zf},{0,0,1},HBW+0.03f,0.085f,72,12,M_GOLD);b.torus({0,0,zf+0.06f},{0,0,1},HBW-0.055f,0.020f,72,8,M_TRIM);
  b.grid(44,8,[&](float u,float v){float a=-PI/2+(u-0.5f)*2.1f;float h=0.21f*powf(max(0.f,1-powf(fabsf(2*u-1),2.2f)),0.8f)*(0.7f+0.6f*vnoise({u*6,2,5}));float q=HBW+0.10f-h*sinf(v*PI*0.5f)*1.5f;return V3{cosf(a)*q,sinf(a)*q,zf+0.05f+0.16f*cosf(v*PI*0.5f)};},M_SNOW);
  // the room
  const float zb=zf-1.75f;b.quad({-1.7f,-1.02f,zb},{1.7f,-1.02f,zb},{1.7f,1.35f,zb},{-1.7f,1.35f,zb},M_PAPER);for(int s=-1;s<=1;s+=2)b.quad({s*1.55f,-1.02f,zb},{s*1.55f,-1.02f,1.36f},{s*1.55f,1.32f,1.36f},{s*1.55f,1.32f,zb},M_PAPER);b.quad({-1.55f,-1.01f,zb},{1.55f,-1.01f,zb},{1.55f,-1.01f,1.36f},{-1.55f,-1.01f,1.36f},M_PLANK);b.quad({-1.55f,-1.01f,1.36f},{1.55f,-1.01f,1.36f},{0.86f,-1.01f,2.08f},{-0.86f,-1.01f,2.08f},M_PLANK);b.quad({-1.55f,1.31f,zb},{1.55f,1.31f,zb},{1.55f,1.31f,1.36f},{-1.55f,1.31f,1.36f},M_CREAM);
  // from the square room the walls close in to the round window, staying inside the shell
  b.grid(96,10,[&](float u,float v){float a=u*TAU,cx=cosf(a),sy=sinf(a);float kx=1.55f/max(1e-4f,fabsf(cx)),ky=(sy>0?1.32f:1.02f)/max(1e-4f,fabsf(sy));float q=min(kx,ky);V3 p{cx*q,sy*q,1.35f},e{cx*(HBW+0.015f),sy*(HBW+0.015f),zf-0.015f};return mix(p,e,v);},M_PAPER,true);
  b.box({0,-0.30f,zb+0.03f},{1.55f,0.022f,0.03f},M_WOOD);
  {float x=-0.92f,z=zb+0.30f;b.box({x,-0.60f,z-0.05f},{0.42f,0.42f,0.20f},M_BRICK);b.quad({x-0.24f,-0.98f,z+0.152f},{x+0.24f,-0.98f,z+0.152f},{x+0.24f,-0.55f,z+0.152f},{x-0.24f,-0.55f,z+0.152f},M_BLACK);b.cyl({x-0.17f,-0.955f,z+0.19f},{x+0.17f,-0.945f,z+0.17f},0.030f,0.028f,8,M_BARK);b.cyl({x-0.14f,-0.91f,z+0.165f},{x+0.15f,-0.915f,z+0.20f},0.026f,0.024f,8,M_BARK);for(int k=0;k<7;k++){float h=0.15f+0.12f*hf(k,71)*(1-fabsf(k-3)*0.16f)+0.02f*(3-abs(k-3)),r=0.030f+0.013f*hf(k,72);b.lathe({{0,0},{0.70f*r,0.05f*h},{r,0.20f*h},{0.86f*r,0.42f*h},{0.50f*r,0.68f*h},{0.17f*r,0.90f*h},{0,h}},10,M_HEARTH,{x-0.150f+k*0.050f,-0.905f,z+0.185f+0.012f*(k&1)});}b.box({x,-0.155f,z-0.02f},{0.50f,0.035f,0.26f},M_WOOD);b.box({x,0.55f,z-0.16f},{0.30f,0.68f,0.12f},M_BRICK);for(int k=0;k<3;k++){V3 p{x-0.26f+k*0.26f,-0.20f,z+0.23f};int m=k==1?M_GREEN:M_RED;b.box(p-V3{0,0.09f,0},{0.045f,0.09f,0.022f},m);b.box(p-V3{-0.03f,0.185f,0},{0.065f,0.035f,0.022f},m);b.box(p-V3{0,0.01f,0},{0.052f,0.020f,0.026f},M_WHITE);}
    b.sphere({x-0.28f,-0.06f,z+0.05f},v3(0.055f),10,M_GOLD);b.sphere({x+0.28f,-0.06f,z+0.05f},v3(0.055f),10,M_GOLD);wreath(b,{x,0.34f,z-0.02f},{0,0,1},0.20f,77);}
  b.box({0.30f,0.42f,zb+0.03f},{0.24f,0.18f,0.02f},M_GOLD);b.box({0.30f,0.42f,zb+0.045f},{0.20f,0.14f,0.012f},M_BLUE);b.sphere({0.36f,0.46f,zb+0.055f},v3(0.030f),8,M_CREAM);
  for(int k=0;k<=30;k++){float t=k/30.f;V3 p{-1.30f+2.6f*t,1.02f-0.15f*sinf(PI*fract(t*3)),zb+0.10f};b.addB({p,FAIRY[k%6]*1.2f,0.022f});}
  b.lathe({{0.02f,1.30f},{0.015f,0.98f},{0.24f,0.80f},{0.26f,0.78f}},20,M_RED,{0.10f,0,zb+0.95f});b.sphere({0.10f,0.80f,zb+0.95f},v3(0.075f),12,M_LAMP);
  b.pop();
  b.grid(56,16,[&](float u,float v){float a=u*TAU;float edge=0.50f+0.13f*vnoise({cosf(a)*2.2f+3,1,sinf(a)*2.2f})+0.05f*sinf(a*5);float q=mix(0.26f,edge,v)*1.02f;float e=sqrtf(max(0.f,1-powf(v,5)));float rr=R*(1.004f+0.085f*e);return c+V3{sinf(q)*cosf(a),cosf(q),sinf(q)*sinf(a)}*rr;},M_SNOW,true);return b;}

// ---- skating pond: X along the street, Z outwards, ice at y=0
constexpr float PDX=6.9f,PDZ=3.75f;
inline float pondR(float a){return 1+0.055f*sinf(a*3+0.6f)+0.035f*sinf(a*5+2.1f);}
inline B makePond(){B b;Rnd r(4400);b.grid(96,18,[&](float u,float v){float a=u*TAU,q=v*pondR(a)*1.02f;return V3{cosf(a)*q*PDX,0,sinf(a)*q*PDZ};},M_POND,true);for(auto&n:b.m.n)n={0,1,0};
  b.grid(160,12,[&](float u,float v){float a=u*TAU,k=pondR(a);float n=vnoise({cosf(a)*4,3,sinf(a)*4}),n2=vnoise({cosf(a)*13,5,sinf(a)*13});float w=0.55f+0.35f*n,h=0.16f+0.20f*n+0.07f*n2;float t=v;float o=mix(-0.10f,w,t);float y=t<0.5f?h*sinf(t*PI):mix(h,-1.05f,powf((t-0.5f)*2,1.6f));float x=cosf(a),z=sinf(a);return V3{x*(k*PDX+o),y-0.02f,z*(k*PDZ+o)};},M_SNOW,true);
  // little posts with a garland at the lower end, a bench and a sign
  vector<V3> tp;for(int i=0;i<=9;i++){float a=PI*0.62f+PI*0.76f*i/9;float k=pondR(a);V3 p{cosf(a)*(k*PDX+0.26f),0.05f,sinf(a)*(k*PDZ+0.26f)};b.cyl(p-V3{0,0.3f,0},p+V3{0,0.70f,0},0.045f,0.040f,8,M_WOOD);b.sphere(p+V3{0,0.74f,0},{0.085f,0.065f,0.085f},8,M_SNOW,0.2f,6);tp.push_back(p+V3{0,0.62f,0});}
  for(size_t i=0;i+1<tp.size();i++){vector<V3> P;for(int k=0;k<=8;k++){float t=k/8.f;V3 q=mix(tp[i],tp[i+1],t)-V3{0,0.20f*4*t*(1-t),0};P.push_back(q);if(k<8)b.addB({q-V3{0,0.035f,0},FAIRY[(i*8+k)%6]*1.1f,0.036f});}b.tube(P,0.009f,4,M_BLACK);}
  return b;}
// one leaf of the church door, hinge on the local Y axis, leaf towards +X
inline B makeDoorLeaf(){B b;const float w=0.66f,h=2.28f;b.box({w/2,h/2,0},{w/2,h/2,0.045f},M_DOOR);for(int k=0;k<2;k++)for(int s=-1;s<=1;s+=2)b.box({w/2,h*(k?0.70f:0.28f),s*0.052f},{w*0.34f,h*(k?0.20f:0.17f),0.012f},M_DOOR,0.008f);for(int e=-1;e<=1;e+=2){for(int k=0;k<3;k++)b.box({w*0.30f,h*(0.14f+0.36f*k),e*0.050f},{w*0.30f,0.030f,0.010f},M_IRON,0.004f);b.torus({w*0.86f,h*0.46f,e*0.075f},{0,0,1},0.055f,0.010f,14,6,M_GOLD);wreath(b,{w*0.5f,h*0.68f,e*0.075f},{0,0,(float)e},0.20f,33);}return b;}
inline B makeCord(){B b;for(int k=0;k<4;k++)b.cyl({0,k*4.f,0},{0,k*4.f+4.f,0},0.020f,0.020f,6,M_GOLD,false);return b;}
