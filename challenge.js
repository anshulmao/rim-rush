'use strict'

// Short introductions, then longer runs against guards who can stop a drive.
// The last three do not retire. One basket beats the full team.
const rushSets=[
  {first:1,last:4,name:'First light',accent:'#72ffd0',shade:'#102954',lives:3,course:'Footwork'},
  {first:5,last:8,name:'High tide',accent:'#56eaff',shade:'#143b86',lives:3,course:'Pressure',court:1},
  {first:9,last:11,name:'After hours',accent:'#e49aff',shade:'#391471',lives:3,course:'Traps',court:2},
  {first:12,last:12,name:'Inferno',accent:'#ffd05e',shade:'#871330',lives:5,course:'Three elites',court:2}
]
const rushPlan=[
  {count:1,active:1,shot:'layup',guards:0,lesson:'Stationary'},
  {count:1,active:1,shot:'dunk', guards:0,lesson:'Stationary'},
  {count:2,active:1,shot:'layup',guards:1,lesson:'Tracking'},
  {count:2,active:1,shot:'mid',  guards:0,lesson:'Tracking'},
  {count:4,active:1,shot:'mid',  guards:1,lesson:'Stance'},
  {count:5,active:1,shot:'three',guards:0,lesson:'Swipes'},
  {count:5,active:1,shot:'three',guards:1,lesson:'Hands up'},
  {count:6,active:2,shot:'dunk', guards:1,lesson:'Double team'},
  {count:5,active:2,shot:'mid',  guards:1,lesson:'Backtaps'},
  {count:5,active:3,shot:'three',guards:1,lesson:'Triple team'},
  {count:4,active:3,shot:'any',  guards:2,lesson:'Full pressure'},
  {count:3,active:3,shot:'any',  guards:3,lesson:'99 defense'}
]
const rushWaves=rushPlan.length
const rushCount=()=>challenge.goal.count
const shotNames={layup:'layup',dunk:'dunk',mid:'midrange',three:'three',any:'any basket'}
const rushTarget=g=>g.shot==='any'?(g.guards===3?'Score to win':'Any basket'):
  (g.guards?'Guarded ':'Open ')+shotNames[g.shot]
const rushBestKey='rimrush.dribbleRush.best.v2'
let rushBest=0
try{rushBest=Math.max(0,Number(localStorage.getItem(rushBestKey))||0)}catch{}

function openChallenge(selected=lineup[0]){
  dialog('Dribble Rush','<div class="rushIntro"><p>Beat the defenders, then hit the requested shot. <strong>'+rushWaves+' waves</strong> · No supers.</p>'+
    '<button id="rushHow"><b>?</b> How to play</button></div>'+
    '<div class="rushRoute">'+rushSets.map(s=>'<div style="--accent:'+s.accent+'"><small>'+
      (s.first===s.last?'Final · '+s.last:'Waves '+s.first+'–'+s.last)+'</small><b>'+s.course+'</b><span>♥ '+s.lives+' lives</span></div>').join('')+'</div>'+
    '<div class="rushPick"><div class="rushPoster"><div id="rushAvatar"></div><div id="rushChoice"></div></div>'+
    '<div class="rushBench"><div class="row"><h3>Choose your handler</h3><span>Best <b>'+rushBest+'</b></span></div>'+
    '<div id="rushRoster"></div><div class="rushFooter"><p>Dribble helps with combos and ball protection.</p>'+
    '<button id="rushStart" class="gold">Start run ▶</button></div></div></div>')
  function select(p){
    selected=p.frame
    for(const other of $('#rushRoster').children)other.setAttribute('aria-pressed',+other.dataset.frame===selected)
    const poster=$('.rushPoster')
    poster.style.setProperty('--tint',p.color)
    const card=document.createElement('div')
    card.className='rushPhoto';card.dataset.crop=cardCrop(p)
    card.innerHTML='<div class="faceArt"></div>'
    loadCard(card,selected,true)
    $('#rushAvatar').replaceChildren(card)
    $('#rushChoice').innerHTML='<h3>'+p.name+'</h3><span>'+p.dribble+' DRB</span><span>'+p.three+' 3PT</span><span>'+Math.round(p.dunk/1.9)+' DNK</span>'
  }
  const topDribble=Math.max(...roster.map(p=>p.dribble))
  for(const p of roster){
    const b=document.createElement('button')
    if(p.dribble===topDribble)b.className='topDribble'
    b.dataset.frame=p.frame;b.style.setProperty('--tint',p.color)
    b.append(portrait(p,false))
    const label=document.createElement('span')
    label.innerHTML=p.name+'<small>'+p.dribble+' DRB</small>'
    b.append(label)
    b.onclick=()=>select(p)
    $('#rushRoster').append(b)
  }
  select(roster[selected])
  $('#rushHow').onclick=()=>rushTutorial(selected)
  $('#rushStart').onclick=()=>{info.close();startChallenge(selected)}
}

