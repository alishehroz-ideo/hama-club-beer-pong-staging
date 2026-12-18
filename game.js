'use strict';
const $=s=>document.querySelector(s),canvas=$('canvas'),c=canvas.getContext('2d'),box=$('dialog'),PI=Math.PI;
let muted=false,ac,best=0,ranking=[],lastName='',storage=true;
try{muted=localStorage.pkpMute==='1';lastName=localStorage.pkpName||'';ranking=JSON.parse(localStorage.pkpClear30B20v1||'[]').filter(a=>a&&typeof a.name==='string'&&Number.isFinite(a.score)).sort((a,b)=>b.score-a.score).slice(0,10)}catch{storage=false}

// Blue Current — one 30-second track per round, with separate BGM and master mute.
let track=null,song=null,musicEnabled=true,volume=55,preview=null;
try{const saved=Number(localStorage.hamaLevel);if(saved>0&&saved<=100)volume=saved}catch{}
const levelForRound=()=>volume/55*(left<=10?.13:.205);
try{musicEnabled=localStorage.hamaBgm!=='off'}catch{}
function musicIcon(){
  $('#musicSlash').style.display=musicEnabled?'none':'';
  $('#music').setAttribute('aria-pressed',String(musicEnabled));
  $('#music').title='BGM設定'
}
function stopMusic(){
  if(!track)return;
  const {source,level}=track;track=null;
  level.gain.setTargetAtTime(0,ac.currentTime,.035);
  source.stop(ac.currentTime+.2)
}
function syncMusic(){
  if(!active||muted||!musicEnabled||!song||!ac){stopMusic();return}
  if(track)return;
  const offset=Math.max(0,(performance.now()+30000-deadline)/1000);
  if(offset>=song.duration)return;
  const source=ac.createBufferSource(),level=ac.createGain(),duck=ac.createGain();
  source.buffer=song;level.gain.value=levelForRound();
  source.connect(level).connect(duck).connect(ac.destination);
  source.onended=()=>{if(track?.source===source)track=null};
  track={source,level,duck};source.start(0,offset)
}
function duckMusic(){
  if(!track)return;
  let g=track.duck.gain,t=ac.currentTime;
  g.cancelScheduledValues(t);g.setTargetAtTime(.53,t,.024);g.setTargetAtTime(1,t+.85,.27)
}
musicIcon();
function stopPreview(){
  if(preview){preview.source.stop();preview=null}
  $('#preview').textContent='試聴'
}
function closeSettings(){
  stopPreview();$('#mix').hidden=true;$('#music').setAttribute('aria-expanded','false')
}
function showVolume(){
  $('#vol').value=musicEnabled?volume:0;
  $('#volText').textContent=musicEnabled?volume+'%':'OFF';
  $('#onoff').textContent=musicEnabled?'BGMをオフ':'BGMをオン';
  $('#preview').disabled=active||muted||!musicEnabled;
  $('#mixHint').textContent=muted?'全体の音がミュート中です':active?'プレイ中':'';
  musicIcon()
}
function setVolume(value){
  musicEnabled=value>0;
  if(musicEnabled)volume=value;else stopPreview();
  try{localStorage.hamaLevel=volume;localStorage.hamaBgm=musicEnabled?'on':'off'}catch{}
  showVolume();syncMusic();
  if(track)track.level.gain.setTargetAtTime(levelForRound(),ac.currentTime,.018);
  if(preview)preview.gain.gain.setTargetAtTime(volume/55*.205,ac.currentTime,.018)
}
$('#music').onclick=()=>{
  if(!$('#mix').hidden){closeSettings();return}
  showVolume();$('#mix').hidden=false;$('#music').setAttribute('aria-expanded','true')
};
$('#vol').oninput=e=>setVolume(Number(e.target.value));
$('#onoff').onclick=()=>setVolume(musicEnabled?0:volume);
$('#closeMix').onclick=closeSettings;
$('#preview').onclick=async()=>{
  if(preview){stopPreview();return}
  ac??=new AudioContext();await ac.resume();await trackReady;
  if(active||muted||!musicEnabled||$('#mix').hidden||preview)return;
  if(!song){$('#mixHint').textContent='BGMを読み込めませんでした';return}
  const source=ac.createBufferSource(),gain=ac.createGain();
  source.buffer=song;gain.gain.value=volume/55*.205;
  source.connect(gain).connect(ac.destination);preview={source,gain};
  source.onended=()=>{if(preview?.source===source){preview=null;$('#preview').textContent='試聴'}};
  source.start();$('#preview').textContent='停止'
};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSettings()});
async function prepareTrack(){
  const decoder=new OfflineAudioContext(2,1,24000);
  song=await decoder.decodeAudioData(await (await fetch('assets/BlueCurrent.wav')).arrayBuffer());
  syncMusic()
}
const trackReady=prepareTrack().catch(()=>{});
const reducedFX=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function venueLights(){
  if(reducedFX)return;
  const t=active?(performance.now()+30000-deadline)/1000:clock*.675;
  const beat=t*128/60,hit=Math.exp(-5*(beat%1)),phase=beat*Math.PI/8;
  const ratio=Math.max(W/1000,H/600),w=1000*ratio,h=600*ratio;
  const near=Math.min(427,W/2-8),bottom=450+H/2;
  c.save();c.beginPath();c.rect(-W/2,450-H/2,W,H);
  c.moveTo(-222,196);c.lineTo(222,196);c.lineTo(near,bottom);c.lineTo(-near,bottom);c.closePath();
  c.roundRect(-227,41,454,136,13);c.clip('evenodd');
  c.translate(-w/2,(900-H)/2-(h-H)*.18);c.scale(ratio,ratio);
  c.globalCompositeOperation='screen';
  // Luminous waves running along the existing ceiling grid.
  for(let j=0;j<3;j++){
    let pos=((beat/12+j/3)%1)*1450-225;
    let col=['#00dbff','#ac45ff','#3379ff'][j];
    let g=grad(pos-125,0,pos+125,0,col+'00',col+'a4',col+'00');
    c.save();c.beginPath();c.moveTo(85,10);c.lineTo(927,10);c.lineTo(788,219);c.lineTo(196,219);c.closePath();c.clip();
    c.globalAlpha=.54+.24*hit;for(let y=10;y<220;y+=5){c.globalAlpha=(.5+.24*hit)*Math.sin((y-10)*Math.PI/210);rect(0,y,1000,5,g)}
    c.restore()
  }
  for(let side of [-1,1]){
    let x=500+side*340,dx=side*(65+Math.sin(phase+side)*135);
    let col=side<0?'#0bbfff':'#af41ff';
    c.save();c.translate(x,53);c.rotate(-Math.atan2(dx,520));
    let g=grad(-80,0,80,0,col+'00',col+'55',col+'00');
    c.globalAlpha=.085;
    for(let i=1;i<=13;i++){
      let r=30+6*i;
      poly(g,-4,0,4,0,r,450+i*10,-r,450+i*10)
    }c.restore();
    glow(x,54,54+hit*16,col+'aa');
    glow(x+dx,531,135,col+'80')
  }
  for(let i=0;i<68;i++){
    let a=i*2.4+phase*.36,x=500+Math.sin(a)*(265+i%13*20),y=190+(i*107%374)+Math.cos(a*2)*35;
    c.globalAlpha=(.19+.45*hit)*(.5+.5*Math.sin(i+t*3));
    oval(x,y,2.9,y>432?1.2:2.3,i%3?'#aaecff':'#f6afff')
  }
  c.restore()
}

