'use strict'

// Each set has its own life pool. Threes travel exactly one set forward.
const rushSets=[
  {first:1,last:10,name:'First light',accent:'#72ffd0',shade:'#102954',lives:3,active:1,course:'Single coverage'},
  {first:11,last:20,name:'High tide',accent:'#56eaff',shade:'#143b86',lives:3,active:2,course:'Double teams',court:1},
  {first:21,last:24,name:'After hours',accent:'#e49aff',shade:'#391471',lives:3,active:3,course:'Triple pressure',court:2},
  {first:25,last:25,name:'Inferno',accent:'#ffd05e',shade:'#871330',lives:5,active:3,course:'Three 99-rated elites',court:2}
]
const rushWaves=rushSets.at(-1).last
const rushCounts=[2,3,3,3,4,4,4,4,5,5, 4,4,4,5,5,5,6,6,6,6, 6,6,7,8, 3]
const rushCount=()=>rushCounts[challenge.wave-1]
const rushBestKey='rimrush.dribbleRush.best.v1'
let rushBest=0
try{rushBest=Math.max(0,Number(localStorage.getItem(rushBestKey))||0)}catch{}

function openChallenge(){
  let selected=lineup[0]
  dialog('Dribble Rush','<div class="rushIntro"><div><h3>25 waves. One last bucket.</h3>'+
    '<p>Beat the defenders, then score to clear each wave. A steal, block or miss costs a life. Each three gives you <strong>+1 life next set</strong>. No supers.</p></div>'+
    '<div class="rushRecord"><small>Personal best</small><strong>'+rushBest+'</strong></div></div>'+
    '<div class="rushRoute">'+rushSets.map(s=>'<div style="--accent:'+s.accent+'"><b>Wave'+(s.first===s.last?' '+s.first:'s '+s.first+'–'+s.last)+'</b><span>'+s.course+'</span><small>♥ '+s.lives+' lives</small></div>').join('')+'</div>'+
    '<h3>Choose your ball handler</h3><div id="rushRoster"></div><div class="row"><p>'+
    keyText('Double-tap D to sprint. Chain different moves for bonus points. Hold Shift to protect the ball.')+
    '</p><button id="rushStart" class="gold">Start run ▶</button></div>')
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
  human.uses=0
  challenge={previous,frame,wave:1,cleared:0,wavesDone:0,score:0,buckets:0,bank:0,bestChain:0,
    chain:new Set(),template:{...cpu,uses:0},pool:roster.filter(p=>p.frame!==frame)
      .sort((a,b)=>a.steal+a.block-b.steal-b.block)}
  beginRushWave()
  updateModes()
  show('play');draw()
}
function exitChallenge(){
  if(!challenge)return
  const {previous}=challenge
  challenge=null;lineup=previous.lineup;doubles=previous.doubles
  setCourt(venue)
  updateModes()
}
function beginRushWave(){
  const r=challenge
  r.set=rushSets.find(s=>r.wave<=s.last)
  r.final=r.wave===rushWaves
  if(r.set.first===r.wave){
    r.lives=r.set.lives+r.bank
    r.bank=0
    setCourt(r.set.court??venue)
  }
  roundLevel=Math.min(6,1+Math.floor(r.wave/4))
  r.waveCleared=0;r.scroll=0;r.waveStart=elapsed;r.nextBeat=elapsed+.5
  resetRushPossession()
  banner=null
  const note=[330,390,440,554][rushSets.indexOf(r.set)]
  beep(note,.22,note*1.5,.045)
  if(r.wave===r.set.first)beep(note*.5,.47,note,.052)
}

function resetRushPossession(){
  const r=challenge
  // Only live defenders belong to the match physics, including shot contests.
  players=[human];cpu=r.template;r.defenders=[]
  setup(0)
  r.rim=r.final||r.waveCleared===rushCount()
  r.phase=r.rim?'finish':'run'
  r.time=0;r.shot=false;r.scoreBefore=human.score
  r.chain.clear();r.lastMove=-Infinity
  human.x=r.rim&&!r.final?700:220
  particles=[]
  fillRushDefense()
  if(r.rim&&!r.final)announce('TRY AGAIN  ·  MAKE THE BUCKET',r.set.accent,1.1)
}

