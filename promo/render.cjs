// node promo/render.cjs sheet <from> <to> <step> <out.jpg>   |   node promo/render.cjs film <out.mp4> [fps] [subframes] [from] [to]
const {chromium}=require('playwright'),{spawn,execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');
const [,,mode,...a]=process.argv,URL='file://'+__dirname+'/'+(process.env.FILM||'film.html');let DUR=41; // FILM=us/film.html renders the song cut
const open=async(b,w=1920)=>{const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:w/1920});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(URL);await p.evaluate(()=>ready);return p};
const shot=(c,t,q,fmt='jpeg')=>c.p.evaluate(t=>{seek(t);return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))},t).then(()=>c.s.send('Page.captureScreenshot',{format:fmt,quality:q,optimizeForSpeed:true})).then(r=>Buffer.from(r.data,'base64'));
(async()=>{const dir=process.env.PARTS||fs.mkdtempSync(path.join(os.tmpdir(),'film-'));fs.mkdirSync(dir,{recursive:true});/* PARTS=folder keeps finished pieces, so a stopped render carries on */const go=()=>chromium.launch({args:['--allow-file-access-from-files','--disable-dev-shm-usage',...(process.env.FAST?["--disable-frame-rate-limit","--disable-gpu-vsync"]:[])]}),b=await go();
const page=async w=>{const p=await open(b,w);return{p,s:await p.context().newCDPSession(p)}};
if(mode=='sheet'){const[f,to,st]=a.map(Number),T=[];for(let t=f;t<to-1e-6;t+=st)T.push(t);const n=T.length;await Promise.all([0,1,2,3].map(async k=>{const c=await page(480);for(let i=k;i<n;i+=4)fs.writeFileSync(`${dir}/${String(i).padStart(4,0)}.jpg`,await shot(c,T[i],85))}));
  const col=5;execFileSync('ffmpeg',['-v','error','-y','-framerate','1','-i',dir+'/%04d.jpg','-vf',`drawtext=text='%{eif\\:(${f}+t*${st})*1000\\:d}':fontsize=20:fontcolor=red:x=4:y=4,scale=480:-1,tile=${col}x${Math.ceil(n/col)}:padding=3:color=0x444444`,'-frames:v','1','-q:v','3',a[3]])}
else{const out=a[0],fps=+(a[1]||60),C=+(process.env.PAGES||4),DEF=+(a[2]||6);
  // Fast moves need many samples per frame or the blur shows steps. The shop walk is made of stills, so it stays sharp.
  const FAST=[[1.5,1.9],[3.05,3.65],[5.56,5.85],[6.65,7.25],[9.7,9.85],[11.1,11.6],[13.2,13.6],[14.05,15.4],[15.4,15.95],[17,17.6],[19,19.6],[20.7,21.3],[21.75,22.2],[22.85,23.2],[25.6,26.1],[28.68,28.95]];
  const CUTS=[[18,1,12],[19,1,12],[20,1,16],[21.3,1,8],[24.5,1.5,12],[25.25,1.5,16],[26,2,16]]; // the spliced site shots, as in film.html, and their samples
  const first=n=>{let t=n/fps+1e-6;for(const[at,len,q]of CUTS){if(t<at)break;if(t<at+len)return q;t-=len}return t>=15.95&&t<17?1:FAST.some(([x,y])=>t>=x&&t<y)?16:DEF};
  const o=await open(b),own=await o.evaluate(()=>window.SAMPLES&&{s:SAMPLES,d:DUR});await o.close();if(own)DUR=own.d;
  const subs=own?n=>{const t=n/fps+1e-6;return(own.s.find(([x,y])=>t>=x&&t<y)||[0,0,6])[2]}:first;
  const N=Math.round((+a[4]||DUR)*fps),jobs=[];for(let i=Math.round((+a[3]||0)*fps);i<N;){let e=i+1;while(e<N&&e-i<45&&subs(e)==subs(i))e++;jobs.push([i,e,subs(i),jobs.length]);i=e}const parts=jobs.map((_,i)=>`${dir}/${String(i).padStart(3,0)}.mkv`);
  const done=j=>{try{return+execFileSync('ffprobe',['-v','error','-count_packets','-show_entries','stream=nb_read_packets','-of','csv=p=0',parts[j[3]]],{stdio:['ignore','pipe','ignore']})==j[1]-j[0]}catch{return false}};
  if(process.env.PARTS){const all=jobs.length;jobs.splice(0,all,...jobs.filter(j=>!done(j)));console.log('left to draw',jobs.length,'of',all,'pieces,',jobs.reduce((n,j)=>n+j[1]-j[0],0),'frames')}
  await Promise.all([...Array(C)].map(async()=>{const own=await go(),p=await open(own),c={p,s:await p.context().newCDPSession(p)};/* a browser each: one shared browser draws on a single core */for(let j;(j=jobs.shift());){const id=j[3],sub=j[2];
    // each finished frame is the average of `sub` moments inside it: real motion blur
    const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',fps*sub,'-i','-','-vf',(sub>1?`tmix=frames=${sub},select='eq(mod(n\\,${sub})\\,${sub-1})',setpts=N/${fps}/TB,`:'')+'scale=out_color_matrix=bt709:out_range=tv,format=yuv444p','-r',fps,'-c:v','libx264','-preset','ultrafast','-qp','8',parts[id]],{stdio:['pipe','inherit','inherit']});
    for(let n=j[0];n<j[1];n++)for(let s=0;s<sub;s++){const bf=await shot(c,(n+s/sub)/fps,94);if(!ff.stdin.write(bf))await new Promise(r=>ff.stdin.once('drain',r))}
    ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('part',id+1,'/',parts.length)}await own.close()}));
  fs.writeFileSync(dir+'/l.txt',parts.map(p=>`file '${p}'`).join('\n'));
  execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',dir+'/l.txt','-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',out])}
await b.close();if(!process.env.PARTS)fs.rmSync(dir,{recursive:true})})();