// 効果音と歓声
function soundIcon(){$('#wave').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14')}
soundIcon();
function tone(f,d=.1,delay=0){if(muted)return;try{ac??=new AudioContext();ac.resume();let o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+delay;o.type='sine';o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*1.25,s+d);g.gain.setValueAtTime(.12,s);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+d)}catch{}}
$('#sound').onclick=()=>{closeSettings();muted=!muted;soundIcon();tone(600);syncMusic();try{localStorage.pkpMute=+muted}catch{}};

// CC0 recordings: Breviceps, Small applause; Bansemer, Large crowd applause; qubodup, Short Crowd Cheer.
// https://freesound.org/s/462362/ https://freesound.org/s/160493/ https://freesound.org/s/182571/
let cheer=null,playing=null;
function hush(fade=.012){
  if(!playing)return;
  const {source,gain}=playing;
  gain.gain.setTargetAtTime(0,ac.currentTime,fade);
  source.stop(ac.currentTime+fade*5);playing=null
}
$('#sound').addEventListener('click',()=>{if(muted)hush()});
async function loadClaps(){
  const decoder=new OfflineAudioContext(1,1,24000);
  cheer=await decoder.decodeAudioData(await (await fetch('assets/HamaClub-Cheer.wav')).arrayBuffer())
}
loadClaps().catch(()=>{});
function applaud(){
  if(muted||!ac||!cheer)return;
  duckMusic();
  if(playing&&ac.currentTime-playing.start<.4)return;
  hush(.065);
  const source=ac.createBufferSource(),gain=ac.createGain();
  source.buffer=cheer;source.connect(gain).connect(ac.destination);
  playing={source,gain,start:ac.currentTime};
  source.onended=()=>{if(playing?.source===source)playing=null};source.start()
}