const rushLessons=[
  ['driving','Get past the guard','Move right with D. Double-tap D just before contact to burst past a planted defender. Each guard you pass scores a point.'],
  ['combo','Mix your moves','Tap D D A to cross back. Add S D to fake and step through. Chain different moves near one guard to multiply your points. Hold Shift to protect and launch faster.'],
  ['finish','Hit the marked shot','Move into the gold zone until it turns mint. Press Space then L at the peak. Layups stay soft near the hoop. For a dunk, jump inside the short zone and shoot in the air.'],
  ['pressure','Keep your lives','Steals, misses and blocks each cost one life. Retry a missed shot at the same hoop. Each three banks a life for the next set. The final starts with five plus your bonus. One basket beats the elites.']
]
function rushTutorial(selected,stepIndex=0){
  const during=!!challenge
  dialog('Dribble Rush','<section id="rushGuide"><div id="rushSlide" aria-live="polite"></div><div class="row"><button id="rushPrevious">‹ Back</button>'+
    '<div id="rushPages"></div><button id="rushNext" class="gold"></button></div></section>')
  const back=()=>during?closeDialog():openChallenge(selected)
  function render(){
    const [file,title,detail]=rushLessons[stepIndex]
    const instructions=detail.replace(/\b(Shift|Space|[ASDL])\b/g,key=>'<kbd>'+keyText(key)+'</kbd>')
    $('#rushSlide').innerHTML='<img src="assets/rush-'+file+'.webp" alt="'+title+' in Dribble Rush"><div><small>Lesson '+(stepIndex+1)+' of '+rushLessons.length+'</small><h3>'+title+'</h3><p>'+instructions+'</p></div>'
    $('#rushPrevious').textContent=stepIndex?'‹ Previous':during?'Close':'‹ Players'
    $('#rushNext').textContent=stepIndex===rushLessons.length-1?(during?'Done':'Pick a player'):'Next'
    $('#rushPages').innerHTML=rushLessons.map((s,i)=>'<button aria-label="'+s[1]+'" aria-pressed="'+(stepIndex===i)+'">'+(i+1)+'</button>').join('')
    for(const [i,b] of [...$('#rushPages').children].entries())b.onclick=()=>{stepIndex=i;render()}
  }
  $('#rushPrevious').onclick=()=>{if(!stepIndex)return back();stepIndex--;render()}
  $('#rushNext').onclick=()=>{if(stepIndex===rushLessons.length-1)return back();stepIndex++;render()}
  $('#rushGuide').onkeydown=e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
    e.preventDefault()
    stepIndex=clamp(stepIndex+(e.key==='ArrowLeft'?-1:1),0,rushLessons.length-1)
    render()
    $('#rushPages [aria-pressed="true"]').focus({preventScroll:true})
  }
  render()
  $('#rushNext').focus({preventScroll:true})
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
  r.goal=rushPlan[r.wave-1];r.setClear=false;r.clearAt=-Infinity;r.beatAt=-Infinity
  if(r.set.first===r.wave){
    r.lives=r.set.lives+r.bank
    r.bank=0
    setCourt(r.set.court??venue)
  }
  roundLevel=Math.min(6,Math.ceil(r.wave/2))
  r.waveCleared=0;r.scroll=0;r.waveStart=elapsed;r.nextBeat=elapsed+.5
  resetRushPossession()
  banner=null
  const note=[330,390,440,554][rushSets.indexOf(r.set)]
  beep(note,.22,note*1.5,.045)
  if(r.wave===r.set.first)beep(note*.5,.47,note,.052)
}

