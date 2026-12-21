// Narration and sound design. No audio files are used: the narrator is one of the browser's own
// speech voices, and every element sound (wind, water, rain, thunder, fire, crowd, insects, birds,
// transitions and the score) is synthesized live with the Web Audio API from noise and oscillators.
// viewer.js calls Sound.frame(state, frame, playing) after each frame is drawn.
const Sound=(()=>{
 const opt={on:true,voice:true,fx:true,music:true,volume:.8,refs:false,rate:1,voiceURI:''};
 try{Object.assign(opt,JSON.parse(localStorage.getItem('walked-sound')||'{}'))}catch(e){}
 const save=()=>{try{localStorage.setItem('walked-sound',JSON.stringify(opt))}catch(e){}};
 const R=Math.random,synth=window.speechSynthesis||null,midi=n=>440*2**((n-69)/12);
 let ac=null,out,amb,fx,music,verb,noiseBuf,L={},chord=null,chordKey='',lastK=-1,spoken=-1,duck=1,level={},ticker=0,live=false;

 // ---------- building blocks
 const gain=(v=0)=>{const g=ac.createGain();g.gain.value=v;return g};
 const filt=(type,f,q=.7)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b};
 const pan=v=>{const p=ac.createStereoPanner();p.pan.value=v;return p};
 const chain=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[n.length-1]};
 function lfo(freq,depth,target,type='sine'){const o=ac.createOscillator(),g=gain(depth);o.type=type;o.frequency.value=freq;o.connect(g).connect(target);o.start();return o}
 function noise(){const s=ac.createBufferSource();s.buffer=noiseBuf;s.loop=true;s.start(0,R()*5);return s}
 function pink(){
  const n=ac.sampleRate*6,b=ac.createBuffer(2,n,ac.sampleRate);
  for(let c=0;c<2;c++){
   const d=b.getChannelData(c);let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
   for(let i=0;i<n;i++){const w=R()*2-1;b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;d[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11;b6=w*.115926}
   const m=2048;for(let i=0;i<m;i++){const f=i/m;d[n-m+i]=d[n-m+i]*(1-f)+d[i]*f}}
  return b}
 function impulse(sec){
  const n=Math.floor(ac.sampleRate*sec),b=ac.createBuffer(2,n,ac.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(R()*2-1)*Math.pow(1-i/n,3.2)}
  return b}
 const layer=(name,bus=amb)=>{const g=gain(0);g.connect(bus);L[name]=g;return g};

 function build(){
  ac=new (window.AudioContext||window.webkitAudioContext)();
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=3.5;
  out=gain(0);out.connect(comp).connect(ac.destination);
  verb=ac.createConvolver();verb.buffer=impulse(3.4);chain(verb,gain(.36),out);
  amb=gain(1);fx=gain(1);music=gain(1);
  amb.connect(out);fx.connect(out);music.connect(out);fx.connect(verb);music.connect(verb);
  noiseBuf=pink();
  // Wind: two drifting bands, left and right.
  const wind=layer('wind');
  for(const [p,f,r] of [[-.65,380,.071],[.65,620,.053]]){const b=filt('bandpass',f,.55),a=gain(.75);lfo(r,f*.5,b.frequency);lfo(r*1.7,.3,a.gain);chain(noise(),b,a,pan(p),wind)}
  // Lake and sea: slow washes with foam on top.
  const waves=layer('waves');
  for(const [p,r] of [[-.5,.11],[.5,.083]]){
   const wash=gain(.5),foam=gain(.5),o=ac.createOscillator(),d1=gain(.47),d2=gain(.45);o.frequency.value=r;o.connect(d1).connect(wash.gain);o.connect(d2).connect(foam.gain);o.start();
   chain(noise(),filt('lowpass',620,.5),wash,pan(p),waves);chain(noise(),filt('bandpass',2700,.7),gain(.3),foam,pan(p),waves)}
  // River and pool: a steady burble.
  const brook=layer('brook');
  for(const [p,f,r] of [[-.35,1250,3.3],[.35,2300,5.1]]){const b=filt('bandpass',f,2.2);lfo(r,f*.28,b.frequency);lfo(r*.37,f*.2,b.frequency);chain(noise(),b,gain(1.3),pan(p),brook)}
  chain(noise(),filt('lowpass',380,.6),gain(.6),brook);
  // Rain.
  const rain=layer('rain');chain(noise(),filt('highpass',2600,.5),filt('lowpass',9000,.5),gain(.9),rain);chain(noise(),filt('lowpass',700,.5),gain(.5),rain);
  // Fire: low roar here, crackles are scheduled one by one.
  const fire=layer('fire');{const g=gain(.6);lfo(.9,.25,g.gain);lfo(2.3,.15,g.gain);chain(noise(),filt('lowpass',240,.9),g,fire)}
  // Crowd murmur: voice-like formant bands with syllable-rate flutter.
  const crowd=layer('crowd');
  [[330,4.1,-.6],[620,5.3,-.2],[1050,3.7,.25],[2300,6.2,.6],[480,2.9,.1]].forEach(([f,r,p])=>{const b=filt('bandpass',f,5),g=gain(.5);lfo(r,.48,g.gain);lfo(r*.31,.3,g.gain);chain(noise(),b,g,pan(p),crowd)});
  // Crickets: pulsed tones in two voices.
  const crickets=layer('crickets');
  [[4400,31,.83,-.55],[4950,27,.61,.55]].forEach(([f,r1,r2,p])=>{const o=ac.createOscillator(),g1=gain(.5),g2=gain(.5);o.frequency.value=f;o.start();lfo(r1,.5,g1.gain,'square');lfo(r2,.5,g2.gain,'square');chain(o,g1,g2,gain(.35),pan(p),crickets)});
  ticker=setInterval(tick,70);
 }

 // ---------- one-shot cues
 function chime(f,lvl=.2,delay=0){
  const t=ac.currentTime+delay;
  [[1,1],[2.01,.42],[3,.2],[4.16,.1],[5.43,.05]].forEach(([m,a])=>{const o=ac.createOscillator(),g=gain(0);o.frequency.value=f*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl*a,t+.006);g.gain.setTargetAtTime(0,t+.006,.45+1.5/m);chain(o,g,fx);o.start(t);o.stop(t+6)})}
 function whoosh(dur,up,lvl=.5){
  const t=ac.currentTime,s=ac.createBufferSource(),b=filt('bandpass',up?280:2600,1.1),g=gain(0),p=pan(up?-.6:.6);
  s.buffer=noiseBuf;b.frequency.setValueAtTime(up?280:2600,t);b.frequency.exponentialRampToValueAtTime(up?2800:240,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl,t+dur*.55);g.gain.linearRampToValueAtTime(0,t+dur);p.pan.linearRampToValueAtTime(up?.6:-.6,t+dur);
  chain(s,b,g,p,fx);s.start(t,R()*4);s.stop(t+dur+.1)}
 function thump(lvl=.45){
  const t=ac.currentTime,o=ac.createOscillator(),g=gain(0);o.frequency.setValueAtTime(92,t);o.frequency.exponentialRampToValueAtTime(36,t+.5);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl,t+.01);g.gain.setTargetAtTime(0,t+.01,.18);chain(o,g,fx);o.start(t);o.stop(t+1.5)}
 function thunder(delay,lvl=1,crack=true){
  const t=ac.currentTime+delay,s=ac.createBufferSource(),g=gain(0),m=gain(.7);s.buffer=noiseBuf;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl,t+.18+R()*.2);g.gain.setTargetAtTime(0,t+.45,1.2+R());
  const o=ac.createOscillator(),d=gain(.3);o.frequency.value=5+R()*4;o.connect(d).connect(m.gain);o.start(t);o.stop(t+7);
  chain(s,filt('lowpass',170+R()*80,.7),g,m,fx);s.start(t,R()*4);s.stop(t+7);
  if(crack){const c=ac.createBufferSource(),cg=gain(0);c.buffer=noiseBuf;cg.gain.setValueAtTime(0,t);cg.gain.linearRampToValueAtTime(lvl*.55,t+.004);cg.gain.setTargetAtTime(0,t+.004,.09);chain(c,filt('highpass',1400,.6),cg,fx);c.start(t,R()*4);c.stop(t+1)}}
 function crackle(lvl){
  const t=ac.currentTime+R()*.06,s=ac.createBufferSource(),g=gain(0);s.buffer=noiseBuf;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl*(.3+R()*.7),t+.001);g.gain.setTargetAtTime(0,t+.001,.006+R()*.012);
  chain(s,filt('highpass',1500+R()*3000,.8),g,pan(R()*.8-.4),amb);s.start(t,R()*5);s.stop(t+.12)}
 function bird(lvl){
  const t=ac.currentTime,n=2+Math.floor(R()*4),f=2300+R()*2000,p=pan(R()*1.6-.8);p.connect(amb);
  for(let j=0;j<n;j++){const t0=t+j*(.08+R()*.06),o=ac.createOscillator(),g=gain(0);
   o.frequency.setValueAtTime(f,t0);o.frequency.exponentialRampToValueAtTime(f*(1.25+R()*.4),t0+.04);o.frequency.exponentialRampToValueAtTime(f*.85,t0+.075);
   g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(lvl,t0+.008);g.gain.setTargetAtTime(0,t0+.03,.018);chain(o,g,p);o.start(t0);o.stop(t0+.2)}}
 function tick(){
  if(!live)return;
  if(level.birds>.01&&R()<level.birds*.09)bird(.05*level.birds);
  if(level.fire>.01)for(let k=0;k<3;k++)if(R()<level.fire*.35)crackle(.22*level.fire)}

 // ---------- score: a soft pad, one chord per chapter
 const chords={'Childhood':[50,57,62,66],'First signs':[43,50,55,59,62],'Around Galilee':[45,52,57,61,64],'Beyond Galilee':[40,47,52,55,59],'Judea and Samaria':[47,54,59,62],'Jerusalem':[42,49,54,57,61],'The risen Christ':[50,57,62,64,69],'':[50,57,64,69]};
 function setChord(key,cut){
  if(key===chordKey)return;chordKey=key;const t=ac.currentTime;
  if(chord){const old=chord;old.g.gain.setTargetAtTime(0,t,1.4);setTimeout(old.stop,7000)}
  const g=gain(0),lp=filt('lowpass',cut,.5),oscs=[lfo(.045,cut*.3,lp.frequency)];chain(lp,g,music);
  (chords[key.split('|')[0]]||chords['']).forEach((n,k)=>{for(const d of [-6,6]){const o=ac.createOscillator(),og=gain(k===0?.14:.045);o.type=k===0?'triangle':'sawtooth';o.frequency.value=midi(n);o.detune.value=d+(R()-.5)*4;chain(o,og,lp);o.start();oscs.push(o)}});
  g.gain.setTargetAtTime(.42,t,1.9);
  chord={g,stop(){oscs.forEach(o=>{try{o.stop()}catch(e){}});g.disconnect()}}}

 // ---------- what each scene sounds like
 const sets=s=>new Set(s.split(' '));
 const SEA=sets('boat nets jetty shore coast harbor'),BROOK=sets('river reedsbank valley bethesda egypt'),
  CROWD=sets('temple synagogue portico gate loaves nets jericho palms trial court town cana arcades harbor scroll'),
  BIRDS=sets('hillside orchard garden olivehill palms summit blessing shore well retreat cana town hills border reedsbank river lazarus supper tomb jericho loaves gate cliff'),
  WINDY=sets('wild peak cliff ridge summit egypt coast blessing border');
 function profile(s){
  const {i,t,near,op,r,night,storm,fire}=s,name=op?'':r.name,air=1-near,v={};
  v.wind=.16+.3*air+(WINDY.has(name)?.32*near:0)+(i===13?.5*storm*near:0);
  v.waves=SEA.has(name)?near*(.5+(i===13?.6*storm:0)):0;
  v.brook=BROOK.has(name)?near*(name==='bethesda'?.35:.6):0;
  v.rain=i===13?near*Math.max(0,storm-.25)*.9:0;
  v.fire=fire?near*.7:0;
  v.crowd=CROWD.has(name)&&!night?near*.22:0;
  v.crickets=night||name==='egypt'?near*.5:0;
  level.birds=BIRDS.has(name)&&!night?near*(s.dawn?1:.55):0;
  level.fire=v.fire;
  return v}

 // ---------- narration
 const voices=()=>synth?synth.getVoices().filter(v=>/^en(-|_|$)/i.test(v.lang)):[];
 function bestVoice(){
  const vs=voices(),pick=vs.find(v=>v.voiceURI===opt.voiceURI);if(pick)return pick;
  const score=v=>(/natural|neural|premium|enhanced/i.test(v.name)?6:0)+(/google uk english male|daniel|arthur|ryan|guy|george|oliver/i.test(v.name)?4:0)+(/en-GB/i.test(v.lang)?1:0)+(v.default?.5:0);
  return vs.slice().sort((a,b)=>score(b)-score(a))[0]||null}
 const readRef=s=>s.replace(/•/g,' and ').replace(/(\d+):(\d+)[–-](\d+)/g,'$1, verses $2 to $3').replace(/(\d+):(\d+)/g,'$1, verse $2');
 function script(i){
  if(i===0)return 'Where Jesus Walked. A Gospel atlas, from Bethlehem to Bethany.';
  if(i===48)return '“I am with you always.” '+(opt.refs?'Matthew 28, verse 20.':'');
  const r=rows[i-1];return r.title+'. '+r.story.replace('\n',' ')+(opt.refs?' '+readRef(r.ref)+'.':'')}
 function say(i){
  if(!synth)return;synth.cancel();
  const u=new SpeechSynthesisUtterance(script(i)),v=bestVoice();
  if(v){u.voice=v;u.lang=v.lang}
  u.rate=.93*opt.rate*(api.pace>=1?1.1:1);u.pitch=.94;u.volume=Math.min(1,opt.volume*1.2);
  u.onstart=()=>{duck=.42;mix()};u.onend=u.onerror=()=>{duck=1;mix()};
  setTimeout(()=>synth.speak(u),40)}

 // ---------- mixing and frame sync
 function mix(){
  if(!ac)return;const t=ac.currentTime;
  out.gain.setTargetAtTime(live&&opt.on?opt.volume:0,t,live?.25:.3);
  amb.gain.setTargetAtTime(opt.fx?.9*(duck<1?.6:1):0,t,.35);fx.gain.setTargetAtTime(opt.fx?1:0,t,.2);
  music.gain.setTargetAtTime(opt.music?.55*duck:0,t,.6)}
 function frame(s,k,playing){
  live=!!(ac&&playing&&opt.on);mix();
  if(!live){lastK=-1;return}
  const t=ac.currentTime,v=profile(s);
  for(const [n,g] of Object.entries(L))g.gain.setTargetAtTime(v[n]||0,t,.7);
  const ch=s.op?'':s.r.ch;setChord(ch+'|'+(s.night?'n':'d'),s.night?520:ch==='The risen Christ'?1700:1050);
  const seg=Math.floor(k/168),loc=k%168;
  if(lastK>k||k-lastK>48){if(lastK>k)spoken=-1;lastK=k-1}
  const cross=f=>lastK<seg*168+f&&k>=seg*168+f,root=midi((chords[ch]||chords[''])[0]+24);
  if(cross(3)){if(s.op&&seg===0){chime(root/2,.28);whoosh(3.2,false,.35)}else if(!s.op){chime(root,.16);if(s.travel>.2)whoosh(2.4,true,.42*s.travel)}}
  if(!s.op){
   if(cross(54))whoosh(1.6,false,.22);
   if(cross(72))whoosh(2.6,false,.4);
   if(cross(121)){thump(.42);chime(root*1.5,.1,.05)}}
  if(seg===13)strikes.forEach((f,n)=>{if(cross(Math.round(f*167)+1))thunder(.25+n*.18,1-n*.12)});
  if(seg===40){if(cross(60))thunder(.1,.6,false);if(cross(132))thunder(.2,.75,false)}
  if(seg===48&&cross(12))chime(root,.22);
  if(s.op&&s.globe!==undefined&&((seg===0&&cross(70))||(seg===48&&cross(90)))){thump(.55);whoosh(2.2,seg===48,.3)}
  if(opt.voice&&spoken!==seg&&loc>=6&&loc<120){spoken=seg;say(seg)}
  lastK=k}
 function unlock(){
  if(!ac)build();if(ac.state!=='running')ac.resume();
  if(synth&&!unlock.done){unlock.done=true;const u=new SpeechSynthesisUtterance(' ');u.volume=0;synth.speak(u)}}
 function halt(){live=false;lastK=-1;spoken=-1;if(synth)synth.cancel();duck=1;mix()}
 const api={opt,save,unlock,frame,halt,say,voices,bestVoice,pace:.5,nodes:()=>({ac,out,L,level})};return api})();