// Canvas 描画用の関数
function fill(s){c.fillStyle=s;c.fill()}
function oval(x,y,a,b,s){c.beginPath();c.ellipse(x,y,a,b,0,0,7);fill(s)}
function poly(s,...p){c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();fill(s)}
function rect(x,y,w,h,s,k=0){c.beginPath();c.roundRect(x,y,w,h,k);fill(s)}
function grad(x,y,u,v,...colors){let g=c.createLinearGradient(x,y,u,v);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
function label(str,x,y,size,color='white',edge=0,italic=false){c.font=(italic?'italic ':'')+'1000 '+size+'px Arial,"Yu Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';if(edge){c.lineWidth=edge;c.strokeStyle='#13091e';c.strokeText(str,x,y)}c.fillStyle=color;c.fillText(str,x,y)}
function line(color,width,...pts){
  c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke()
}
function neon(col,w,...p){c.save();c.shadowColor=col;c.shadowBlur=17;line(col,w+3,...p);c.shadowBlur=7;line('#fff9eb',w,...p);c.restore()}
function glow(x,y,r,col){
  let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');oval(x,y,r,r,g)
}

let W,H,D,S,bg,bar=new Image(),glass=new Image();

// 投球数とコンボの集計
const limit=20;
const clearPoints=100,timeRate=5;
let clears=[],basePoints=0;
function clearRack(){
  const seconds=Math.max(0,Math.min(30,Math.ceil(deadline/1000-sim-1e-8)));
  const points=clearPoints+timeRate*seconds;
  clears.push({seconds,points,at:sim});
  score+=points;
}
function breakdown(){
  const lines=[
    ['カップ得点（'+hits+'個）',basePoints],
    ['コンボ（最大'+peak+'連続）',bonus],
    ['全消し（'+clears.length+'回 × '+clearPoints+'点）',clears.length*clearPoints],
    ['時間（'+(clears.map(r=>r.seconds).join('秒＋')||0)+'秒）× '+timeRate+'点',clears.reduce((a,r)=>a+r.seconds*timeRate,0)]
  ];
  for(let [text,value] of lines){
    const row=document.createElement('div'),num=document.createElement('b');
    row.className='breakdown';row.textContent=text;num.textContent=value+' 点';row.append(num);$('#list').append(row)
  }
}
let splashes=[],streak,peak,bonus,nextShot,outcomes,awards;
function multiplier(n){return n>=4?2:n===3?1.5:n===2?1.2:1}
function settle(b,p=null){
// A late bounce must resolve before scoring subsequent throws.
  if(b.order===undefined)b.order=nextShot;
  if(b.order<nextShot||outcomes.has(b.order))return;
  outcomes.set(b.order,p);
  while(outcomes.has(nextShot)){
    let target=outcomes.get(nextShot);
    outcomes.delete(nextShot++);
    if(!target){streak=0;continue}
    hits++;streak++;peak=Math.max(peak,streak);
    let pts=Math.round(target.pts*multiplier(streak));
    basePoints+=target.pts;score+=pts;bonus+=pts-target.pts;
    awards.push({x:target.x,z:target.z,at:sim,pts,col:target.col})
  }
}
const comboColor=()=>streak>=4?'#ffca45':streak===3?'#ff72f1':'#5dfaff';
function comboDisplay(){
  if(streak<2)return;
  const col=comboColor();
  c.save();c.translate(aim?(aim.tx<0?1:-1)*137:0,636);if(aim)c.scale(.61,.72);
  const t=sim-(awards.at(-1)?.at??-1),k=1+.19*Math.sin(Math.min(1,t/.32)*PI);
  c.globalAlpha=aim?.93:1;
  for(let side of [-1,1]){
    c.save();c.scale(side,1);c.globalAlpha*=.7+.3*Math.cos(13*t);
    for(let j=0;j<3;j++){let x=114+14*j;line(col,3,x,-8,x+7,0,x,8)}
    c.restore()
  }
  c.scale(k,k);c.shadowBlur=14;c.shadowColor=col;
  label(streak+' COMBO',-37,0,24,'#ffffff',4,true);
  label('×'+multiplier(streak),68,0,31,col,4,true);
  c.restore()
}
function canThrow(){return attempts<limit&&left>0}
let score,hits,attempts,left,deadline,sim,active,drag,aim,balls,cups,drops,refill,ready,clock=0,effect,stamp;

// ゲーム開始・ランキング・結果画面
function reset(){
  stopMusic();
  box.close();clears=[];basePoints=0;streak=peak=bonus=nextShot=0;outcomes=new Map();splashes=[];awards=[];score=hits=attempts=deadline=refill=ready=0;left=30;active=false;drag=aim=effect=null;balls=[];drops=[];waves=[];paper=[];hush();rack();$('#rank').hidden=false
}
function ui(tag,title,msg,go,fn,sub,back){
  $('small').textContent=tag;$('h1').textContent=title;$('p').textContent=msg;$('#list').replaceChildren();$('#warn').textContent=storage?'':'この環境では記録はページを閉じるまで有効です';
  $('#go').textContent=go;$('#go').onclick=fn;$('#sub').hidden=!sub;$('#sub').textContent=sub||'';$('#sub').onclick=back||null;
  box.oncancel=e=>{e.preventDefault();if(!sub)fn()};if(!box.open)box.showModal();box.scrollTop=0
}
function board(me){
  ui('HAMA CLUB   /   TOP 10','スコアランキング',me?(ranking.includes(me)?'今回の記録　'+(1+ranking.filter(p=>p.score>me.score).length)+' 位　・　'+score+' 点':'今回の記録　'+score+' 点　・　トップ10圏外'):ranking.length?'このブラウザの上位10プレイ　／　30秒・20球・全消しボーナスあり':'まだ記録がありません。最初のスコアを残そう！',me?'もう一度プレイ':'ゲームに戻る',reset);
  let rank=0;
  ranking.forEach((a,i)=>{
    if(!i||ranking[i-1].score!==a.score)rank=i+1;
    let row=document.createElement('div');row.className='row'+(me===a?' mine':'');
    for(let [tag,v] of [['b',rank+'位'],['span',a.name],['em',a.throws+' 投'],['i',a.score+'点']]){let e=document.createElement(tag);e.textContent=v;row.append(e)}
    $('#list').append(row)
  })
}
$('#rank').onclick=()=>{if(!active){closeSettings();board()}};
function finish(){
  closeSettings();
  stopMusic();
  active=false;drag=aim=null;tone(480,.095);tone(740,.15,.13);
  let input=document.createElement('input');input.maxLength=10;input.placeholder='名前を入力（省略可）';input.ariaLabel='ランキング名';input.value=lastName;
  function save(){
    let name=input.value.trim()||'ゲスト',entry={name,score,hits,peak,bonus,basePoints,clearSeconds:clears.map(r=>r.seconds),throws:attempts};lastName=input.value.trim();
    ranking.unshift(entry);ranking.sort((a,b)=>b.score-a.score);ranking=ranking.slice(0,10);
    try{localStorage.pkpClear30B20v1=JSON.stringify(ranking);localStorage.pkpName=lastName}catch{storage=false}board(entry)
  }
  ui(score>(ranking[0]?.score||0)?'NEW RECORD':attempts===limit?'20 BALLS':'TIME UP','',attempts+' 投中 '+hits+' 個成功　／　成功率 '+Math.round(hits*100/attempts)+' %','ランキングに登録',save,'登録せずもう一度',reset);
  breakdown();
  $('h1').innerHTML='<strong>'+score+'</strong> 点';$('#list').append(input);input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();save()}}
}

// 店内写真とテーブル
function scenery(){
  let ratio=Math.max(W/1000,H/600),w=1000*ratio,h=600*ratio;
  c.drawImage(bar,-w/2,(900-H)/2-(h-H)*.18,w,h);
  rect(-W/2,(900-H)/2,W,H,grad(0,0,0,900,'#0504242b','#06062b33','#01042366'));
  const far=222,near=Math.min(427,W/2-8),bottom=900+(H-900)/2;
  c.save();poly('#080910',-far,196,far,196,near,bottom,-near,bottom);c.clip();
  c.save();c.globalAlpha=.29;c.translate(0,525);c.scale(1,-.8);c.drawImage(bar,-w/2,0,w,h);c.restore();
  rect(-near,196,near*2,bottom,grad(0,178,0,885,'#061137d5','#040f31c0','#070a27f0','#090d2b'));
  for(let side of [-1,1]){
    c.save();c.scale(side,1);
    glow(235,410,310,side<0?'#9b45ff40':'#23dfff36');
    for(let i=0;i<6;i++){let x=far-12-i*6;line(i===0?'#bce9ffb0':'#798bff3a',i?1:1.5,x,201,near-14-i*10,bottom)}
    c.restore()
  }
  for(let j=0;j<13;j++){
    let y=196+j*62;
    line('#99c9ff28',1,-near,y,near,y);
    for(let i=-6;i<=6;i++){
      let x=i*132+(j%2)*66;
      line('#91acff33',1,x-66,y+62,x,y,x+66,y+62)
    }
  }
  c.restore();
  neon('#275dff',4,-near,bottom,-far,196,far,196,near,bottom);
  neon('#ab50ff',1,-near+9,bottom,-far+8,203,far-8,203,near-9,bottom);
}
let sign;
function resize(){
  if(!sign){
    sign=document.createElement('canvas');sign.width=330;sign.height=160;
    let g=sign.getContext('2d');g.drawImage(bar,330,325,330,160,0,0,330,160);
    g.globalCompositeOperation='destination-in';
    let fade=g.createLinearGradient(0,0,0,160);
    for(let [a,col] of [[0,'transparent'],[.2,'white'],[.8,'white'],[1,'transparent']])fade.addColorStop(a,col);
    g.fillStyle=fade;g.fillRect(0,0,330,160)
  }

  D=Math.min(devicePixelRatio,2);S=Math.min(innerHeight/900,innerWidth/500);W=innerWidth/S;H=innerHeight/S;
  canvas.width=innerWidth*D;canvas.height=innerHeight*D;c.setTransform(D*S,0,0,D*S,canvas.width/2,(H-900)*D*S/2);
  scenery();bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height;bg.getContext('2d').drawImage(canvas,0,0);drag=aim=null
}
const R=20,A=54,Y=119,G=9806.65,water=46;