// The marker on the floor and the shot check use exactly the same range.
function rushZone(p=human){
  const shot=challenge.goal.shot
  if(shot==='dunk')return [p.target-p.dunk,width-edge]
  if(shot==='layup')return [p.target-260,width-edge]
  if(shot==='mid')return [p.target-arc,p.target-260]
  if(shot==='three')return [edge,p.target-arc]
  return [edge,width-edge]
}
function inRushZone(p=human){
  const [a,b]=rushZone(p)
  const openLeft=['mid','layup'].includes(challenge.goal.shot)
  return (openLeft?p.x>a:p.x>=a)&&p.x<=b
}
function rushRelease(p){
  const r=challenge
  if(!r.rim||r.phase!=='finish')return false
  const slam=r.goal.shot==='dunk'
  const retreat=p.vx*p.side< -50||horizontal(p)*p.side<0
  if(!inRushZone(p)||slam&&(p.y>=floor-28||retreat)){
    // A wrong-zone tap is a coaching cue. Only an actual miss takes a life.
    p.mustShoot=false;p.release=null
    const note=!inRushZone(p)?(p.x<=rushZone(p)[0]?'MOVE RIGHT  →':'←  MOVE LEFT'):
      retreat?'DRIVE TOWARD THE RIM':keyText('SPACE  THEN  L  IN THE AIR')
    announce(note,'#ffde72',.74)
    return false
  }
  r.shot=true
  return true
}
function resetRushPossession(){
  const r=challenge
  players=[human];cpu=r.template;r.defenders=[]
  setup(0)
  r.rim=r.final||r.waveCleared===rushCount()
  r.phase=r.rim?'finish':'run'
  r.time=0;r.shot=false;r.scoreBefore=human.score
  r.chain.clear();r.lastMove=-Infinity
  human.x=r.rim&&!r.final?646:220
  particles=[]
  if(r.rim&&!r.final)startRushFinish(true)
  else fillRushDefense()
}