function fillRushDefense(){
  const r=challenge
  // A pursuing defender still occupies a spot but has already been counted.
  let index=r.waveCleared+r.defenders.filter(p=>!p.chasing).length
  while(r.defenders.length<r.set.active&&index<rushCount()){
    const pool=r.pool.slice(Math.min(r.pool.length-4,Math.floor((r.wave-1)/4)))
    const profile=r.final?pool.at(-1-index):pool[(r.wave+index-1)%pool.length]
    const slot=[1,2,3].find(i=>!r.defenders.some(q=>q.slot===i))
    const last=r.defenders.at(-1)
    const space=380-Math.min(80,r.wave*3)
    const x=r.final?[680,960,1235][index]:Math.min(width-edge,
      Math.max(human.x+(last?400:500),(last?.x??0)+space))
    const style=(r.wave+index)%3
    const p={...r.template,...profile,slot,x,aim:x,stride:index*.74,
      wall:r.wave>=3&&(r.wave<5||style!==1||r.final),
      high:r.wave>=5&&(style!==0||r.final),nextSwipe:elapsed+.38,pressureSince:null}
    if(r.final){
      // Match the speed and jump scales used by the roster cards.
      Object.assign(p,{elite:true,steal:99,block:99,speed:99*4.5,jump:99*9.4,
        color:['#ff7551','#c087ff','#ffdb58'][index],kit:['#98203e','#4b278d','#97531a'][index]})
    }
    p.stance=r.wave>=5&&p.wall;p.hands=p.high
    r.defenders.push(p)
    index++
  }
  players=[human,...r.defenders]
  cpu=r.defenders[0]??r.template
}

function noteChallengeMove(p,name){
  const r=challenge
  if(p!==human||owner!==human||!r.defenders.some(q=>!q.chasing&&gap(p,q)<350))return
  if(elapsed-r.lastMove>1.9)r.chain.clear()
  r.chain.add(name);r.lastMove=elapsed
}
function challengeControl(action){
  const r=challenge
  if(!['run','finish'].includes(r.phase)||owner!==human)return
  if(['KeyZ','KeyK','KeyJ','KeyE'].includes(action))return
  if((action==='KeyL'||action==='KeyX')&&!r.rim)return
  control(action)
  if(!r.rim)human.mustShoot=false
}
function clearedDefender(p){
  const r=challenge
  const chain=elapsed-r.lastMove<=1.9?r.chain.size:0
  const points=Math.max(1,chain)
  r.bestChain=Math.max(r.bestChain,chain)
  r.score+=points;r.cleared++;r.waveCleared++
  r.chain.clear();r.lastMove=-Infinity
  p.chasing=true
  p.pursuit=r.wave>=6&&(p.steal>=83||r.wave>=18)
  p.retireAt=elapsed+(p.pursuit?.55+r.wave*.027:.22)
  // A missed front swipe can't take the ball from behind. That needs a
  // separate, visible backtap from a guard who is allowed to chase.
  p.swipeTarget=null
  p.pressureSince=null;p.nextSwipe=Math.max(p.nextSwipe,elapsed+.4)
  p.stance=p.hands=false
  announce(chain>1?'COMBO ×'+chain+'  +'+points:'DEFENDER BEATEN  +1','#a3ffad',.65)
  beep(460,.13,830,.05)
}
function updateRushLine(){
  const r=challenge
  for(const p of r.defenders){
    if(!p.chasing&&human.x>p.x+74)clearedDefender(p)
  }
  const travel=Math.max(0,human.x-620)
  human.x-=travel;r.scroll+=travel
  for(const p of r.defenders)p.x=Math.max(edge,p.x-travel)
  const keep=p=>!p.chasing||(elapsed<p.retireAt&&human.x-p.x<295)
  if(r.defenders.every(keep))return
  r.defenders=r.defenders.filter(keep)
  fillRushDefense()
  if(!r.defenders.length){
    r.rim=true;r.phase='finish'
    human.mustShoot=false
    announce('OPEN RIM  ·  MAKE THE BUCKET','#ffde72',1.35)
  }
}