// カップ配置 [個数, 奥行き, 間隔, 基本点, 色]
const rows=[[4,1110,116,40,'#ff9eb6'],[3,845,119,30,'#ffe592'],[2,610,121,20,'#7dffe0'],[1,410,0,10,'#b3efff']];
function rack(){
  cups=rows.flatMap(([n,z,gap,pts,col])=>Array.from({length:n},(_,i)=>({x:(i-(n-1)/2)*gap,z,pts,col,hit:0})))
}
// Perspective camera. World distances are mm, time is in seconds, y is up.
const pitch=Math.asin(.485/1.45),sn=Math.sin(pitch),cs=Math.cos(pitch),invD=.00055/cs;
function project(x,y,z){
  const k=1.45/(1+invD*(cs*z-sn*y));
  return [x*k,450+((395/1.45)-sn*z-cs*y)*k,k]
}
const brand=new Image();
let ballPrint;
function createBallPrint(){
  // The circular emblem and wordmark use separate areas of the venue's artwork.
  ballPrint=document.createElement('canvas');
  ballPrint.width=ballPrint.height=640;
  let g=ballPrint.getContext('2d');
  g.imageSmoothingQuality='high';
  g.save();g.beginPath();g.arc(320,187,172,0,2*PI);g.clip();
  g.drawImage(brand,106,110,369,369,148,15,344,344);
  g.restore();
  // Use the light lettering as a mask for dark ink on the white ball.
  g.save();g.fillStyle='white';g.fillRect(5,382,630,232);g.globalCompositeOperation='difference';g.drawImage(brand,522,230,630,232,5,382,630,232);g.restore();
  g.save();g.globalCompositeOperation='screen';g.fillStyle='#0e1846';g.fillRect(5,382,630,232);g.restore()
}
function sphere(x,y,r,angle){
  c.save();c.translate(x,y);c.scale(r,r);
  let g=c.createRadialGradient(-.24,-.48,.04,-.05,-.17,1.17);
  for(let [k,col] of [[0,'#fffef6'],[.34,'#fffbe9'],[.63,'#f2e5d8'],[.82,'#b7acbb'],[.96,'#727487'],[1,'#d7a88b']])g.addColorStop(k,col);
  oval(0,0,1,1,g);c.clip();
  for(let side of [-1,1]){c.save();c.scale(side,1);glow(.99,.03,.68,side<0?'#ff498887':'#50eaff9d');c.restore()}
  glow(-.36,-.72,.5,'#ffffffbd');
  c.rotate(angle);c.globalAlpha=.8;
  c.beginPath();c.ellipse(0,0,.92,1.01,0,0,7);c.strokeStyle='#6d596724';c.lineWidth=.013;c.stroke();
  c.globalAlpha=.97;
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.globalCompositeOperation="multiply";c.drawImage(ballPrint,-.74,-.75,1.48,1.48);
  c.restore()
}
function drawCup(p){
  let [x,y,k]=project(p.x,Y,p.z),r=A*k,w=r*2.15,h=(project(p.x,0,p.z)[1]-y)/.755,l=x-w*.502,u=y-h*.173;
  c.save();if(p.hit)c.globalAlpha=Math.max(0,1-(sim-p.hit)/.38);
  if(p.hit){glow(x,y+45,107,'#ffce5e77')}
  c.drawImage(glass,l,u,w,h);
// Frosted numerals follow the front wall and fade with the glass.
  c.save();
  c.translate(x,u+h*.444);
  c.font='500 '+(r*.31)+'px Arial,sans-serif';
  c.textAlign='center';c.textBaseline='middle';
  let digits=String(p.pts);
  for(let j=0;j<2;j++){
    let side=j*2-1;
    c.save();c.translate(side*r*.092,0);c.rotate(-side*.038);c.scale(.95,1);
    c.fillStyle='rgba(24,15,24,.32)';c.fillText(digits[j],0,.8);
    c.fillStyle=grad(0,-r*.15,0,r*.15,'#fffdf1dd','#fffef5b8','#fff4dd99');
    c.fillText(digits[j],0,0);c.restore()
  }
  c.restore()
  for(let b of balls)if(b.inside===p){
    if(b.bounced&&b.entry&&sim-b.entry.t<.33){
      c.save();c.globalAlpha*=1-(sim-b.entry.t)/.33;
      c.beginPath();c.ellipse(x,y,r,r*.424,0,0,PI*2);c.strokeStyle='#a8faff';c.lineWidth=2;c.stroke();c.restore()
    }
    let [bx,by,bk]=project(b.x,b.y,b.z);
    sphere(bx,by,R*bk,b.spin);
    c.save();c.beginPath();c.moveTo(x-r,y);c.ellipse(x,y,r,r*.424,0,PI,0,true);c.lineTo(x+r,u+h);c.lineTo(x-r,u+h);c.closePath();c.clip();
    c.globalAlpha*=.54;c.drawImage(glass,l,u,w,h);c.restore()
  }
  c.restore()
}
function hud(){
  c.save();
  c.shadowBlur=21;c.shadowColor='#0b35ff';
  rect(-226,42,452,134,grad(0,42,0,176,'#17367b','#030a2a','#0c184d'),12);
  c.shadowBlur=0;c.lineWidth=2;c.strokeStyle='#83d6ff';c.stroke();
  c.save();c.clip();
  for(let i=-225;i<226;i+=4)line('#01072482',1,i,42,i,176);
  for(let j=43;j<176;j+=4)line('#69bbff20',1,-226,j,226,j);
  c.restore();
// The original venue sign from the supplied front view.
  c.save();c.globalCompositeOperation='screen';
  c.drawImage(sign,-93,46,186,84);
  c.restore();
  const remaining=limit-attempts;
  label('残り '+remaining+' 球',0,136,20,remaining<=3?'#ff9aa9':'#b5fbff');
  for(let side of [-1,1]){
    let x=side*161,col=side<0?'#8cfaff':left<=10?'#ff839d':'#f6eaff';
    line('#8bdcff82',1,side*99,64,side*99,146);
    label(side<0?'スコア':'残り秒数',x,72,16,'#cae5ff');
    c.shadowColor=side<0?'#00caff':'#996bff';c.shadowBlur=12;
    label(side<0?score:Math.ceil(left),x,120,side<0&&score>=1000?43:54,col,0,true);c.shadowBlur=0
  }
  rect(-209,160,418,5,'#192252',2);if(left>0)rect(-209,160,418*left/30,5,left<=10?'#ff5576':grad(-209,0,209,0,'#68faff','#6ea7ff','#d88eff'),2)
  c.restore()
}
// Thin hollow sphere, 40 mm, 2.7 g. Approximate drag and lift.
const mass=.0027,area=PI*(R/1000)**2,rho=1.2,Cd=.47;
const dragK=.5*rho*area*Cd/(mass*1000),liftK=.5*rho*area*.55*(R/1000)/mass;
const step=1/480;