function rushGuard(profile,slot,x){
  const r=challenge
  return {...r.template,...profile,slot,x,aim:x,stride:slot*.74,
    nextSwipe:elapsed+.48,pressureSince:null,stance:false,hands:false,uses:0}
}
function startRushFinish(retry=false){
  const r=challenge
  r.rim=true;r.phase='finish';r.finishStart=elapsed
  human.mustShoot=false;human.jumpQueued=false
  r.defenders=[]
  for(let i=0;i<r.goal.guards;i++){
    const profile=r.pool.at(-Math.min(1+i+Math.floor((11-r.wave)/3),r.pool.length))
    const perimeter=r.goal.shot==='three'||r.goal.shot==='any'
    const guard=rushGuard(profile,i+1,i?1230:perimeter?human.x+207:1085)
    guard.finisher=true
    guard.wall=r.wave>=5;guard.high=r.wave>=5
    guard.stance=guard.wall;guard.hands=guard.high
    r.defenders.push(guard)
  }
  players=[human,...r.defenders];cpu=r.defenders[0]??r.template
  announce((retry?'RETRY  ·  ':'')+rushTarget(r.goal).toUpperCase(),r.set.accent,1.1)
  beep(520,.16,760,.032)
}
function fillRushDefense(){
  const r=challenge
  let index=r.waveCleared+r.defenders.filter(p=>!p.chasing).length
  while(r.defenders.length<r.goal.active&&index<rushCount()){
    const pool=r.pool.slice(Math.min(r.pool.length-4,Math.floor((r.wave-1)/1.45)))
    const profile=r.final?pool.at(-1-index):pool[(r.wave+index-1)%pool.length]
    const slot=[1,2,3].find(i=>!r.defenders.some(q=>q.slot===i))
    const last=r.defenders.at(-1)
    const space=350-r.wave*4
    const x=r.final?[680,960,1235][index]:Math.min(width-edge,
      Math.max(human.x+(last?395:r.wave<=2?360:448),(last?.x??0)+space))
    const style=(r.wave+index)%3
    const p=rushGuard(profile,slot,x)
    p.wall=r.wave>=5&&(r.wave<7||style!==1||r.final)
    p.high=r.wave>=7&&(style!==0||r.final)
    if(r.final){
      Object.assign(p,{elite:true,steal:99,block:99,dribble:99,speed:99*4.5,jump:99*9.4,
        color:['#ff7551','#c087ff','#ffdb58'][index],kit:['#98203e','#4b278d','#97531a'][index]})
    }
    p.stance=p.wall;p.hands=p.high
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
  r.score+=points;r.cleared++;r.waveCleared++;r.beatAt=elapsed
  r.chain.clear();r.lastMove=-Infinity
  p.chasing=true
  p.pursuit=r.wave>=8&&(p.steal>=83||r.wave>=10)
  p.retireAt=elapsed+(p.pursuit?.48+r.wave*.055:.17)
  // A missed front swipe can't take the ball from behind. That needs a
  // separate, visible backtap from a guard who is allowed to chase.
  if(p.swipeTarget)missSwipe(p)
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
  if(!r.defenders.length)startRushFinish()
}

function rushDefense(p,ahead){
  if(reaching(p))return 0
  const r=challenge,dx=p.x-human.x,d=Math.abs(dx)
  const free=!p.evaded&&grounded(p)
  const pursuing=p.chasing||(r.final||p.finisher)&&dx<0
  const closeOut=r.final&&p.slot===1&&d>238
  p.stance=free&&!pursuing&&p.wall&&!closeOut
  p.hands=!!p.contestTime||free&&!pursuing&&p.high&&!p.reach
  if(p.evaded||r.wave<=2)return 0
  const shotThreat=human.slam||human.y<floor-60&&human.v> -460||ball?.live&&ball.age<.12
  if((r.final||p.finisher&&r.wave>=5)&&!p.lock&&free&&d<178&&shotThreat&&jump(p)){
    p.lock=.8;p.hands=true;p.contestTime=.61
    if(r.final||r.wave>=8&&(human.slam||d<113))p.guard=.4
  }
  if(d<155&&owner===human&&!human.move)p.pressureSince??=elapsed
  else p.pressureSince=null
  const windup=Math.max(.10,.74-r.wave*.055)
  const canReach=r.wave>=6&&(!p.chasing||p.pursuit&&!p.backtapUsed)
  if(canReach&&p.pressureSince!==null&&d<136&&grounded(p)&&!p.lock&&
    !human.slam&&elapsed-p.pressureSince>=windup&&elapsed>=p.nextSwipe){
    p.hands=false
    if(steal(p)){
      p.nextSwipe=elapsed+Math.max(stealCooldown,1.14-r.wave*.055)
      if(p.chasing)p.backtapUsed=true
    }
  }
  if(p.chasing)return p.pursuit&&dx<0&&d<265?clamp((d-72)/42,0,.97):0
  if(r.final){
    const home=p.slot===3?human.target-86:p.slot===2?865:edge
    const nextGuard=r.defenders[p.slot]
    const trail=nextGuard?.x<human.x?nextGuard.x-154:human.x-95
    const help=ahead?.x>human.x?ahead.x+156:human.x+104
    const aim=dx<0?trail:Math.min(human.target-78,Math.max(home,help))
    return clamp((aim-p.x)/55,-1,1)
  }
  if(p.finisher){
    // A help defender stays in the paint until the ball beats the first guard.
    const help=ahead&&ahead.x>human.x
    const line=r.goal.shot==='three'||r.goal.shot==='any'?edge:r.goal.shot==='mid'?1040:1155
    const anchor=help?1240:line
    const aim=dx<0?human.x-92:Math.max(anchor,Math.min(human.target-78,human.x+99))
    return clamp((aim-p.x)/76,-.93,.81)
  }
  if(ahead){
    const target=Math.max(ahead.x+323-(r.wave-8)*15,human.x+303)
    return clamp((target-p.x)/90,-.83,.49)
  }
  if(dx<0)return 0
  if(r.wave<=4)return clamp((human.x+105-p.x)/140,-.46,.29)
  return d>144?-1:d<106?.32:0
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
  r.clearAt=elapsed
  r.setClear=r.wave===r.set.last
  r.phase='transition';r.time=r.setClear?1.9:1.32
  r.bonus=bonus
  banner=null
  r.chime=0
  beep(r.setClear?659:494,.25,r.setClear?988:740,.043)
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
    if(r.phase==='transition'&&r.chime<(r.setClear?4:1)&&elapsed-r.clearAt>.13+r.chime*.12){
      const note=[740,880,988,1318][r.chime++]
      beep(note,.2,note*1.1,.036)
    }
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
    if(r.goal.shot!=='three')word('3 PT',human.target-arc-38,680,22,white,3,'right',true)
    rushFloorTarget()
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
function rushTrack(r,accent){
  const span=(width-68-3*18)/rushWaves,gap=7
  const t=elapsed-r.clearAt
  for(let i=0;i<rushWaves;i++){
    const tier=rushSets.findIndex(s=>s.last>i)
    const x=34+i*span+tier*18
    const active=i===r.wave-1,done=i<r.wavesDone
    const tint=rushSets[tier].accent
    const setFlash=r.setClear&&i>=r.set.first-1&&i<r.set.last
    const time=setFlash?t-.105*(i+1-r.set.first):t
    const bounce=!reduceMotion&&done&&(active||setFlash)&&time>=0&&time<.6?
      Math.sin(Math.PI*time/.6)*(1+.24*Math.sin(12*time)):0
    const hit=active&&!done&&!reduceMotion?pulse(clamp((elapsed-r.beatAt)/.35,0,1)):0
    const lift=bounce*10+hit*4
    c.save()
    c.translate(x+(span-gap)/2,112-lift)
    c.scale(1+.06*bounce,1+1.05*bounce+.48*hit)
    const seg=span-gap,half=seg/2
    if(lift>0){c.shadowBlur=14;c.shadowColor=tint}
    path(done?tint:'#403f5b',0,-half+4,-5,half,-5,half-4,5,-half,5)
    if(active&&!done){
      const f=r.final?.35:(r.waveCleared+1)/(rushCount()+2)
      const end=-half+Math.max(10,seg*f)
      path(accent,0,-half+4,-5,end,-5,end-4,5,-half,5)
      const ballY=reduceMotion?0:-2-3*Math.sin(elapsed*6)
      oval(end-2,ballY,7,7,white,ink,2)
    }
    if(bounce>.1){
      for(let j=-1;j<=1;j++)path(white,2,19*j,-7,24*j,-7-6*bounce)
    }
    c.restore()
  }
}
function drawRushHud(){
  const r=challenge,{accent,name}=r.set
  const wave=String(r.wave).padStart(2,'0'),finish=r.rim&&r.phase!=='transition'
  const progress=r.phase==='transition'?(r.setClear?'SET CLEAR':'WAVE CLEAR'):
    r.final?'3 ELITES':finish?(r.goal.guards===2?'TWO DEFENDERS':'SHOT GOAL'):
    r.waveCleared+' / '+rushCount()+' BEATEN'
  rect(0,0,width,132,'#0b0b20f9')
  path('#211e3c',0,0,0,310,0,271,94,0,94)
  path(accent,0,298,0,307,0,268,94,259,94)
  word(name.toUpperCase(),35,25,21,accent,0,'left',true)
  word('WAVE '+wave,33,65,43,white,0,'left',true)
  word('/ '+rushWaves,195,70,24,'#b1b2cc',0,'left')
  word(progress,337,27,20,accent,0,'left')
  word((r.rim?rushTarget(r.goal):r.goal.lesson).toUpperCase(),335,64,36,white,0,'left',true)
  if(!r.rim){
    word('FINISH',678,27,20,'#adaecb',0,'left')
    word(rushTarget(r.goal).toUpperCase(),677,65,25,white,0,'left')
  }else{
    word('BEST CHAIN',720,27,20,'#adaecb')
    word('× '+r.bestChain,720,65,32,'#adffd8')
  }
  path('#484566',2,937,19,937,83)
  word('POINTS',1018,26,20,'#d6d7e8')
  word(r.score,1018,65,41,'#ffe074')
  path('#484566',2,1103,19,1103,83)
  const hearts=r.set.lives
  for(let j=0;j<hearts;j++)rushHeart(1140+j*33,36,j<r.lives?'#ff716e':'#523248')
  if(r.lives>hearts)word('+'+(r.lives-hearts),1135+hearts*33,39,25,accent,0,'left')
  word(r.lives===1?'1 LIFE':r.lives+' LIVES',1443,38,26,white,0,'right')
  word(r.final?'99 DEFENSE  ·  NO SUPERS':r.bank?'+'+r.bank+'  '+(r.bank===1?'LIFE':'LIVES')+' NEXT SET':
    r.set.first===1?'REFILL AT WAVE 5':'3PT  ·  +1 LIFE NEXT SET',1285,74,20,accent)
  rushTrack(r,accent)
}
function drawRushCalls(){
  const r=challenge,age=elapsed-r.waveStart
  const active=banner&&banner.age<banner.time
  if(r.phase==='transition'){
    const t=elapsed-r.clearAt
    const tint=r.setClear?'#ffdc66':r.set.accent
    const k=reduceMotion?1:1+.24*Math.sin(16*t)*Math.exp(-4.5*t)
    c.save()
    c.globalAlpha=clamp(r.time*4,0,1)
    c.translate(mid,243);c.scale(k,k)
    path('#100e24dc',0,-320,-55,337,-55,308,57,-348,57)
    path(tint,5,-318,-55,336,-55)
    const title=r.final?'INFERNO CLEARED!':r.setClear?'SET '+(rushSets.indexOf(r.set)+1)+' CLEAR!':'WAVE '+r.wave+' CLEAR!'
    word(title,0,-11,56,tint,6,'center',true)
    const detail=r.final?'ALL '+rushWaves+' WAVES COMPLETE':r.bonus?'THREE  ·  +1 LIFE NEXT SET':
      r.setClear?'NEXT  ·  '+rushSets[rushSets.indexOf(r.set)+1].name.toUpperCase():'NEXT  ·  '+rushTarget(rushPlan[r.wave]).toUpperCase()
    word(detail,0,33,23,white)
    if(!reduceMotion)for(let i=0;i<28;i++){
      const u=i*2.4,rad=Math.min(1,t*3.6)
      const x=Math.cos(u)*(306+82*rad)+42*Math.sin(u*2)*t,y=Math.sin(u)*(54+74*rad)+42*t*t
      if(Math.abs(x)<326&&Math.abs(y)<62)continue
      c.save();c.translate(x,y);c.rotate(t*5+u)
      rect(-4,-9,8,15,[white,tint,'#ff7290','#76e4ff'][i%4]);c.restore()
    }
    c.restore()
    return
  }
  if(age<1.45&&!active){
    const k=age/1.45
    c.save()
    c.globalAlpha=clamp((1-k)*3,0,1)
    c.translate(mid,reduceMotion?230:255-k*60)
    const punch=reduceMotion?1:1+.12*pulse(clamp(age*3.6,0,1))
    c.scale(punch,punch)
    const accent=r.set.accent
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      for(let i=0;i<3;i++)path(accent,0,171+i*19,-17,183+i*19,-17,168+i*19,15,156+i*19,15)
      c.restore()
    }
    word('WAVE '+String(r.wave).padStart(2,'0'),0,0,68,white,10,'center',true)
    word(r.final?'THREE ELITES  ·  ONE BUCKET':r.goal.lesson.toUpperCase()+'  /  '+rushTarget(r.goal).toUpperCase(),0,52,26,accent,6,'center',true)
    c.restore()
  }
  if(active){
    const t=banner.age/banner.time
    c.save()
    c.globalAlpha=clamp((1-t)*3.4,0,1)
    word(banner.label,mid,reduceMotion?210:231-t*53,39,banner.color,8,'center',true)
    c.restore()
  }
  if(r.chain.size&&elapsed-r.lastMove<=1.9)word('CHAIN ×'+r.chain.size,mid,161,23,'#a3ffad',5)
}

function rushFloorTarget(){
  const r=challenge
  if(r.goal.shot==='any'||r.phase!=='finish')return
  const [a,b]=rushZone(),ok=inRushZone()
  const tint=ok?'#78ffd6':'#ffdb59',w=b-a
  const strength=reduceMotion?1:.85+.15*Math.sin(elapsed*6)
  c.save()
  c.globalAlpha=strength
  rect(a,565,w,109,gradient(565,674,tint+'22',tint+'55'))
  path(tint,4,a,618,a,668,b,668,b,618)
  for(const x of [a,b])path(white,2,x,617,x,582)
  const x=(a+b)/2
  const label=ok?'IN RANGE':shotNames[r.goal.shot].toUpperCase()
  word(label,x,684,19,tint,4,'center',true)
  if(!ok){
    const d=human.x<=a?1:-1
    const bx=human.x+d*(85+(reduceMotion?0:6*Math.sin(elapsed*7)))
    for(let i=0;i<2;i++){
      const px=bx+i*18*d
      path(ink,10,px,628,px+d*10,637,px,646)
      path(tint,5,px,628,px+d*10,637,px,646)
    }
  }
  c.restore()
}

function rushHint(r){
  if(r.phase==='transition')return r.bonus?'BONUS BANKED   /   YOUR EXTRA LIFE ARRIVES WITH THE NEXT SET':(r.final?'ALL SETS CLEARED':r.setClear?'NEW SET   /   LIVES REFILLED':'BUCKET  +2   /   GET READY')
  if(r.phase==='turnover')return r.lives?'TRY AGAIN   /   '+(r.rim?'SAME FINISH':'KEEP YOUR PROGRESS'):'RUN OVER'
  if(r.final)return 'BEAT THE PRESS  /  SPACE  JUMP   ·   L  SHOOT  /  ONE BUCKET WINS'
  if(r.rim){
    if(r.goal.shot==='any')return 'SCORE ANY BASKET   /   MAKE THREE FOR AN EXTRA LIFE IN THE FINAL'
    const direction=human.x<=rushZone()[0]?'D  MOVE RIGHT':'A  MOVE LEFT'
    const tip=r.goal.shot==='dunk'?'SPACE THEN L NEAR THE RIM':'SPACE THEN L AT THE PEAK'
    return (!inRushZone()?direction+' INTO THE GOLD ZONE':r.goal.guards?'SHIFT + S  HESI TO DRAW A JUMP':'IN RANGE')+'   /   '+tip
  }
  if(r.wave<=2)return r.wave===1?'D  MOVE RIGHT   /   TAP D TWICE TO SPRINT PAST THE GUARD':'W + D  SPIN PAST   /   KEEP MOVING RIGHT'
  if(r.defenders.some(p=>p.pursuit))return 'WATCH THE BACKTAP!   /   HOLD SHIFT TO PROTECT'
  if(r.wave<=4)return 'D D A  CROSSOVER   /   W + D  SPIN BACK THROUGH   /   CHAIN FOR EXTRA POINTS'
  return r.wave===5?'BREAK THEIR STANCE   /   D D  BURST   ·   W + D  SPIN':'SHIFT  PROTECT   /   D D  BURST   ·   W + D  SPIN   ·   SHIFT + S  HESI'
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
  if(r.rim)drawBallAndRims(holder,[-1])
  else basketball(holder)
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
  const hint=rushHint(r)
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
