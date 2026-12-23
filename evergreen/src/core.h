// EVERGREEN - core maths, noise, RNG
#pragma once
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <functional>
#include <algorithm>
#include <thread>
#include <atomic>
#include <string>
using std::vector; using std::min; using std::max;
constexpr float PI = 3.14159265358979f, TAU = 6.28318530717959f;

struct V3 { float x=0,y=0,z=0; };
inline V3 v3(float a){return {a,a,a};}
inline V3 operator+(V3 a,V3 b){return {a.x+b.x,a.y+b.y,a.z+b.z};}
inline V3 operator-(V3 a,V3 b){return {a.x-b.x,a.y-b.y,a.z-b.z};}
inline V3 operator*(V3 a,V3 b){return {a.x*b.x,a.y*b.y,a.z*b.z};}
inline V3 operator*(V3 a,float s){return {a.x*s,a.y*s,a.z*s};}
inline V3 operator*(float s,V3 a){return a*s;}
inline V3 operator/(V3 a,float s){return a*(1.f/s);}
inline V3 operator-(V3 a){return {-a.x,-a.y,-a.z};}
inline V3& operator+=(V3&a,V3 b){a=a+b;return a;}
inline V3& operator-=(V3&a,V3 b){a=a-b;return a;}
inline V3& operator*=(V3&a,float b){a=a*b;return a;}
inline V3& operator*=(V3&a,V3 b){a=a*b;return a;}
inline float dot(V3 a,V3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V3 cross(V3 a,V3 b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline float len(V3 a){return sqrtf(dot(a,a));}
inline V3 norm(V3 a){float l=len(a);return l>1e-12f?a/l:V3{0,1,0};}
inline float lum(V3 c){return c.x*0.2126f+c.y*0.7152f+c.z*0.0722f;}
inline float mix(float a,float b,float t){return a+(b-a)*t;}
inline V3 mix(V3 a,V3 b,float t){return a+(b-a)*t;}
inline float sat(float x){return x<0?0:x>1?1:x;}
inline float clampf(float x,float a,float b){return x<a?a:x>b?b:x;}
inline float smooth(float a,float b,float x){float t=sat((x-a)/(b-a));return t*t*(3-2*t);}
inline float fract(float x){return x-floorf(x);}
inline V3 vmax(V3 a,V3 b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
inline V3 vmin(V3 a,V3 b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
inline V3 vexp(V3 a){return {expf(a.x),expf(a.y),expf(a.z)};}
inline float s2l(float c){return c<=0.04045f?c/12.92f:powf((c+0.055f)/1.055f,2.4f);}
inline V3 hex(uint32_t h){return {s2l(((h>>16)&255)/255.f),s2l(((h>>8)&255)/255.f),s2l((h&255)/255.f)};}

// affine transform, column vectors
struct Xf { V3 X{1,0,0},Y{0,1,0},Z{0,0,1},T{0,0,0};
  V3 pt(V3 p)const{return X*p.x+Y*p.y+Z*p.z+T;}
  V3 vec(V3 p)const{return X*p.x+Y*p.y+Z*p.z;}
  V3 nrm(V3 n)const{return norm(X*(n.x/max(dot(X,X),1e-12f))+Y*(n.y/max(dot(Y,Y),1e-12f))+Z*(n.z/max(dot(Z,Z),1e-12f)));}
  Xf operator*(const Xf&b)const{return {vec(b.X),vec(b.Y),vec(b.Z),pt(b.T)};}
};
inline Xf Tr(float x,float y,float z){Xf r;r.T={x,y,z};return r;}
inline Xf Tr(V3 t){Xf r;r.T=t;return r;}
inline Xf Sc(float x,float y,float z){Xf r;r.X={x,0,0};r.Y={0,y,0};r.Z={0,0,z};return r;}
inline Xf Sc(float s){return Sc(s,s,s);}
inline Xf Rx(float a){float c=cosf(a),s=sinf(a);Xf r;r.Y={0,c,s};r.Z={0,-s,c};return r;}
inline Xf Ry(float a){float c=cosf(a),s=sinf(a);Xf r;r.X={c,0,-s};r.Z={s,0,c};return r;}
inline Xf Rz(float a){float c=cosf(a),s=sinf(a);Xf r;r.X={c,s,0};r.Y={-s,c,0};return r;}
// frame with given Z (forward) and approximate up
inline Xf Frame(V3 p,V3 fwd,V3 up={0,1,0}){Xf r;r.Z=norm(fwd);r.X=norm(cross(up,r.Z));r.Y=cross(r.Z,r.X);r.T=p;return r;}

// hashing
inline uint32_t hu(uint32_t x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
inline uint32_t hu(uint32_t a,uint32_t b){return hu(a*0x9E3779B9u+hu(b));}
inline uint32_t hu(uint32_t a,uint32_t b,uint32_t c){return hu(hu(a,b),c);}
inline float hf(uint32_t x){return (hu(x)>>8)*(1.f/16777216.f);}
inline float hf(uint32_t a,uint32_t b){return (hu(a,b)>>8)*(1.f/16777216.f);}
inline float hf(uint32_t a,uint32_t b,uint32_t c){return (hu(a,b,c)>>8)*(1.f/16777216.f);}
struct Rnd{uint32_t s;Rnd(uint32_t k=1):s(hu(k+17)){} float f(){s=s*1664525u+1013904223u;return (hu(s)>>8)*(1.f/16777216.f);} float r(float a,float b){return a+(b-a)*f();} int i(int n){return min(n-1,(int)(f()*n));}};

inline float vnoise(V3 p){
  float fx=floorf(p.x),fy=floorf(p.y),fz=floorf(p.z);int ix=(int)fx,iy=(int)fy,iz=(int)fz;
  float x=p.x-fx,y=p.y-fy,z=p.z-fz;x=x*x*x*(x*(x*6-15)+10);y=y*y*y*(y*(y*6-15)+10);z=z*z*z*(z*(z*6-15)+10);
  auto h=[&](int a,int b,int c){uint32_t n=(uint32_t)(ix+a)*73856093u^(uint32_t)(iy+b)*19349663u^(uint32_t)(iz+c)*83492791u;n^=n>>15;n*=0x2c1b3c6du;n^=n>>12;n*=0x297a2d39u;n^=n>>15;return (n>>8)*(1.f/16777216.f);};
  return mix(mix(mix(h(0,0,0),h(1,0,0),x),mix(h(0,1,0),h(1,1,0),x),y),mix(mix(h(0,0,1),h(1,0,1),x),mix(h(0,1,1),h(1,1,1),x),y),z);
}
inline float fbm(V3 p,int o){float a=0.5f,s=0,n=0;for(int i=0;i<o;i++){s+=a*vnoise(p);n+=a;a*=0.5f;p=p*2.03f+V3{17.1f,9.2f,5.7f};}return s/n;}

template<class F> void parfor(int n,F f,int grain=1){
  int T=max(1u,std::thread::hardware_concurrency());std::atomic<int> k{0};vector<std::thread> th;
  auto w=[&]{for(;;){int i=k.fetch_add(grain);if(i>=n)break;for(int j=i;j<min(n,i+grain);j++)f(j);}};
  for(int t=1;t<T;t++)th.emplace_back(w);w();for(auto&t:th)t.join();
}