// 投球と飛行軌道
function flight(b,h){
  let {vx:x,vy:y,vz:z,wx:i,wy:j,wz:k}=b;
  const q=dragK*Math.hypot(x,y,z);
  let u=x+.5*h*(-q*x+liftK*(j*z-k*y)),v=y+.5*h*(-G-q*y+liftK*(k*x-i*z)),w=z+.5*h*(-q*z+liftK*(i*y-j*x));
  const d=dragK*Math.hypot(u,v,w);
  b.x+=h*u;b.y+=h*v;b.z+=h*w;
  b.vx+=h*(-d*u+liftK*(j*w-k*v));b.vy+=h*(-G-d*v+liftK*(k*u-i*w));b.vz+=h*(-d*w+liftK*(i*v-j*u));
  const decay=Math.exp(-h*.32);b.wx*=decay;b.wy*=decay;b.wz*=decay
}
function launch(x,z){
// A swipe sets range and azimuth, with a steeper release for short tosses.
// Solve speed at the descending rim-height crossing, without looking up any cup.
  let range=Math.hypot(x,z),yaw=Math.atan2(x,z),deg=Math.max(39,55-.0115*range);
  let a=deg*PI/180,ux=Math.sin(yaw),uz=Math.cos(yaw);
  function make(v){
    let speed=v*Math.cos(a);
    return {x:0,y:92,z:0,vx:ux*speed,vy:v*Math.sin(a),vz:uz*speed,wx:-uz*13,wy:0,wz:ux*13,age:0,spin:-.16,deg,yaw,speed:v,tx:x,tz:z}
  }
  function arc(b){
    for(let j=1;j<440;j++){
      let ox=b.x,oy=b.y,oz=b.z;
      flight(b,step);
      if(b.y<=Y&&oy>Y){
        let f=(oy-Y)/(oy-b.y);
        return Math.hypot(ox+(b.x-ox)*f,oz+(b.z-oz)*f)
      }

    }
    return 0
  }
  let lo=600,hi=5600;
  for(let j=0;j<15;j++){
    let mid=(lo+hi)/2;if(arc(make(mid))<range)lo=mid;else hi=mid
  }
  let out=make((hi+lo)/2);
  return out
}
let waves=[];