function rushDefense(p,ahead){
  const r=challenge,dx=p.x-human.x,d=Math.abs(dx)
  const free=!p.evaded&&grounded(p)
  const pursuing=p.chasing||r.final&&dx<0
  const closeOut=r.final&&p.slot===1&&d>238
  p.stance=free&&!pursuing&&p.wall&&!closeOut&&(r.wave>=5||d<180)
  p.hands=!!p.contestTime||free&&!pursuing&&p.high&&!p.reach
  if(p.evaded)return 0
  if(r.final&&!p.lock&&free&&d<185&&(human.slam||human.y<floor-42||ball?.live&&ball.age<.12)&&jump(p)){
    p.lock=.8;p.hands=true;p.contestTime=.66
    if(human.slam||d<126)p.guard=.46
  }
  if(d<160&&owner===human&&!human.move)p.pressureSince??=elapsed
  else p.pressureSince=null
  const windup=r.wave<3?.75:r.wave<5?.55:Math.max(.1,.49-r.wave*.017)
  const canReach=!p.chasing||p.pursuit&&!p.backtapUsed
  if(canReach&&p.pressureSince!==null&&d<136&&grounded(p)&&!p.lock&&
    !human.slam&&elapsed-p.pressureSince>=windup&&elapsed>=p.nextSwipe){
    p.hands=false
    steal(p)
    p.nextSwipe=elapsed+Math.max(.46,.95-r.wave*.02)
    if(p.chasing)p.backtapUsed=true
  }
  if(p.chasing)return p.pursuit&&dx<0&&d<265?clamp((d-80)/42,0,.97):0
  if(r.final){
    // One defender picks up the ball, one shades the arc and one protects
    // the rim. When two get beaten, only the closer one reaches from behind.
    const home=p.slot===3?human.target-64:p.slot===2?865:edge
    const nextGuard=r.defenders[p.slot]
    const trail=nextGuard?.x<human.x?nextGuard.x-154:human.x-95
    const help=ahead?.x>human.x?ahead.x+156:human.x+104
    const target=dx<0?trail:Math.max(home,help)
    return clamp((target-p.x)/55,-1,1)
  }
  if(ahead){
    // The next guard shades toward the drive without piling onto the first.
    const target=Math.max(ahead.x+330-(r.wave-11)*3,human.x+335)
    return clamp((target-p.x)/90,-.65,.45)
  }
  if(dx<0||d>400)return 0
  return r.wave<3?0:d>148?-.7:d<106?.32:0
}
function loseRushLife(reason){
  const r=challenge
  r.lives--;r.phase='turnover';r.time=1
  r.chain.clear()
  resetTime=r.time
  announce(reason+'  ·  −1 LIFE','#ff8e82',1)
  beep(155,.27,80)
}
function finishRushWave(made){
  const r=challenge
  if(!made){loseRushLife(ball?.blocked?'BLOCKED':'MISS');return}
  r.wavesDone++;r.score+=made;r.buckets++
  const bonus=made===3&&!r.final
  if(bonus)r.bank++
  announce(r.final?'INFERNO CLEARED!':bonus?'THREE!  +1 LIFE NEXT SET':'BUCKET  +2',bonus?'#9fffb2':'#ffda58',1.25)
  r.phase='transition';r.time=r.final?1.7:1.23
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
  if(r.phase==='complete')return
  elapsed+=dt
  if(banner)banner.age+=dt
  clock=60
  if(r.phase==='transition'||r.phase==='turnover'){
    r.time-=dt
    // Play out the strip, recoil, landing or rim bounce before resetting.
    for(const p of players)animatePlayer(p,0,dt)
    for(const a of particles){a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=920*dt}
    if(ball)flight(dt)
    if(r.time>0)return
    if(!r.lives||r.wavesDone===rushWaves){endChallenge();return}
    if(r.phase==='transition'){r.wave++;beginRushWave()}
    else resetRushPossession()
    return
  }
  if(elapsed>=r.nextBeat){
    const tier=rushSets.indexOf(r.set)
    r.nextBeat=elapsed+1.6-tier*.3
    if(tier)beep(86+9*tier,.21,50,.012+tier*.004)
  }
  const dir=userIntent(human)
  if(!r.rim)human.mustShoot=false
  let ahead=null
  for(const p of r.defenders){
    p.intent=rushDefense(p,ahead)
    if(!p.chasing)ahead=p
  }
  animatePlayer(human,dir,dt)
  for(const p of r.defenders){
    animatePlayer(p,p.intent,dt)
    if(p.reach)resolveSwipe(p)
    if(owner?.team===1){loseRushLife(p.chasing?'BACKTAP':'STRIPPED');return}
  }
  if(!r.rim){updateRushLine();return}
  if(human.slam||ball?.live)r.shot=true
  if(ball?.live)flight(dt)
  if(r.shot&&!human.slam&&!ball?.live)finishRushWave(human.score-r.scoreBefore)
}

