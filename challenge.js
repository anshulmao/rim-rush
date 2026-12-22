'use strict'

const rushWaves=10
const rushBestKey='rimrush.dribbleRush.best.v1'
let rushBest=0
try{rushBest=Math.max(0,Number(localStorage.getItem(rushBestKey))||0)}catch{}

function openChallenge(){
  let selected=lineup[0]
  dialog('Dribble Rush','<div class="rushIntro"><div><h3>Ten waves. One defender at a time.</h3>'+
    '<p>Beat 2 defenders in wave 1, then face one extra defender each wave. Earn a point for each clear and bonuses for chained moves. Make a bucket at the finish to score and recover one life (max 3).</p>'+
    '<p>'+keyText('Double-tap D to sprint, D D A to cross, W + D to spin, Shift + S to hesitate. Hold Shift to protect the ball. Three turnovers end the run.')+'</p></div>'+
    '<div class="rushRecord"><small>Personal best</small><strong>'+rushBest+'</strong></div></div>'+
    '<h3>Choose your ball handler</h3><div id="rushRoster"></div><button id="rushStart" class="gold">Start run ▶</button>')
  for(const p of roster){
    const button=document.createElement('button')
    button.append(portrait(p,false),document.createTextNode(p.name))
    button.setAttribute('aria-pressed',p.frame===selected)
    button.onclick=()=>{
      selected=p.frame
      for(const other of $('#rushRoster').children)other.setAttribute('aria-pressed',other===button)
    }
    $('#rushRoster').append(button)
  }
  $('#rushStart').onclick=()=>{
    info.close()
    startChallenge(selected)
  }
}
function startChallenge(frame=lineup[0]){
  enableAudio()
  if(!courtReady())return waitForCourt(()=>startChallenge(frame))
  const previous=challenge?.previous??{doubles,lineup:[...lineup]}
  cup=null;practice=false;doubles=false
  lineup=[frame,roster.find(p=>p.frame!==frame).frame]
  challenge=null
  init()
  challenge={previous,frame,wave:1,cleared:0,waveCleared:0,wavesDone:0,score:0,buckets:0,
    lives:3,bestChain:0,scroll:0,phase:'run',time:0,chain:new Set(),lastMove:-Infinity,
    template:{...cpu},active:true,shot:false}
  roundLevel=3
  beginRushWave()
  updateModes()
  show('play');draw()
}
function exitChallenge(){
  if(!challenge)return
  const {previous}=challenge
  challenge=null;lineup=previous.lineup;doubles=previous.doubles
  updateModes()
}
function rushCount(){return challenge.wave+1}
function rushDefender(){
  const available=roster.filter(p=>p.frame!==human.frame)
    .sort((a,b)=>(b.steal+b.block)-(a.steal+a.block))
  const size=challenge.wave>=7?4:challenge.wave>=4?6:available.length
  return available[(challenge.wave+challenge.waveCleared*5)%Math.min(size,available.length)]
}
function spawnRushDefender(){
  const r=challenge
  Object.assign(cpu,r.template,rushDefender(),{x:Math.min(width-160,human.x+520),y:floor,
    v:0,vx:0,run:0,dir:-1,stance:false,hands:false,reach:0,lock:0,evaded:0,stunned:0})
  r.phase='run';r.active=true;r.chain.clear();r.lastMove=-Infinity
  r.nextSwipe=elapsed+.4
  r.pressureSince=null
}
function beginRushWave(){
  const r=challenge
  setup(0)
  human.x=220;human.y=floor;human.v=human.vx=0
  particles=[]
  r.waveCleared=0;r.shot=false;r.scroll=0;r.time=0
  roundLevel=Math.min(6,2+Math.floor(r.wave/2))
  spawnRushDefender()
  announce('WAVE '+r.wave+'  ·  '+rushCount()+' DEFENDERS',colors[0],1.15)
}
function noteChallengeMove(p,name){
  const r=challenge
  if(p!==human||owner!==human||r.phase!=='run'||gap(p,cpu)>350)return
  if(elapsed-r.lastMove>1.9)r.chain.clear()
  r.chain.add(name);r.lastMove=elapsed
}
function challengeControl(action){
  const r=challenge
  if(['transition','turnover','complete'].includes(r.phase))return
  if(['KeyZ','KeyK','KeyE'].includes(action))return
  if(action==='KeyL'&&r.phase!=='finish')return
  control(action)
  if(r.phase!=='finish')human.mustShoot=false
}
function clearedDefender(){
  const r=challenge
  const chain=elapsed-r.lastMove<=1.9?r.chain.size:0
  const bonus=Math.max(0,chain-1)
  r.bestChain=Math.max(r.bestChain,chain)
  r.score+=1+bonus;r.cleared++;r.waveCleared++
  r.phase='chase'
  const elite=r.wave>=4&&cpu.steal>=85
  r.time=elite?Math.min(1.15,.45+r.wave*.075):.18
  r.pursuit=elite
  r.backtapUsed=false
  r.pressureSince=null
  r.nextSwipe=Math.max(r.nextSwipe,elapsed+.45)
  cpu.stance=false;cpu.hands=false
  announce(bonus?'COMBO ×'+chain+'  +'+(1+bonus):'DEFENDER BEATEN  +1','#a3ffad',.7)
  beep(460,.13,830,.05)
}
function retireDefender(){
  const r=challenge
  if(r.waveCleared<rushCount())spawnRushDefender()
  else{
    r.phase='finish';r.active=false
    cpu.x=edge;cpu.reach=cpu.guard=0;cpu.stance=false
    human.mustShoot=false
    r.scoreBefore=human.score
    announce('OPEN RIM  ·  TAKE THE SHOT','#ffde72',1.4)
  }
}
function rushTurnover(){
  const r=challenge
  r.lives--;r.phase='turnover';r.time=.8
  r.chain.clear()
  announce(r.lives?'STRIPPED  ·  '+r.lives+' LIVES LEFT':'RUN OVER','#ff8074',.8)
  beep(155,.27,80)
}
function finishRushWave(made){
  const r=challenge
  r.wavesDone++
  if(made){
    r.score+=made;r.buckets++
    const recovered=r.lives<3
    r.lives=Math.min(3,r.lives+1)
    announce('BUCKET BONUS  +'+made+(recovered?'  ·  LIFE +1':''),'#ffda58',1)
  }
  else announce('WAVE '+r.wave+' CLEARED','#a3ffad',.85)
  r.phase='transition';r.time=.95
}
function endChallenge(){
  const r=challenge
  r.phase='complete'
  r.newBest=r.score>rushBest
  if(r.newBest){
    rushBest=r.score
    try{localStorage.setItem(rushBestKey,String(rushBest))}catch{}
  }
  show('end')
}
function tickChallenge(dt){
  const r=challenge
  elapsed+=dt
  if(banner)banner.age+=dt
  clock=60
  if(r.phase==='transition'||r.phase==='turnover'){
    r.time-=dt
    if(r.phase==='transition'&&ball?.swish)flight(dt)
    if(r.time>0)return
    if(r.phase==='transition'){
      if(r.wave===rushWaves){endChallenge();return}
      r.wave++;beginRushWave()
    }else{
      if(!r.lives){endChallenge();return}
      setup(0);human.x=220
      if(r.waveCleared===rushCount())retireDefender()
      else spawnRushDefender()
    }
    return
  }
  if(r.phase==='complete')return
  const dir=userIntent(human)
  if(r.phase!=='finish')human.mustShoot=false
  let guardDir=0
  if(r.active){
    const dx=cpu.x-human.x,d=Math.abs(dx)
    if(r.phase==='run'){
      cpu.stance=dx>0&&d<180&&!cpu.evaded&&grounded(cpu)
      cpu.hands=false
      if(d<390&&dx>0)guardDir=d>135?-1:d<106?1:0
    }else{
      cpu.stance=false;cpu.hands=false
      if(r.pursuit&&dx<0&&d<260)guardDir=1
    }
    if(d<160)r.pressureSince??=elapsed
    else r.pressureSince=null
    const windup=Math.max(.12,.42-r.wave*.027)
    if((r.phase==='run'||r.pursuit&&!r.backtapUsed)&&d<135&&r.pressureSince!==null&&
       elapsed-r.pressureSince>=windup&&elapsed>=r.nextSwipe&&!cpu.evaded&&grounded(cpu)){
      r.nextSwipe=elapsed+Math.max(.43,.83-r.wave*.038)
      steal(cpu)
      if(r.phase==='chase')r.backtapUsed=true
    }
  }
  animatePlayer(human,dir,dt)
  if(r.active){
    animatePlayer(cpu,guardDir,dt)
    if(cpu.reach)resolveSwipe(cpu)
  }
  if(owner===cpu){rushTurnover();return}
  if(r.phase==='run'&&human.x>cpu.x+74&&owner===human)clearedDefender()
  if(r.phase==='chase'){
    r.time-=dt
    if(r.time<=0||human.x-cpu.x>295)retireDefender()
  }
  if(r.phase==='run'||r.phase==='chase'){
    const travel=Math.max(0,human.x-620)
    human.x-=travel;cpu.x=Math.max(edge,cpu.x-travel);r.scroll+=travel
  }
  if(r.phase==='finish'){
    if(human.slam||ball?.live)r.shot=true
    if(ball?.live)flight(dt)
    if(r.shot&&!human.slam&&!ball?.live){
      finishRushWave(human.score-r.scoreBefore);return
    }
    if(!r.shot&&owner===human&&human.x>=human.target-25&&grounded(human)){
      finishRushWave(0)
    }
  }
}