// 発光・衝突・紙吹雪
function onTable(x,z){
  // Use the same projected trapezoid for contact, ripples and shadows.
  if(1+invD*cs*z<=0)return false;
  const [px,py]=project(x,0,z);
  const near=Math.min(427,W/2-8),bottom=450+H/2;
  return py>=196 && py<=bottom && Math.abs(px)<=222+(near-222)*(py-196)/(bottom-196);
}
function pulse(x,z,col,power){
  if(!onTable(x,z))return;
  waves.push({x,z,col,power,at:sim})
}
function lights(){
  if(!waves.length)return;
  const near=Math.min(427,W/2-8),bottom=450+H/2;
  c.save();c.beginPath();
  c.moveTo(-222,196);c.lineTo(222,196);c.lineTo(near,bottom);c.lineTo(-near,bottom);
  c.closePath();c.clip();c.globalCompositeOperation='lighter';
  for(let {x,z,col,at,power} of waves){
    let u=(sim-at)/.84;if(u<0||u>=1)continue;
    let [cx,cy,k]=project(x,0,z),r=24+206*(1-(1-u)**2);
    let squash=Math.max(.22,.55-z*.00016);
    
    for(let i=-8;i<=8;i++)for(let j=0;j<13;j++){
      let a=i*45,b=205+j*52+(i%2)*26;
      if(Math.abs(b-cy)>155)continue;
      let delta=Math.abs(Math.hypot(a-cx,(b-cy)/squash)-r*k);
      if(delta>63)continue;
      c.globalAlpha=.58*power*(1-u)**1.6*(1-delta/63);
      poly(col+'5a',a-29,b,a-14,b-25,a+14,b-25,a+29,b,a+14,b+25,a-14,b+25);
      line(col,1.25,a-29,b,a-14,b-25,a+14,b-25,a+29,b,a+14,b+25,a-14,b+25,a-29,b)
    }
    c.save();c.translate(cx,cy);c.scale(k,k*squash);
    c.globalAlpha=power*(1-u)**2;glow(0,0,r*1.5,col+'79');glow(0,0,85,col+'82');
    c.shadowColor=col;c.shadowBlur=13;
    for(let j=0;j<2;j++){
      let a=r-j*38;if(a<4)continue;
      c.beginPath();c.arc(0,0,a,0,2*PI);c.strokeStyle=col;c.lineWidth=4-j*2;c.stroke();
      c.lineWidth=1;c.strokeStyle='#fff8ed';c.stroke()
    }
    c.restore()
  }
  c.restore()
}
function tap(freq,length,volume,wet=false){
  if(muted||!ac)return;
  let n=Math.ceil(ac.sampleRate*length),buf=ac.createBuffer(1,n,ac.sampleRate),a=buf.getChannelData(0),v=0;
  for(let j=0;j<n;j++){
    let t=j/ac.sampleRate,u=t/length;
    v=.65*v+.35*(Math.random()*2-1);
    a[j]=volume*Math.exp(-u*5)*(wet?1.5*v+.25*Math.sin(6.28*freq*t*(1+u*2)):.25*v+.54*Math.sin(6.28*freq*t)+.2*Math.sin(6.28*freq*1.69*t))
  }
  let src=ac.createBufferSource();src.buffer=buf;src.connect(ac.destination);src.start()
}
function ping(b,f){
  if(!b.noise||sim-b.noise>.064){tap(f,.058,.082);b.noise=sim}
}
function collide(b,nx,ny,nz,depth,e,mu=.19){
  b.x+=nx*depth;b.y+=ny*depth;b.z+=nz*depth;
  let v=nx*b.vx+ny*b.vy+nz*b.vz;
  if(v>=0)return;
// Tangent velocity at contact includes spin. I=2/3 mR².
  let tx=b.vx-v*nx-R*(b.wy*nz-b.wz*ny),ty=b.vy-v*ny-R*(b.wz*nx-b.wx*nz),tz=b.vz-v*nz-R*(b.wx*ny-b.wy*nx);
  let j=-(1+e)*v,f=Math.min(.4,mu*j/(Math.hypot(tx,ty,tz)||1));
  b.vx+=j*nx-f*tx;b.vy+=j*ny-f*ty;b.vz+=j*nz-f*tz;
  b.wx+=1.5*f*(ny*tz-nz*ty)/R;b.wy+=1.5*f*(nz*tx-nx*tz)/R;b.wz+=1.5*f*(nx*ty-ny*tx)/R;
  if(v< -170)ping(b,610+Math.min(640,-v*.19))
}
let paper=[];
const colors=['#ffd141','#fff5a6','#ff3979','#54edff','#68ffb2','#c285ff','#ff9852'];
function celebrate(p){
  let [x,y]=project(p.x,Y,p.z);
  let clear=cups.every(q=>q.hit),count=clear?176:74+p.pts;
  for(let i=0;i<count;i++){
    let side=i%2?1:-1,jet=i<count*.37;
    let spread=side*(.25+Math.random()*1.19),v=350+Math.random()*500;
    let w=4+Math.random()*5;
    paper.push({
      x:jet?side*Math.min(W*.49,435):x+side*Math.random()*33,y:jet?625+Math.random()*48:y+Math.random()*21,
      vx:jet?-side*(190+Math.random()*470):v*Math.sin(spread),vy:jet?-780-Math.random()*545:-v*Math.cos(spread),
      birth:sim+Math.random()*.065,life:(jet?1.25:.83)+Math.random()*.6,
      spin:Math.random()*6,rate:6+Math.random()*13,w,h:w*(1.1+Math.random()*1.6),
      color:i%5?colors[Math.floor(Math.random()*colors.length)]:p.col
    })
  }
  if(paper.length>420)paper.splice(0,paper.length-420);
  applaud(p.pts)
}
function shower(){
  if(!paper.length)return;
  paper=paper.filter(q=>sim-q.birth<q.life);
  c.save();
  for(let q of paper){
    let t=sim-q.birth;if(t<0)continue;
    let rot=q.spin+t*q.rate,drag=(1-Math.exp(-2.55*t))/2.55;
    let x=q.x+q.vx*drag+Math.sin(rot*.65)*18*t;
    let y=q.y+q.vy*drag+415*(t-drag);
    if(y>890||Math.abs(x)>W/2+11)continue;
    let fade=Math.min(1,(q.life-t)*3.2);
    if(y<182&&Math.abs(x)<230)fade*=.08;
    if(aim||balls.some(b=>!b.sunk))fade*=.46;
    c.save();c.translate(x,y);c.rotate(rot*.73);c.scale(Math.max(.13,Math.abs(Math.cos(rot))),1);
    c.globalAlpha=fade; c.fillStyle=q.color;c.fillRect(-q.w/2,-q.h/2,q.w,q.h);
    c.globalAlpha=fade*(.16+.52*Math.max(0,Math.cos(rot*1.3)));c.fillStyle='#fff';c.fillRect(-q.w/2,-q.h/2,q.w,q.h*.42);
    c.restore()
  }
  c.restore()
}
function tableFX(){
  const red=active&&left<=10,elapsed=sim-(awards.at(-1)?.at??-1),combo=streak>=2&&elapsed<.8;
  if(!red&&!combo)return;
  const near=Math.min(427,W/2-8),bottom=900+(H-900)/2;
  c.save();
  if(red){
    let intensity=.5+.5*Math.cos(2*PI*(10-left));
    c.save();poly('#af001638',-222,196,222,196,near,bottom,-near,bottom);c.clip();
    c.globalAlpha=.65+.3*intensity;
    for(let side of [-1,1]){
      c.save();c.scale(side,1);
      let g=grad(222,196,222-106,196+106*(near-222)/(bottom-196),'#ff1138ee','#f8002955','#ff182600');
      poly(g,222,196,near,bottom,near-158,bottom,64,196);c.restore()
    }
    rect(-near,196,2*near,100,grad(0,196,0,296,'#ff0031ac','#ff003100'));c.restore();
    c.shadowColor='#ff0927';c.shadowBlur=24+10*intensity;
    line('#fa002c',12,-near,bottom,-222,196,222,196,near,bottom);
    line('#ffc5b0',3,-near,bottom,-222,196,222,196,near,bottom)
  }
  if(combo){
    let col=comboColor(),a=.5+.5*Math.cos(elapsed*PI*4);
    c.globalAlpha=(.26+.74*a)*Math.min(1,(.8-elapsed)*5);
    c.shadowColor=col;c.shadowBlur=22;
    for(let side of [-1,1]){
      c.save();c.scale(side,1);
      let inset=red?18:6;
      line(col,7,222-inset,209,near-inset,bottom);
      line('#ffffff',2,222-inset,209,near-inset,bottom);
      c.restore()
    }
  }
  c.restore()
}
function beerFX(){
  c.save();c.beginPath();c.rect(-W/2,178,W,730);c.clip();
  splashes=splashes.filter(p=>sim-p.at<.34);
  for(let p of splashes){
    let t=(sim-p.at)/.34, [x,y,k]=project(p.x,Y,p.z);
    c.save();c.translate(x,y);c.scale(k,k);
    let r=27+54*t,high=70*Math.sin(PI*Math.pow(t,.65));
    c.globalAlpha=Math.min(1,t*12,(1-t)*2.4);
    for(let i=0;i<13;i++){
      let a=i*2*PI/13,dx=Math.cos(a),dy=Math.sin(a),h=high*(.45+.5*Math.sin(i*31.1+p.z)**2);
      let px=dx*r,py=dy*r*.38-h+54*t*t;
      let g=grad(0,15,0,py-8,'#ff970759','#ffaa0cdd','#fff5bd');
      c.beginPath();c.moveTo(dx*32-8,dy*13+12);
      c.quadraticCurveTo(dx*r*.75,py*.85,px,py);
      c.quadraticCurveTo(dx*r*.72+6,py*.77,dx*32+8,dy*13+12);fill(g);
      oval(px,py,2.5,3.8,'#fff8d6')
    }
    c.restore()
  }
  for(let d of drops){
    let [x,y,k]=project(d.x,d.y,d.z),r=d.r*k;
    c.save();c.translate(x,y);c.rotate(Math.atan2(d.vx,d.vy||1)*-1);
    oval(0,0,r,r*1.42,d.foam?'#fff9e4':'#ffab10');oval(-r*.22,-r*.5,r*.54,r*.68,'#fffad6');c.restore()
  }
  c.restore()
}
function scoreFX(){
    const last=clears.at(-1);
    if(last&&sim-last.at<1.35){
      c.save();c.globalAlpha=Math.min(1,(1.35-sim+last.at)*3);
      label('ALL CLEAR  +'+last.points,0,247,30,'#ffdf72',6,true);
      label('全消し +100   残り'+last.seconds+'秒 +'+last.seconds*timeRate,0,277,16,'white',4);
      c.restore()
    }
  awards=awards.filter(a=>sim-a.at<.8);
  for(let a of awards){
    let [x,y]=project(a.x,Y,a.z),t=(sim-a.at)/.8;
    let rise=1-(1-t)**3;
    let dy=Math.min(100,y-202)*rise;
    let size=.58+.42*Math.min(1,t*8)+.26*Math.sin(PI*Math.min(1,t*3));
    c.save();c.translate(x+(x<0?-1:1)*15*t,y+13-dy-14*Math.sin(PI*t));c.scale(size,size);
    c.globalAlpha=Math.min(1,(1-t)*3);c.shadowColor='#ff9900';c.shadowBlur=16;
    label('+'+a.pts,0,0,39,'#ffdf69',7,true);c.restore()
  }
}
function sink(b,p){
  splashes.push({x:p.x,z:p.z,at:sim});
  pulse(p.x,p.z,p.col,1);p.hit=sim;b.sunk=sim;settle(b,p);
  for(let i=0;i<36;i++){let a=i*2.4,v=105+Math.random()*310;drops.push({foam:i%4===0,x:p.x,y:water+15,z:p.z,vx:v*Math.cos(a),vz:v*Math.sin(a),vy:1260+Math.random()*668,r:1+Math.random()*2.7})}
  celebrate(p);if(cups.every(q=>q.hit)){clearRack();refill=sim+.28}
}

