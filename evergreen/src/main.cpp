#include "film.h"
#include <unistd.h>
// usage: evergreen --shot B --t 3.0 --size 960 540 --spp 4 --out still.ppm     (single still)
//        evergreen --shot B --size 1920 1080 --spp 6 --pipe | ffmpeg ...        (whole shot, raw rgb24 on stdout)
int main(int c,char**v){std::string shot="A",out="out.ppm",title,stills;float t=-1;int W=960,H=540,spp=4;bool pipe=false;int f0=0,f1=-1,step=1;vector<float> ts;
  for(int i=1;i<c;i++){std::string a=v[i];if(a=="--shot")shot=v[++i];else if(a=="--t"){t=atof(v[++i]);ts.push_back(t);}else if(a=="--size"){W=atoi(v[++i]);H=atoi(v[++i]);}else if(a=="--spp")spp=atoi(v[++i]);else if(a=="--out")out=v[++i];else if(a=="--stills")stills=v[++i];else if(a=="--pipe")pipe=true;else if(a=="--from")f0=atoi(v[++i]);else if(a=="--to")f1=atoi(v[++i]);else if(a=="--step")step=atoi(v[++i]);else if(a=="--title")title=v[++i];}
  FILE*pf=stdout;if(pipe){int fd=dup(1);pf=fdopen(fd,"wb");freopen("/dev/stderr","w",stdout);}setvbuf(stdout,nullptr,_IOLBF,0);
  double a=now();static Tracer T;T.init(W,H);static World w(T);w.build();static Post P(T);P.init();if(!title.empty())P.loadTitle(title.c_str(),1920,1080);Film film(w,P);printf("world ready in %.1fs\n",now()-a);
  {Rnd k(7);std::sort(w.far.begin(),w.far.end(),[](const FarTree&a,const FarTree&b){return len(a.p)<len(b.p);});}
  // re-link distant trees after sorting: bulbs refer to their tree by index
  {std::vector<int> back(w.far.size());for(size_t i=0;i<w.far.size();i++){float d=len(w.far[i].p);w.far[i].t=0.2f+ (d-360)/3300*6.2f+0.5f*w.far[i].seed;}
   for(auto&b:T.bulbs)if(b.type==2){int best=0;float bd=1e9f;for(size_t i=0;i<w.far.size();i++){float d=len(V3{w.far[i].p.x-b.p.x,0,w.far[i].p.z-b.p.z});if(d<bd){bd=d;best=i;}}b.s=best;}}
  // --stills A:3.1:name,B:5.6:name2  -> name.ppm, name2.ppm (one scene load for a whole review set)
  if(!stills.empty()){size_t i=0;while(i<stills.size()){size_t e=stills.find(',',i);if(e==std::string::npos)e=stills.size();std::string q=stills.substr(i,e-i);i=e+1;size_t c1=q.find(':'),c2=q.find(':',c1+1);std::string id=q.substr(0,c1),nm=q.substr(c2+1);float tt=atof(q.substr(c1+1,c2-c1-1).c_str()),t0=0;
      for(auto&s:film.shots){if(id==s.id){vector<uint8_t> rgb;film.frame(s,tt,spp,(uint32_t)lroundf((t0+tt)*FPS),t0,rgb,true);FILE*f=fopen((nm+".ppm").c_str(),"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);fwrite(rgb.data(),1,rgb.size(),f);fclose(f);}t0+=s.dur;}}
    return 0;}
  float t0=0;for(auto&s:film.shots){if(shot==s.id||(shot.find(',')!=std::string::npos&&shot.find(s.id)!=std::string::npos)){vector<uint8_t> rgb;
      if(!pipe){int k=0;for(float q:ts){film.frame(s,q,spp,(uint32_t)lroundf((t0+q)*FPS),t0,rgb,true);std::string o=out;if(ts.size()>1||shot.size()>1)o=out.substr(0,out.rfind('.'))+"_"+s.id+std::to_string(k++)+".ppm";FILE*f=fopen(o.c_str(),"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);fwrite(rgb.data(),1,rgb.size(),f);fclose(f);}}
      else {int n=(int)lroundf(s.dur*FPS);int e=f1<0?n:min(n,f1);for(int i=f0;i<e;i+=step){film.frame(s,i/FPS,spp,(uint32_t)lroundf(t0*FPS)+i,t0,rgb,i%12==0);fwrite(rgb.data(),1,rgb.size(),pf);fflush(pf);}}}
    t0+=s.dur;}
  return 0;}