// The camera follows the handler along a repeating court, stopping at each hoop.
function drawRushCourt(){
  const r=challenge,theme=venues[venue]
  const offset=r.scroll*.17%width
  if(hasArt(backgrounds[venue])){
    c.drawImage(backgrounds[venue],-offset,0,width,550)
    c.save();c.translate(2*width-offset,0);c.scale(-1,1)
    c.drawImage(backgrounds[venue],0,0,width,550);c.restore()
  }else rect(0,0,width,550,'#29213c')
  rect(0,362,width,184,gradient(362,546,'#15082700','#15082938','#100e2460'))
  rect(0,528,width,22,'#12102a')
  rect(0,550,width,190,gradient(550,740,...theme.floor))
  for(let j=0;j<13;j++){
    const y=550+j*9+j*j*.55
    for(let i=-1;i<10;i++){
      const x=i*175+(j*73-r.scroll%175+175)%175
      rect(x,y,174,9+j*1.1,['#fff1bd33','#8a133116','#ffeeae19','#76193924'][(i+5+j*j)%4])
      rect(x,y,175,1,'#57233540')
    }
  }
  path(white,4,0,564,width,564)
  path('#fff2b875',4,0,710,width,710)
  for(let i=-1;i<8;i++){
    const x=i*230-r.scroll%230
    path('#ffeab54a',4,x,580,x+16,588,x,596)
  }
  if(r.phase==='finish'||r.phase==='transition'){
    c.save();c.translate(width,0);c.scale(-1,1)
    oval(hoop,floor,arc,110,null,white,4)
    path(ink,28,24,floor-22,24,rim+19,78,rim-70)
    path('#525073',13,24,floor-22,24,rim+19,78,rim-70)
    hoopArt();net(-1,false);c.restore()
  }
}
function drawChallenge(){
  const r=challenge
  c.lineJoin=c.lineCap='round'
  drawRushCourt()
  const active=r.active?[cpu,human]:[human]
  let holder
  for(const p of active){
    oval(p.x,floor,57,11,'#44153377')
    const a=pose(p)
    if(owner===p)holder=a
    player(p,a)
  }
  if(!owner||holder)basketball(holder)
  if(r.phase==='finish'||r.phase==='transition')rimFront(-1)
  rect(0,0,width,138,'#101024e9')
  word('DRIBBLE RUSH',42,35,32,'#ffcf60',0,'left',true)
  word('WAVE '+r.wave+' / '+rushWaves,42,79,35,white,0,'left')
  word(r.waveCleared+' / '+rushCount()+' DEFENDERS',42,112,20,colors[0],0,'left')
  word(r.score,mid,47,58,'#ffde72')
  word('POINTS',mid,95,21,white)
  for(let i=0;i<3;i++)oval(width-205+i*55,45,17,17,i<r.lives?'#ff746c':'#493044')
  word('LIVES',width-151,85,22,white)
  word('CLEARED '+r.cleared+'  ·  BEST CHAIN '+r.bestChain,width-38,115,19,colors[0],0,'right')
  for(let i=0;i<rushWaves;i++)rect(32+i*142,130,133,5,i<r.wavesDone?'#71fcae':i===r.wave-1?'#ffcf60':'#474159')
  if(r.active){
    word(cpu.name.toUpperCase()+'  ·  STL '+cpu.steal,cpu.x,cpu.y-(gap(cpu,human)<220?267:220),20,colors[1],4)
    if(r.phase==='chase'&&r.pursuit)word('WATCH THE BACKTAP!',mid,184,29,'#ffb05a',5)
  }
  word('YOU',human.x,human.y-228,22,colors[0],4)
  if(banner&&banner.age<banner.time)word(banner.label,mid,218,40,banner.color,7,'center',true)
  const hint=r.phase==='finish'?'SPACE + L  ·  SHOOT FOR BONUS OR RUN TO THE RIM':
    r.phase==='chase'&&r.pursuit?'SHIFT  ·  PROTECT THE BALL':
    r.phase==='run'&&gap(human,cpu)<190?'GUARD SET  ·  D D TO BURST PAST   /   SHIFT TO PROTECT':
    'D D  SPRINT   /   D D A  CROSS   /   W + D  SPIN   /   SHIFT + S  HESI'
  word(keyText(hint),mid,720,20,white,4,'center',true)
  if(r.phase==='run'&&r.chain.size&&elapsed-r.lastMove<=1.9)word('CHAIN ×'+r.chain.size,mid,160,24,'#a3ffad',5)
}
function renderChallengeBreak(end){
  const r=challenge
  for(const selector of ['#ceremony','#honors','#roundBadges','#matchBox','#matchMvp','#cupLeaderboard','#editTeams'])$(selector).hidden=true
  $('#break').classList.remove('victory','champion')
  $('#break').classList.toggle('finished',end)
  $('#break').classList.add('rushResult')
  $('#matchType').textContent='Dribble Rush · Wave '+r.wave+' / '+rushWaves
  $('#break h2').textContent=end?(r.wavesDone===rushWaves?'Run complete!':'Run over'):'Paused'
  $('#result').textContent=r.score+' points'
  $('#outcome').hidden=true
  $('#challengeSummary').hidden=!end
  $('#challengeSummary').innerHTML='<div class="rushStats">'+[
    ['Waves',r.wavesDone+'/'+rushWaves],['Defenders beaten',r.cleared],['Buckets',r.buckets],
    ['Best chain','×'+r.bestChain],['Personal best',rushBest]
  ].map(([name,value])=>'<div><small>'+name+'</small><strong>'+value+'</strong></div>').join('')+'</div>'+
    (r.newBest?'<p>NEW PERSONAL BEST!</p>':'')
  $('#resume').textContent=end?'Play again':'Resume'
}