// カップの縁、内壁、液面、テーブルとの衝突判定
function physics(b,dt){
  b.age+=dt;b.spin+=(b.wz-.65*b.wx)*dt;
  if(b.sunk){
// Buoyancy from the submerged spherical cap, plus water resistance.
    let h=Math.max(0,Math.min(2*R,water+R-b.y)),volume=PI*h*h*(R-h/3);
    let ratio=volume/(4*PI*R**3/3);
    b.vy+=dt*G*(volume/2700-1);b.vy/=1+dt*ratio*(90+.11*Math.abs(b.vy));b.y+=dt*b.vy;
    b.wx*=.96;b.wz*=.96;return
  }
  const x0=b.x,y0=b.y,z0=b.z;
  flight(b,dt);
  if(b.inside&&(b.inside.hit||!cups.includes(b.inside)))b.inside=null;
  if(b.inside&&b.y>Y)b.inside=null;
  for(let p of cups){
    if(p.hit||b.inside&&b.inside!==p)continue;
    let dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz)||1e-8,nx=dx/d,nz=dz/d,dy=b.y-Y;
    if(d>A+R+3||dy>R+3||b.y<0)continue;
// Rolled rim is a torus, wall a truncated cone.
    let rim=Math.hypot(d-A,dy)||1e-8;
    if(rim<R+2){
      let k=(d-A)/rim;
      collide(b,nx*k,dy/rim,nz*k,R+2-rim,.49);
      dx=b.x-p.x;dz=b.z-p.z;d=Math.hypot(dx,dz)||1e-8;nx=dx/d;nz=dz/d
    }
    if(b.y>Y)continue;
// A valid entry requires the center to pass down through the opening.
// Interpolate between fixed substeps after the rim collision response.
    if(!b.inside&&y0>Y&&b.y<=Y&&b.vy<0){
      let t=(y0-Y)/(y0-b.y);
      let offset=Math.hypot(x0+t*(b.x-x0)-p.x,z0+t*(b.z-z0)-p.z);
      if(offset<=A-R-2+.005){b.inside=p;b.entry={x:b.x,z:b.z,t:sim}}
    }
    let slope=15/Y,unit=1/Math.hypot(1,slope),sd=(d-39-slope*b.y)*unit;
    let side=b.inside===p?-1:1;
    if(sd*side<R)collide(b,side*nx*unit,-side*slope*unit,side*nz*unit,R-sd*side,side<0?.35:.54);
    if(b.inside===p&&y0>water+R&&b.y<=water+R&&b.vy<0&&Math.hypot(b.x-p.x,b.z-p.z)<=39+15*b.y/Y-R+.01){sink(b,p);return}
  }

  if(!b.inside&&b.y<R&&b.y>0&&b.vy<0&&onTable(b.x,b.z)){
    if(b.vy< -300)b.bounced=true;
    if(b.vy< -300)pulse(b.x,b.z,'#57dfff',Math.min(.8,-b.vy/3500));
    collide(b,0,1,0,R-b.y,.83,.16)
  }

}

