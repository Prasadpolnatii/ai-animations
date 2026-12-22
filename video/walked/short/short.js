// The Short: film scenes in the tall frame on their own timeline, with titles and word-by-word captions.
const HX='Heavy',Y0=1262,SAFE=930;
const shotAt=(q,k,target)=>{const v=clamp((k-q.s)/(q.e-q.s),-.06,1.06),t=T[q.i];zoomTo(q.z);layer(q.i,clamp(lerp(q.v0,q.v1,v),0,.9999),t.s/24+(k-q.s)/CUT.fps,target)};
const heavy=(s,x,y,size,col,align='center',stroke=0)=>{ctx.save();ctx.font=`900 ${size}px ${HX}`;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.letterSpacing='1px';ctx.lineJoin='round';ctx.shadowColor='#000c';ctx.shadowBlur=26;ctx.shadowOffsetY=6;if(stroke){ctx.strokeStyle='#0a0f1c';ctx.lineWidth=stroke;ctx.strokeText(s,x,y)}ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle=col;ctx.fillText(s,x,y);ctx.restore()};
const hw=(s,size)=>{ctx.save();ctx.font=`900 ${size}px ${HX}`;ctx.letterSpacing='1px';const w=ctx.measureText(s).width;ctx.restore();return w};
// words -> short phrases that fit one line
const PH=CUT.words.map((ws,li)=>{const out=[];let g=[];const size=li===0?150:104,max=li===0?860:SAFE;for(const w of ws){const s=[...g,w].map(q=>q[0]).join(' ').toUpperCase();if(g.length&&(hw2(s,size)>max||g.length>=(li===0?3:4)||/[.,]$/.test(g[g.length-1][0]))){out.push(g);g=[]}g.push(w)}if(g.length)out.push(g);return out});
function hw2(s,size){return s.length*size*.46}
function captions(li,sec,end){
 const P=PH[li],hook=li===0,size=hook?168:104;let n=-1;P.forEach((p,j)=>{if(sec>=p[0][1]-.08)n=j});if(n<0)return;const p=P[n],until=n+1<P.length?P[n+1][0][1]-.08:end;if(sec>until)return;
 const pop=out3((sec-p[0][1]+.08)/.16),clean=w=>w.replace(/[.,]$/,'').toUpperCase(),full=p.map(q=>clean(q[0])).join(' ');let fs=size,W1=hw(full,fs);if(W1>SAFE){fs*=SAFE/W1;W1=SAFE}
 const y=hook?1010:Y0+196;ctx.save();ctx.translate(W/2,y);ctx.scale(lerp(.82,1,pop),lerp(.82,1,pop));let x=-W1/2;const sp=hw(' ',fs);
 p.forEach(([w,at],k)=>{const s=clean(w),ww=hw(s,fs),next=k+1<p.length?p[k+1][1]:until,on=sec>=at-.04&&sec<next-.02,seen=sec>=at-.06;ctx.globalAlpha=pop*(seen?1:.38);heavy(s,x,0,fs,on?'#ffd21f':'#ffffff','left',fs*.15);x+=ww+sp});ctx.restore()}
function title(q,sec){
 const r=SCENES[q.i].row,at=q.s/CUT.fps+.10,e=q.e/CUT.fps,inn=out3((sec-at)/.42),a=1-step(e-.22,e-.02,sec),col=CHAP[r.ch]||GOLD;if(inn<=0)return;ctx.save();ctx.globalAlpha=a;
 let fs=138;const w0=width(r.title,fs);if(w0>SAFE)fs*=SAFE/w0;const w=Math.min(SAFE,w0);
 ctx.save();ctx.beginPath();ctx.rect(0,Y0-fs*1.05,W,fs*1.40);ctx.clip();type(r.title,W/2,Y0+(1-inn)*fs*1.2,fs,IV,'Display',600,-.5,1500,'center',26);ctx.restore();
 ctx.fillStyle=col;ctx.fillRect(W/2-w*.5*inn,Y0+34,w*inn,6);ctx.globalAlpha=a*step(.2,.6,sec-at);type('SCRIPTURE  ·  '+r.ref.toUpperCase(),W/2,Y0+84,31,col,'Atlas',600,3,SAFE,'center',12);ctx.restore()}
function endCard(sec,from){
 const a=out3((sec-from)/.45);if(a<=0)return;ctx.save();ctx.globalAlpha=clamp(a);const y=Y0-24+(1-a)*50;type('Where Jesus',W/2,y,150,IV,'Display',600,-1,1500,'center',30);type('Walked',W/2,y+138,158,'#ffd68a','Display',600,-1,1500,'center',30);
 const pulse=1+.025*sin((sec-from)*5),bw=760*pulse,bh=108*pulse,by=y+252;ctx.shadowColor='#0009';ctx.shadowBlur=24;ctx.shadowOffsetY=8;ctx.fillStyle='#e0161b';ctx.beginPath();ctx.roundRect(W/2-bw/2,by-bh/2,bw,bh,22);ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(W/2-322,by-26);ctx.lineTo(W/2-322,by+26);ctx.lineTo(W/2-278,by);ctx.closePath();ctx.fill();ctx.font=`900 70px ${HX}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.letterSpacing='1px';ctx.fillText('WATCH THE FULL FILM',W/2+30,by+4);type('@calledtoserve',W/2,by+126,48,'#fff6e3','Display',600,0,900,'center',20);ctx.restore()}
function renderShort(k){
 k=clamp(Math.round(k),0,CUT.total-1);const S=CUT.shots,n=S.findIndex(q=>k<q.e),q=S[n],sec=k/CUT.fps,M=10;ctx=C.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
 const pre=S[n-1],nx=S[n+1];
 if(q.tr&&pre&&k-q.s<M/2){shotAt(q,k,tmpA2);shotAt(pre,k,tmpB2);join(q.tr,tmpB2,tmpA2,.5+(k-q.s)/M)}
 else if(nx&&nx.tr&&nx.s-k<=M/2){shotAt(q,k,tmpB2);shotAt(nx,k,tmpA2);join(nx.tr,tmpB2,tmpA2,.5-(nx.s-k)/M)}
 else{shotAt(q,k,tmpB2);ctx.drawImage(tmpB2,0,0)}
 // darker floor under the words
 const g=ctx.createLinearGradient(0,880,0,H);g.addColorStop(0,'#02081300');g.addColorStop(.32,'#02081388');g.addColorStop(1,'#020813dd');ctx.fillStyle=g;ctx.fillRect(0,880,W,H-880);
 const li=q.line,last=S.filter(x=>x.line===li).pop(),end=last.e/CUT.fps;
 if(li===0){const d=ctx.createRadialGradient(W/2,960,80,W/2,960,760);d.addColorStop(0,'#020813b0');d.addColorStop(1,'#02081300');ctx.fillStyle=d;ctx.fillRect(0,0,W,H)}
 if(li>0&&li<8)title(q,sec);
 if(li<8)captions(li,sec,end-.12);else{const w=CUT.words[8],cta=w.find(x=>/^watch/i.test(x[0]))[1];if(sec<cta-.12)captions(8,sec,cta-.12);endCard(sec,cta-.10)}
 return C}
C.width=W;C.height=H;const hv=new FontFace('Heavy','url("heavy.woff2")');document.fonts.add(hv);let ready0=false;Object.defineProperty(window,'ready',{get:()=>ready0&&hv.status==='loaded',set:v=>{ready0=v}});hv.load();window.renderAtlas=renderShort;