// The camera follows the handler along a repeating court, stopping at each hoop.
function drawRushCourt(){
  const r=challenge,set=r.set,tier=rushSets.indexOf(set)
  const index=hasArt(backgrounds[r.court])?r.court:venue
  const offset=reduceMotion?0:r.scroll*.17%width
  if(hasArt(backgrounds[index])){
    c.drawImage(backgrounds[index],-offset,0,width,550)
    c.save();c.translate(2*width-offset,0);c.scale(-1,1)
    c.drawImage(backgrounds[index],0,0,width,550);c.restore()
  }else rect(0,0,width,550,'#29213c')
  const time=reduceMotion?0:elapsed
  rect(0,112,width,418,gradient(112,530,set.shade+(r.final?'ef':'62'),set.shade+(r.final?'92':'19'),'#0d0c2888'))
  if(tier>0){
    for(let j=0;j<tier*2;j++){
      const x=(j+.5)*width/(tier*2)
      const end=x+150*Math.sin(time*.62+j*2)
      path(set.accent+'14',0,x,110,end-96,530,end+96,530)
    }
  }
  for(let j=0;j<24+tier*10;j++){
    const t=(time*(.16+.022*(j%5))+j*.29)%1
    const x=(j*337+Math.sin(j+time)*28+36)%width,y=520-t*(96+tier*66)
    c.globalAlpha=pulse(t)*(.48+tier*.105)
    if(r.final)path(j%3?set.accent:'#ff6728',3,x,y,x+4,y-9)
    else oval(x,y,j%3+1.5,j%3+1.5,j%2?set.accent:white)
  }
  c.globalAlpha=1
  rect(0,528,width,22,'#12102a')
  rect(0,528,width,3,set.accent)
  for(let i=-1;i<19;i++){
    const x=i*86-r.scroll%86
    path(set.accent+'af',3,x,535,x+6,540,x,545)
  }
  rect(0,550,width,190,gradient(550,740,...(r.final?['#e76c41','#ad3642','#72203c','#26172f']:venues[index].floor)))
  for(let j=0;j<13;j++){
    const y=550+j*9+j*j*.55
    for(let i=-1;i<10;i++){
      const x=i*175+(j*73-r.scroll%175+175)%175
      rect(x,y,174,9+j*1.1,['#fff1bd33','#8a133116','#ffeeae19','#76193924'][(i+5+j*j)%4])
      rect(x,y,175,1,'#57233540')
    }
  }
  path(white,4,0,564,width,564)
  for(let i=-1;i<8;i++){
    const x=i*230-r.scroll%230
    path('#ffeab54a',4,x,580,x+16,588,x,596)
  }
  if(r.rim){
    c.save();c.translate(width,0);c.scale(-1,1)
    oval(hoop,floor,arc,110,set.shade+'2b',white,4)
    path(ink,28,24,floor-22,24,rim+19,78,rim-70)
    path('#525073',13,24,floor-22,24,rim+19,78,rim-70)
    hoopArt();net(-1,false);c.restore()
    word('3 PT',human.target-arc-38,680,22,white,3,'right',true)
  }
}