// 試合進行と描画
function advance(now){
  if(!active)return;
  let previous=Math.ceil(left);
  if(attempts<limit||balls.some(b=>!b.sunk))left=Math.max(0,(deadline-now)/1000);
  const seconds=Math.ceil(left);
  if(canThrow() && seconds<previous && seconds<=10){
    if(track)track.level.gain.setTargetAtTime(levelForRound(),ac.currentTime,.12);
    tone(seconds<=3 ? 1046.5 : 698.46, seconds<=3 ? .21 : .15);
  }
  if(!canThrow())drag=aim=null;
  let until=Math.min(now/1000,deadline/1000+3.5);
  while(sim<until){
    let dt=Math.min(step,until-sim);sim+=dt;
    for(let b of balls)physics(b,dt);
    balls=balls.filter(b=>{
      if(b.sunk)return sim-b.sunk<.38;
      if(b.y> -130&&b.z<2800&&b.age<2.2)return true;
      settle(b);return false
    });
    cups=cups.filter(p=>!p.hit||sim-p.hit<.38);
    if(refill&&sim>=refill){
// Retire shots that are already below the new rims inside a spawning cup.
      rack();refill=0;
      balls=balls.filter(b=>{
        if(b.sunk)return false;
        if(b.y<=Y&&cups.some(p=>Math.hypot(b.x-p.x,b.z-p.z)<A+R)){settle(b);return false}
        return true
      })
    }
    for(let d of drops){d.x+=d.vx*dt;d.z+=d.vz*dt;d.y+=d.vy*dt;d.vy-=G*dt}
    waves=waves.filter(w=>sim-w.at<.84);drops=drops.filter(d=>d.y>38);
    if(!balls.length&&!drops.length&&!refill){sim=until;break}
  }
  if(!canThrow()&&(!balls.length||sim>=deadline/1000+3.4)&&sim-(awards.at(-1)?.at??-1)>.72&&sim-(clears.at(-1)?.at??-1)>1.1)finish()
}
function draw(){
  c.save();c.resetTransform();c.drawImage(bg,0,0);c.restore();venueLights();tableFX();
  for(let p of cups){
    let [x,y,k]=project(p.x,0,p.z);
    c.save();c.translate(x,y);c.scale(1,.32);glow(0,0,A*k*1.34,'#000000dd');c.restore();glow(x,y-6,68*k,'#ffb12773');
    c.save();c.translate(x,y);c.scale(1,-.36);c.globalAlpha=.15;c.drawImage(glass,-57*k,-132*k,114*k,132*k);c.restore()
  }
  lights();
  hud();
  for(let b of balls)if(!b.inside&&onTable(b.x,b.z)){
    let [x,y,k]=project(b.x,0,b.z);c.save();c.translate(x,y);c.scale(1,.32);glow(0,0,R*k*1.55,"#000000aa");c.restore()
  }
  for(let b of balls)if(b.bounced&&!b.sunk&&onTable(b.x,b.z)){
    b.trail??=[];b.trail.push([...project(b.x,b.y,b.z),sim]);
    b.trail=b.trail.filter(v=>sim-v[3]<.095);
    for(let j=1;j<b.trail.length;j++){
      let [x,y,k,at]=b.trail[j-1],a=1-(sim-at)/.095;
      c.save();c.globalAlpha=.42*a;line('#c3f8ff',k*(2+5*a),x,y,b.trail[j][0],b.trail[j][1]);c.restore()
    }
  }
  let objects=[...cups,...balls.filter(b=>!b.inside)].sort((a,b)=>b.z-a.z);
  for(let p of objects){
    if(p.vy===undefined)drawCup(p);
    else{let [x,y,k]=project(p.x,p.y,p.z);sphere(x,y,R*k,p.spin)}
  }
  beerFX();shower();scoreFX();comboDisplay();
  if(aim){

    label('仰角 '+aim.deg.toFixed(1)+'°     '+(aim.speed/1000).toFixed(2)+' m/s',0,783,17,'#fbecdb',3)
  }
  if(canThrow()){
    let f=active?Math.min(1,Math.max(0,(sim-ready+.19)/.19)):1;
    oval(0,770,42,9,'#0009');glow(0,742,81,'#fff3ce24');
    let [ox,oy,ok]=project(0,92,0);if(f>.03)sphere(ox,oy+27*(1-f),R*ok*f*(1+.34*f),-.075);
    if(!aim&&streak<2)for(let j=0;j<2;j++){let y=667-j*16-5*Math.sin(clock*4);line(j?'#fff9ef':'#9bbaff',4,-13,y,0,y-9,13,y)}
  }

}

// マウスとタッチ入力
canvas.onpointerdown=e=>{
  closeSettings();
  if(drag||box.open||!canThrow()||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId};if(!muted){try{ac??=new AudioContext();ac.resume()}catch{}}
}
canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  let d=(drag.y-e.clientY)/S;
  aim=d<25?null:launch(Math.max(-300,Math.min(300,(e.clientX-drag.x)/S*1.23)),Math.max(250,Math.min(1740,(d-50)*3.6)))
}
canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  canvas.onpointermove(e);let now=performance.now();advance(now);
  if(aim&&canThrow()&&now/1000>=ready&&!box.open){
    if(!active){sim=now/1000;deadline=now+30000;active=true;$('#rank').hidden=true;syncMusic()}
    aim.order=attempts;balls.push(aim);ready=sim+.19;attempts++;tap(100,.064,.065,true)
  }
  drag=aim=null
}
canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=aim=null};
function loop(now){if(!box.open){clock=now/1000;advance(performance.now());draw()}requestAnimationFrame(loop)}
brand.src='assets/HamaClubLogo.png';bar.src='assets/hama.png';glass.src='assets/cup.png';
Promise.all([bar.decode(),glass.decode(),brand.decode()]).then(()=>{createBallPrint();const sprite=document.createElement('canvas');sprite.width=348;sprite.height=407;let ctx=sprite.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(glass,0,0,348,407);glass=sprite;window.onresize=resize;resize();reset();loop(0);})



