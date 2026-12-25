#include "film.h"
#include <unistd.h>
#include <sys/stat.h>
// usage: evergreen --shot B --t 3.0 --size 960 540 --spp 4 --out still.ppm     (single still)
//        evergreen --shot B --size 1920 1080 --spp 6 --pipe | ffmpeg ...        (whole shot, raw rgb24 on stdout)
//        evergreen --jobs list.txt --size 1920 1080 --spp 4                     (many chunks, one scene load: lines "ID from to file.mp4"; --minutes N stops cleanly between chunks)
int main(int c,char**v){std::string shot="A",out="out.ppm",title,stills,jobs;float t=-1;int W=960,H=540,spp=4;bool pipe=false;int f0=0,f1=-1,step=1;double minutes=0;vector<float> ts;
  for(int i=1;i<c;i++){std::string a=v[i];if(a=="--shot")shot=v[++i];else if(a=="--t"){t=atof(v[++i]);ts.push_back(t);}else if(a=="--size"){W=atoi(v[++i]);H=atoi(v[++i]);}else if(a=="--spp")spp=atoi(v[++i]);else if(a=="--out")out=v[++i];else if(a=="--stills")stills=v[++i];else if(a=="--jobs")jobs=v[++i];else if(a=="--pipe")pipe=true;else if(a=="--from")f0=atoi(v[++i]);else if(a=="--to")f1=atoi(v[++i]);else if(a=="--step")step=atoi(v[++i]);else if(a=="--minutes")minutes=atof(v[++i]);else if(a=="--title")title=v[++i];}
  FILE*pf=stdout;if(pipe){int fd=dup(1);pf=fdopen(fd,"wb");freopen("/dev/stderr","w",stdout);}setvbuf(stdout,nullptr,_IOLBF,0);
  double a=now();static Tracer T;T.init(W,H);B::fine=H>1200;static World w(T);w.build();static Post P(T);P.init();if(!title.empty()){struct stat st;int n=stat(title.c_str(),&st)?1:max(1,(int)lroundf(sqrtf(st.st_size/(1920.f*1080.f))));P.loadTitle(title.c_str(),1920*n,1080*n);}Film film(w,P);printf("world ready in %.1fs\n",now()-a);
  {Rnd k(7);std::sort(w.far.begin(),w.far.end(),[](const FarTree&a,const FarTree&b){return len(a.p)<len(b.p);});}
  // re-link distant trees after sorting: bulbs refer to their tree by index
  {std::vector<int> back(w.far.size());for(size_t i=0;i<w.far.size();i++){float d=len(w.far[i].p);w.far[i].t=0.2f+ (d-360)/3300*6.2f+0.5f*w.far[i].seed;}
   for(auto&b:T.bulbs)if(b.type==2){int best=0;float bd=1e9f;for(size_t i=0;i<w.far.size();i++){float d=len(V3{w.far[i].p.x-b.p.x,0,w.far[i].p.z-b.p.z});if(d<bd){bd=d;best=i;}}b.s=best;}}
  // --jobs: finished files are skipped, so an interrupted render simply continues; a file appears only when it is complete
  if(!jobs.empty()){FILE*jf=fopen(jobs.c_str(),"r");if(!jf){printf("no job list %s\n",jobs.c_str());return 1;}char id[16],path[900];int a0,a1;double perFrame=0;while(fscanf(jf,"%15s %d %d %899s",id,&a0,&a1,path)==4){if(access(path,F_OK)==0)continue;if(minutes>0&&now()-a+perFrame*(a1-a0)*1.25>minutes*60){printf("time is up: run the same list again to continue\n");break;}std::string tmp=std::string(path)+".part.mp4";char cmd[2600];
      const char*enc=getenv("ENCODE"); // default: near-lossless pieces for a later encode
      snprintf(cmd,sizeof cmd,"ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s %dx%d -r %g -i - %s -color_primaries bt709 -color_trc bt709 -colorspace bt709 '%s'",W,H,24.0/step,enc?enc:"-vf 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p10le' -c:v libx264 -preset medium -crf 10 -profile:v high10",tmp.c_str());
      for(auto&s:film.shots)if(!strcmp(id,s.id)){double q=now();FILE*p=popen(cmd,"w");if(!p)return 2;vector<uint8_t> rgb;bool ok=true;for(int i=a0;i<a1&&ok;i+=step){film.frame(s,i/FPS,spp,(uint32_t)lroundf(s.t0*FPS)+i,s.t0,rgb,false);ok=fwrite(rgb.data(),1,rgb.size(),p)==rgb.size();}ok=pclose(p)==0&&ok;if(!ok){printf("FAILED %s\n",path);return 3;}rename(tmp.c_str(),path);perFrame=max(perFrame,(now()-q)/(a1-a0));printf("done %s %d-%d %.2f s/frame\n",id,a0,a1,(now()-q)/(a1-a0));}}
    fclose(jf);return 0;}
  // --stills A:3.1:name,B:5.6:name2  -> name.ppm, name2.ppm (one scene load for a whole review set)
  if(!stills.empty()){size_t i=0;while(i<stills.size()){size_t e=stills.find(',',i);if(e==std::string::npos)e=stills.size();std::string q=stills.substr(i,e-i);i=e+1;size_t c1=q.find(':'),c2=q.find(':',c1+1);std::string id=q.substr(0,c1),nm=q.substr(c2+1);float tt=atof(q.substr(c1+1,c2-c1-1).c_str());
      for(auto&s:film.shots){float t0=s.t0;if(id==s.id){vector<uint8_t> rgb;film.frame(s,tt,spp,(uint32_t)lroundf((t0+tt)*FPS),t0,rgb,true);FILE*f=fopen((nm+".ppm").c_str(),"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);fwrite(rgb.data(),1,rgb.size(),f);fclose(f);}}}
    return 0;}
  for(auto&s:film.shots){float t0=s.t0;if(shot==s.id||(shot.find(',')!=std::string::npos&&shot.find(s.id)!=std::string::npos)){vector<uint8_t> rgb;
      if(!pipe){int k=0;for(float q:ts){film.frame(s,q,spp,(uint32_t)lroundf((t0+q)*FPS),t0,rgb,true);std::string o=out;if(ts.size()>1||shot.size()>1)o=out.substr(0,out.rfind('.'))+"_"+s.id+std::to_string(k++)+".ppm";FILE*f=fopen(o.c_str(),"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);fwrite(rgb.data(),1,rgb.size(),f);fclose(f);}}
      else {int n=(int)lroundf(s.dur*FPS);int e=f1<0?n:min(n,f1);for(int i=f0;i<e;i+=step){film.frame(s,i/FPS,spp,(uint32_t)lroundf(t0*FPS)+i,t0,rgb,i%12==0);fwrite(rgb.data(),1,rgb.size(),pf);fflush(pf);}}}}
  return 0;}