function rushAura(p){
  const t=reduceMotion?0:elapsed
  c.save()
  c.translate(p.x,p.y+laneY(p))
  const w=82+5*Math.sin(t*5+p.slot)
  const glow=c.createRadialGradient(0,-99,21,0,-99,157)
  glow.addColorStop(0,p.color+'df');glow.addColorStop(.58,p.color+'69');glow.addColorStop(1,p.color+'00')
  rect(-157,-256,314,314,glow)
  oval(0,-4,w,16,p.color+'4d',p.color,4)
  for(let j=0;j<14;j++){
    const v=(t*.82+j*.23)%1,side=j%2?1:-1
    const x=(w-12+Math.cos(t*5+j)*13)*side,y=-24-188*v
    c.globalAlpha=pulse(v)
    path(p.color,5,x-side*13,y+14,x,y,x-7*side,y-8,x+side*4,y-23)
    path(white,1.8,x-side*13,y+14,x,y,x-7*side,y-8)
  }
  c.restore()
}

function rushHeart(x,y,color){
  c.save();c.translate(x,y)
  c.beginPath();c.moveTo(0,14)
  c.bezierCurveTo(-31,-5,-11,-24,0,-9)
  c.bezierCurveTo(11,-24,31,-5,0,14)
  c.fillStyle=color;c.fill();c.restore()
}
function drawRushHud(){
  const r=challenge,{accent,name}=r.set
  rect(0,0,width,124,'#101024f5')
  path('#211e3c',0,0,0,440,0,391,115,0,115)
  path(accent,0,425,0,437,0,388,115,376,115)
  word('DRIBBLE RUSH',36,29,26,accent,0,'left',true)
  word('WAVE '+String(r.wave).padStart(2,'0')+' / '+rushWaves,34,72,47,white,0,'left',true)
  word(name.toUpperCase(),456,34,25,accent,0,'left',true)
  const goal=r.final?'SCORE TO WIN':r.rim?'MAKE A BUCKET':r.waveCleared+' / '+rushCount()+' BEATEN'
  word(goal,455,73,30,white,0,'left')
  word(r.score,812,48,57,'#ffde72')
  word('POINTS',812,89,18,white)
  word('BEST CHAIN',987,34,19,'#c3bfe1')
  word('×'+r.bestChain,987,74,35,white)
  path('#484566',2,1095,24,1095,91)
  const hearts=r.set.lives
  for(let j=0;j<hearts;j++)rushHeart(1135+j*33,42,j<r.lives?'#ff716e':'#523248')
  if(r.lives>hearts)word('+'+(r.lives-hearts),1131+hearts*33,45,28,accent,0,'left')
  word(r.lives===1?'1 LIFE':r.lives+' LIVES',1442,45,28,white,0,'right')
  word(r.final?'99 DEFENSE  ·  NO SUPERS':'+ '+r.bank+'  '+(r.bank===1?'LIFE':'LIVES')+' NEXT SET',1285,85,20,accent)
  const bar=(width-60-3*12)/rushWaves
  for(let i=0;i<rushWaves;i++){
    const tier=rushSets.findIndex(s=>s.last>i)
    const color=i<r.wavesDone?rushSets[tier].accent:i===r.wave-1?white:'#464660'
    rect(32+i*bar+tier*12,111,bar-5,7,color)
  }
}
function drawRushCalls(){
  const r=challenge,age=elapsed-r.waveStart
  const active=banner&&banner.age<banner.time
  if(age<1.65&&!active){
    const k=age/1.65
    c.save()
    c.globalAlpha=clamp((1-k)*3,0,1)
    c.translate(mid,reduceMotion?230:269-k*78)
    if(!reduceMotion){
      const punch=1+.09*pulse(age*3.6)
      c.scale(punch,punch)
    }
    const accent=r.set.accent
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      for(let i=0;i<3;i++)path(accent,0,171+i*19,-17,183+i*19,-17,168+i*19,15,156+i*19,15)
      c.restore()
    }
    word('WAVE '+String(r.wave).padStart(2,'0'),0,0,68,white,10,'center',true)
    const detail=r.final?'THREE ELITES  ·  ONE BUCKET':r.set.name.toUpperCase()+'  ·  '+rushCount()+' DEFENDERS'
    word(detail,0,52,26,accent,6,'center',true)
    c.restore()
  }
  if(active){
    const t=banner.age/banner.time
    c.save()
    c.globalAlpha=clamp((1-t)*3.4,0,1)
    word(banner.label,mid,reduceMotion?210:231-t*53,39,banner.color,8,'center',true)
    c.restore()
  }
  if(r.chain.size&&elapsed-r.lastMove<=1.9)word('CHAIN ×'+r.chain.size,mid,148,22,'#a3ffad',5)
}
function drawChallenge(){
  const r=challenge
  c.lineJoin=c.lineCap='round'
  drawRushCourt()
  const order=[...r.defenders].sort((a,b)=>b.slot-a.slot)
  order.push(human)
  let holder
  for(const p of order){
    oval(p.x,floor+(p.slot>1?-32:0),57,11,'#3017326a')
    if(p.elite)rushAura(p)
    const a=pose(p)
    if(owner===p)holder=a
    player(p,a)
  }
  for(const p of order)if(p.reach)drawSwipe(p,pose(p))
  for(const a of particles)rect(a.x,a.y,6,9,a.c)
  basketball(holder)
  if(r.rim)rimFront(-1)
  const labels=[]
  for(const p of [human,...r.defenders]){
    const x=clamp(p.x,112,width-112)
    let y=p.y+laneY(p)-220
    while(labels.some(q=>Math.abs(q.x-x)<185&&Math.abs(q.y-y)<32))y-=32
    if(y<149)continue
    labels.push({x,y})
    if(p===human){
      word(p.moveTime?p.moveLabel:p.covering?'PROTECT':'YOU',x,y,22,colors[0],5)
      continue
    }
    const label=p.reach?'SWIPE!':p.chasing&&p.pursuit?'BACKTAP!':p.elite?p.name.toUpperCase()+'  ★ 99':p.name.toUpperCase()+'  ·  STL '+p.steal
    word(label,x,y,20,p.elite?p.color:colors[1],5)
  }
  drawRushHud()
  drawRushCalls()
  const hint=r.final?'BEAT THE PRESS   /   SPACE  JUMP   ·   L  SHOOT   /   ONE BUCKET WINS':
    r.rim?'SPACE  JUMP   ·   L  SHOOT AT THE PEAK   /   MAKE A THREE TO BANK A LIFE':
    r.defenders.some(p=>p.pursuit)?'WATCH THE BACKTAP!   /   HOLD SHIFT TO PROTECT':
    r.defenders.some(p=>!p.chasing&&gap(human,p)<215)?'D D  BURST PAST   /   W + D  SPIN   /   SHIFT  PROTECT':
    'D D  SPRINT   /   D D A  CROSS   /   W + D  SPIN   /   SHIFT + S  HESI'
  rect(0,698,width,42,'#100e24ef')
  word(keyText(hint),mid,720,21,white,0,'center',true)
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
