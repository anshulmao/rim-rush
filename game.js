'use strict'

// Ratings are arcade values. A frame indexes a portrait in art.js.
const roster = [
  {name:'Volt',trait:'Deep range',power:'Lightning',color:'#46e6ff',kit:'#1647db',skin:'#ee8741',number:7,frame:0,dribble:91,three:96,block:59,steal:80,dunk:110,jump:819,speed:410,style:'bolt'},
  {name:'Blaze',trait:'Power dunks',power:'Meteor',color:'#ff9135',kit:'#d63e1c',skin:'#964328',number:34,frame:1,dribble:66,three:52,block:84,steal:60,dunk:185,jump:885,speed:355,style:'meteor'},
  {name:'Jet',trait:'Quick hands',power:'Flash',color:'#ff76bf',kit:'#c6176b',skin:'#b25430',number:11,frame:2,dribble:94,three:83,block:62,steal:97,dunk:120,jump:810,speed:440,style:'bolt'},
  {name:'Onyx',trait:'Rim guard',power:'Quake',color:'#65ffc7',kit:'#047459',skin:'#e89153',number:22,frame:3,dribble:70,three:71,block:98,steal:77,dunk:155,jump:910,speed:366,style:'meteor'},
  {name:'Sunny',trait:'Playmaker',power:'Solar',color:'#ffdf47',kit:'#d88609',skin:'#f59250',number:3,frame:4,dribble:88,three:90,block:65,steal:84,dunk:123,jump:834,speed:414,style:'bolt'},
  {name:'Echo',trait:'High flyer',power:'Eclipse',color:'#c2a4ff',kit:'#7339d4',skin:'#ad492b',number:8,frame:5,dribble:77,three:71,block:77,steal:72,dunk:172,jump:930,speed:368,style:'meteor'},
  {name:'Frost',trait:'Floor general',power:'Blizzard',color:'#8bfbef',kit:'#008392',skin:'#c36a38',number:4,frame:6,dribble:93,three:83,block:71,steal:89,dunk:132,jump:826,speed:406,style:'bolt'},
  {name:'Ruby',trait:'Pull-up ace',power:'Flare',color:'#ff7189',kit:'#c61e3a',skin:'#ffae70',number:17,frame:7,dribble:89,three:93,block:69,steal:81,dunk:130,jump:809,speed:398,style:'bolt'},
  {name:'Vex',trait:'Two-way ace',power:'Tempest',color:'#c9a2ff',kit:'#5527c7',skin:'#f6915c',number:9,frame:8,dribble:90,three:87,block:76,steal:83,dunk:138,jump:843,speed:394,style:'bolt'},
  {name:'Atlas',trait:'Paint boss',power:'Thunder',color:'#ffd24e',kit:'#303043',skin:'#8b4124',number:50,frame:9,dribble:58,three:56,block:96,steal:70,dunk:190,jump:903,speed:350,style:'meteor'},
  {name:'Silk',trait:'Handles',power:'Ghost',color:'#75ffd3',kit:'#10131c',altKit:'#ed782e',card:'silk',skin:'#b95725',number:0,frame:10,dribble:99,three:92,block:69,steal:88,dunk:133,jump:843,speed:435,style:'bolt'},
  {name:'Nova',trait:'Unicorn',power:'Nova',color:'#f2f6ff',kit:'#3d4a9a',card:'nova',skin:'#8f4a2a',number:13,frame:11,tall:1.12,dribble:71,three:90,block:95,steal:66,dunk:172,jump:852,speed:362,style:'bolt'}
]
const width=1480, mid=width/2, floor=655, rim=331, hoop=135, edge=105, arc=460
const step=1/120, gravity=1900
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const inBounds=x=>clamp(x,edge,width-edge)
const mix=(a,b,t)=>a+(b-a)*t
const distance=p=>Math.abs(p.target-p.x)
const gap=(a,b)=>Math.abs(a.x-b.x)
const grounded=p=>p.y===floor && !p.v
const attackSide=()=>owner?.side ?? ball?.to?.side
const mate=p=>players.find(q=>q!==p && q.team===p.team)
const rivals=p=>players.filter(q=>q.side!==p.side)
const colors=['#59eaff','#ff9d51']
const teamColor=p=>colors[p.team]
const captain=p=>players[p.team]
const recoveryTime=.38
const formatClock=t=>Math.floor(Math.ceil(t)/60)+':'+String(Math.ceil(t)%60).padStart(2,'0')
let gameLength=60, halfLength=30, half=1, interval=0, secondBall=0, suddenDeath=false
let cup=null, challenge=null, drill=null, roundLevel=0, quickLevel=0
const quickLevels=['Classic','Rookie','Pro','All-Star','Superstar','MVP','Legend']
const cupLevels=[2,4,6]
const defense=['half','half'], offense=['auto','auto']
const coveragePlan=[...defense], playCall=[...offense]
const offensivePlays=['three','cut','roll','pop']
const choose=items=>items[Math.floor(Math.random()*items.length)]
let onHalftime=null
function pickTactics(team,change='both'){
  if(change!=='attack')coveragePlan[team]=defense[team]==='random'?choose(['back','half','full']):defense[team]
  if(change!=='defense')playCall[team]=offense[team]==='random'?choose(offensivePlays):offense[team]
}
// The host simulates both captains online. Each side keeps its own held keys and combo.
let online=false, localTeam=0
// Roster slots and the team scorekeepers are stable. Only the input target changes.
const activeSlots=[0,1]
const activePlayer=team=>players[activeSlots[team]]
const controlled=p=>!!p&&(p.team===0||online)&&p===activePlayer(p.team)
const needsBlackKit=(slot,ids)=>online&&slot%2===1&&
  (ids[slot]===ids[0]||doubles&&ids[slot]===ids[2])
const viewer=()=>activePlayer(localTeam)
const oppositionLevel=p=>!online && p.team===1?roundLevel:0
const isRebound=()=>!!ball&&!ball.to&&!tip&&!resetTime
const attacking=()=>viewer().side===1?'ATTACK  →':'←  ATTACK'

// Slots are ordered by captain pair first, then their partners.
let lineup=[0,1,2,3], doubles=true, practice=false, mode='home'
let players=[], human, cpu, owner, ball, clock, elapsed=0, tip=0, banner, resetTime, next
const controllers=[0,1].map(()=>({held:new Set(),combo:'',lastInput:-1,switchedAt:-10}))
const keys=controllers[0].held
let particles=[], drillReset=0, quake=0
let muted=false, audio, onTone=null
function beep(freq,duration=.12,end=freq,volume=.07){
  if(onTone)onTone(freq,duration,end,volume)
  if(!audio||muted)return
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  osc.frequency.value=freq
  osc.frequency.exponentialRampToValueAtTime(end,t+duration)
  gain.gain.setValueAtTime(volume,t)
  gain.gain.exponentialRampToValueAtTime(.001,t+duration)
  osc.connect(gain).connect(audio.destination)
  osc.start();osc.stop(t+duration)
}
function announce(label,color,time=.65){
  banner={label,color,time,age:0}
}
function resetKeys(){
  for(const input of controllers){
    input.held.clear()
    input.combo=''
    input.lastInput=-1
  }
}
function endCombo(){
  for(const input of controllers)input.combo=''
}
function switchPlayer(team,reset=false){
  if(!doubles||players.length!==4||(!online&&team!==0))return false
  if(!reset&&(mode!=='play'||tip||interval||resetTime||drillReset||clock<=0))return false
  const old=activePlayer(team),target=reset?players[team]:mate(old)
  if(!target||target===old)return false
  const input=controllers[team]
  input.combo='';input.lastInput=-1;input.switchedAt=elapsed
  activeSlots[team]=target.slot
  // Carry held movement across the handover, but never replay a jump, shot or combo.
  for(const p of [old,target]){
    p.aim=p.x;p.think=0;p.call=0;p.route=null;p.routeTime=0;p.routeAge=0
    clearScreen(p)
    p.covering=p.stance=p.hands=p.boxing=p.retreat=false
    p.push=0;p.jumpQueued=false
  }
  if(target===owner&&!target.slam&&!target.launch){
    if(!target.ordered)target.release=null
    target.mustShoot=!grounded(target)
    target.putback=false
  }
  if(old===owner&&old.mustShoot&&!grounded(old)&&old.release===null)old.release=-80
  if(!reset)beep(385,.085,660,.035)
  return true
}
function init(){
  for(const team of [0,1]){
    activeSlots[team]=team
    controllers[team].switchedAt=-10
  }
  const round=cup?.rounds[cup.index]
  const ids=round?[lineup[0],round.ids[0],lineup[2],round.ids[1]]:lineup
  roundLevel=round?cupLevels[cup.index]:practice?0:quickLevel
  players=ids.slice(0,doubles?4:2).map((id,i)=>({
    ...roster[id],slot:i,team:i%2,score:0,uses:superLimit,charge:0,gain:null,
    ...(needsBlackKit(i,ids)?{blackKit:true,kit:roster[id].altKit??'#080912'}:{}),
    points:0,assists:0,steals:0,blocks:0,rebounds:0,threes:0,dunks:0,
    fieldGoals:0,fieldGoalAttempts:0,threeAttempts:0
  }))
  ;[human,cpu]=players
  // Use the best handler for CPU tips and inbounds without reordering the
  // roster or moving the score, stats and super meter to another slot.
  if(!online&&!practice&&doubles&&mate(cpu).dribble>cpu.dribble)activeSlots[1]=mate(cpu).slot
  half=1;interval=0;secondBall=0;suddenDeath=false
  resetScouting()
  halfLength=(round?.seconds??gameLength)/2
  clock=practice?60:halfLength
  particles=[];banner=null
  resetKeys()
  setup(0)
}
function finishPeriod(){
  if(half===1){
    interval=doubles?1.5:2.6
    resetKeys()
    banner=null
    beep(285,.45,150)
  }else if(cup&&human.score===cpu.score){
    suddenDeath=true
    clock=1
    resetKeys()
    setup(0);toss()
    announce('NEXT BASKET WINS','#fff9eb',1.5)
  }else finishMatch()
}
function secondHalf(){
  half=2;interval=0;clock=halfLength
  resetKeys()
  setup(secondBall,true)
  announce(online?'SWITCH SIDES':attacking(),online?'#fff9eb':colors[0],1.4)
  beep(300,.18,740)
}
function setup(side,baseline=false){
  pickTactics(0);pickTactics(1)
  const spawn=[485,width-485,216,width-216]
  if(baseline){
    // Positions measured from the inbound team's baseline, then mirrored at halftime.
    const other=1-side
    const plan=!doubles&&(online||other===0)?'half':coveragePlan[other]
    const [first,help]={full:[365,675],half:[805,1080],back:[1080,1250]}[plan]
    spawn[side]=hoop
    spawn[side+2]=505
    spawn[other]=first
    spawn[other+2]=help
    if(side===1)spawn.forEach((x,i)=>spawn[i]=width-x)
  }
  if(half===2)spawn.forEach((x,i)=>spawn[i]=width-x)
  for(const team of [0,1]){
    const lead=activeSlots[team]
    if(lead!==team)[spawn[team],spawn[lead]]=[spawn[lead],spawn[team]]
  }
  players.forEach((p,i)=>{
    p.side=(p.team===0?1:-1)*(half===1?1:-1)
    p.target=p.side===1?width-hoop:hoop
    Object.assign(p,{
    x:spawn[i],y:floor,v:0,vx:0,dir:p.side,run:0,stride:i*.91,bounce:0,
    leaps:0,jumpWait:0,followWindow:0,jumpQueued:false,jumpX:null,hesi:false,
    guard:0,contestTime:0,reach:0,swipeDir:1,swipeTarget:null,stealWait:0,
    lock:0,fake:0,throwing:0,passPose:0,catchPose:0,slam:null,
    covering:false,coverPose:0,shotZone:null,stance:false,hands:false,plant:0,raised:0,landing:0,fade:0,move:null,rest:0,
    shield:0,chilled:0,protected:0,clutch:0,grade:0,gradeTime:0,burst:null,launch:null,armed:null,
    stunned:0,evaded:0,blocked:0,posture:0,moveLabel:'',moveTime:0,recover:0,boxing:false,pinned:false,
    call:0,callWait:0,ordered:false,
    route:null,routeAge:0,mark:null,think:0,aim:spawn[i],intent:0
    })
  })
  receive(activePlayer(side),null,true)
  resetTime=0;drillReset=0;endCombo()
}
function receive(p,from=null,prepared=false){
  if(!prepared&&!from){pickTactics(0);pickTactics(1)}
  if(!from){
    for(const team of [human,cpu]){team.transition=false;team.armed=null}
  }
  owner=p;ball=null;tip=0;endCombo()
  for(const a of players){
    // A pass can beat a reach before its normal contact window closes.
    if(a.swipeTarget&&a.team!==p.team)missSwipe(a)
    a.skillAt=-Infinity
    a.loadTime=0;a.slipTime=0
    a.release=null;a.mustShoot=false;a.mark=null;a.route=null;a.routeTime=0;a.think=0
    a.covering=false;a.hands=false;a.stance=false;a.guard=0;a.contestTime=0;a.swipeTarget=null;a.ordered=false;a.boxing=false;a.pinned=false
    a.planIntercept=null
    clearScreen(a)
    a.screened=a.switchTime=a.pickWait=0;a.jumpQueued=false;a.putback=false;a.push=0
    a.call=0;a.callWait=.38;a.recover=0;a.retreat=false
  }
  p.from=from;p.passes=from?from.passes+1:0;p.trapUntil=0
  p.hold=0;p.usedFake=false;p.plan=Math.random();p.delay=.43+Math.random()*.38
  if(!from&&doubles&&p.team===1&&!online&&!practice&&offense[1]==='auto')playCall[1]=cpuPlay(p)
  p.catchPose=.17;p.dir=p.side;p.fake=0;p.reach=0
  if(practice&&p.team===1)drillReset=.85
}

function toss(){
  const [a,b]=activeSlots.map(slot=>players[slot])
  a.x=mid-68*a.side;b.x=mid+68*a.side;owner=null
  ball={x:mid,y:floor-118,vy:-730,vx:0,trail:[]}
  tip=online?-2.85:-.85
}
function jumpBall(dt){
  if(tip<0){
    tip+=dt
    if(tip>=0)tip=dt
    return
  }
  tip+=dt
  if(!online&&tip>.34&&tip<.5&&grounded(activePlayer(1)))jump(activePlayer(1))
  ball.vy+=1400*dt;ball.y+=ball.vy*dt
  if(ball.vy<0)return
  const winner=activeSlots.map(slot=>players[slot]).filter(p=>p.y-155<=ball.y).sort((a,b)=>a.y-b.y)[0]
  if(winner){
    if(!suddenDeath)secondBall=1-winner.team
    receive(winner)
    const call=online?winner.name.toUpperCase()+' BALL':winner===viewer()?attacking():'DEFEND!'
    announce(call,teamColor(winner))
    beep(360,.13,680)
  }
}
// A second jump is a quick takeoff after landing. Only the first landing
// buffers a new tap. No held key or airborne input can add another leap.
const secondJumpDelay=p=>clamp(.05+(940-p.jump)*.0014,.05,.28)
function jump(p,queue=false){
  if(!grounded(p)||p.slam||p.launch||p.pinned||p.screened||p.stunned||reaching(p))return false
  if(p.jumpWait>0){
    if(queue&&p.leaps===1)p.jumpQueued=true
    return false
  }
  if(online&&tip<-.85)return false
  if(tip<0)tip=.09
  p.leaps=p.leaps===1&&p.followWindow>0?2:1
  p.jumpQueued=false;p.followWindow=0;p.jumpX=p.x
  p.covering=false;p.v=-p.jump;p.mustShoot=owner===p;p.fake=0
  p.stance=p.settingPick=false;p.move=null
  if(controlled(p))beep(150,.09,350)
  return true
}
function landed(p){
  p.landing=.15
  if(p.leaps===1){
    p.jumpWait=secondJumpDelay(p)
    p.followWindow=.62
  }else if(p.leaps===2){
    p.jumpWait=.52
    p.leaps=0
  }
}

function pass(p,lob=false){
  const to=mate(p)
  if(!to || owner!==p || p.slam || p.launch || resetTime)return
  const dir=Math.sign(to.x-p.x)||p.side
  const startX=p.x+dir*45,startY=p.y-(lob?142:92)
  const duration=clamp(.12+gap(p,to)/1650,.23,.67)*(lob?1.5:1)*(p.name==='Sunny'?.84:1)
  ball={x:startX,y:startY,startX,startY,to,p,lob,duration,age:0,vx:0,trail:[]}
  // Retain the roller's cut for a lob, but release the planted stance on a pass.
  clearScreen(to,true)
  owner=null;p.covering=false;p.mustShoot=false;p.release=null;p.fake=0;p.move=null
  p.passPose=.26;p.dir=dir;p.throwing=lob?.19:0
  endCombo()
  beep(lob?340:225,.12,lob?650:445)
}
const swipeTime=.34, swipeEnd=swipeTime-.21, stealCooldown=.84
const swiping=p=>p.reach<=swipeTime-.055&&p.reach>=swipeEnd
const reaching=p=>!!p.swipeTarget
const inOopRange=p=>distance(p)<=p.dunk+55
function passFlight(b,dt){
  const t=Math.min(1,b.age/b.duration),q=b.to
  if(b.lob&&b.shootOnCatch&&!b.oop&&inOopRange(q)&&grounded(q)&&
     b.duration-b.age<=.34&&b.duration-b.age>.09){
    b.oop=jump(q)
  }
  const x=mix(b.startX,q.x,t)
  b.vx=(x-b.x)/dt;b.x=x
  b.y=mix(b.startY,q.y-(b.oop?146:105),t)-(b.lob?201:23)*4*t*(1-t)
  // Even at the catch, the defender must actually swipe at this pass.
  for(const d of rivals(q)){
    if(b.solar||d.evaded||d.pinned||d.swipeTarget!==b||!swiping(d))continue
    // A defender can't reach back through the receiver or scoop up a
    // ball that has already passed the outstretched hand.
    if((d.x-q.x)*Math.sign(b.startX-q.x)< -24||(b.x-d.x)*d.swipeDir< -22)continue
    if(gap(d,q)>=130||gap(d,b)>=64+.27*d.steal||b.y<=d.y-(grounded(d)?140:188)||b.y>=d.y-30)continue
    recoverBall(d,true)
    announce('INTERCEPTED!',teamColor(d))
    beep(645,.19,130)
    return
  }
  if(t===1){
    receive(q,b.p)
    if(b.solar)shoot(q,'Solar',!!b.oop)
    else if(b.oop&&inOopRange(q)&&q.y<floor-28){
      shoot(q,false,true)
      announce('ALLEY-OOP!',teamColor(q),.4)
    }else if(b.shootOnCatch)orderShot(q)
    beep(225,.07,105)
  }
}
const stunTime=.5
function stunHandler(victim){
  victim.stunned=stunTime
  victim.evaded=Math.max(victim.evaded,stunTime)
  victim.move=null
  victim.run=victim.vx=victim.guard=victim.reach=victim.moveTime=0
  victim.hands=victim.stance=false
}
function recoverBall(p,stolen=false,powered=false){
  const board=!stolen&&ball?.lastTeam!=null&&ball.lastTeam!==p.team
  // On-ball steals stagger the dribbler. A pass already has no owner.
  if(stolen&&owner&&owner.team!==p.team)stunHandler(owner)
  if(stolen)p.steals++
  else p.rebounds++
  const followThrough=stolen?p.reach:0
  receive(p)
  if(!powered){
    if(stolen){earn(p,1,'STEAL');captain(p).transition=true}
    else if(board)earn(p,1,'D-REB')
  }
  p.reach=followThrough
  // Take a close offensive board back up during this jump, near the apex.
  if(!stolen&&!controlled(p)&&!grounded(p)&&distance(p)<315){
    p.putback=true
    p.release=p.y>floor-35&&p.v>0?-Infinity:-85
  }
  p.recover=recoveryTime
  p.move=null
}
function canStrip(p,q){
  if(p.stunned||p.evaded||p.pinned||q.slam||q.launch||q.protected||q.move||q.fake||q.slipTime||ghosting(q)||
      q.hold<.28||!grounded(p)||!grounded(q))return false
  return gap(p,q)<=94+.32*p.steal
}
function steal(p){
  if(p.lock||attackSide()===p.side||p.evaded||p.pinned||reaching(p))return false
  // An airborne swat is a block attempt. It doesn't spend a dribble swipe.
  if(!grounded(p)&&!ball?.to){
    p.guard=.37;p.lock=.44
    return false
  }
  if(p.stealWait||(!owner&&!ball?.to))return false
  p.stealWait=stealCooldown
  p.move=null;p.hands=p.stance=p.jumpQueued=false
  p.guard=p.contestTime=0
  // Lead a moving pass into the reach window, including on a closeout.
  const aim=owner?owner.x:mix(ball.startX,ball.to.x,Math.min(1,(ball.age+.11)/ball.duration))
  p.swipeDir=Math.sign(aim-p.x)||p.dir
  p.swipeTarget=owner||ball
  p.reach=swipeTime
  if(controlled(p))beep(410,.105,115,.027)
  return true
}
function missSwipe(p){
  p.swipeTarget=null
  p.reach=0
}
function stripChance(p,q){
  const close=gap(p,q)<79?.08:0
  if(q.covering){
    const chance=clamp(.15+(p.steal-55)*.009+close-.22*handleSkill(q),.04,.42)
    return challenge&&p.chasing?chance*(.35+challenge.wave*.03):chance
  }
  // The dribble is most exposed as it comes up off the floor in front.
  const exposed=Math.abs(Math.sin(q.bounce))
  const trailing=(p.x-q.x)*q.side< -25
  return clamp(.52+(p.steal-80)*.006+close+.14*exposed-.14*handleSkill(q)-(trailing?.18:0),.18,.83)
}
function resolveSwipe(p){
  if(!p.swipeTarget)return
  if(p.reach<swipeEnd){missSwipe(p);return}
  if(!swiping(p)||owner!==p.swipeTarget||!canStrip(p,owner))return
  if((owner.x-p.x)*p.swipeDir< -20){missSwipe(p);return}
  // One chance per reach. Contact with a well-handled ball can still miss.
  if(Math.random()>=stripChance(p,owner)){
    if(owner.covering){owner.moveLabel='PROTECTED';owner.moveTime=.44}
    missSwipe(p)
    return
  }
  recoverBall(p,true)
  announce('STEAL!',teamColor(p));beep(600,.15,160)
}
function orderShot(p){
  if(p.slam||p.launch||p.ordered)return
  // One tap asks for a catch-and-shoot. Don't wait for a second tap.
  if(!grounded(p)||clock<.35){shoot(p);return}
  p.ordered=true
  if(jump(p))p.release=-90
}
// A legal challenge starts and stays on the court side of the front iron.
// The same space is protected for release pressure, swats and dunks.
const rimRadius=49, ballRadius=21, rimContact=ballRadius+4
function canContest(p,q,x=p.x){
  if(q.evaded||q.pinned||q.stunned||q.screened||reaching(q))return false
  const inFront=pos=>(p.target-pos)*p.side>=rimRadius+15
  if(!inFront(q.x)||!grounded(q)&&q.jumpX!=null&&!inFront(q.jumpX))return false
  return (q.x-x)*p.side>=-30
}
function paintPressure(p){
  if(distance(p)>300)return 0
  let pressure=0
  for(const q of rivals(p)){
    if(!canContest(p,q))continue
    const proximity=clamp((195-gap(p,q))/100,0,1)
    const height=clamp(1-(q.y-p.y-70)/210,.4,1)
    const active=q.guard?.29:q.hands?.21:q.stance?.14:0
    pressure+=proximity*height*(.19+q.block*.0025+active)
  }
  return Math.min(1,pressure)
}
function jumpContest(p,x=p.x,y=p.y){
  return rivals(p).some(q=>q.contestTime>0&&canContest(p,q,x)&&!grounded(q)&&
    Math.abs(q.x-x)<175&&q.y<=y+175)
}
// 1 at the very top of a jump, 0 on the floor or at takeoff speed.
const releaseTiming=p=>p.y===floor?0:Math.max(0,1-Math.abs(p.v)/p.jump)
const perfectRelease=.88, clutchRelease=.8
function accuracy(p){
  const d=distance(p),deep=d>=arc
  const timing=releaseTiming(p)
  let pressure=0
  for(const q of rivals(p)){
    if(!canContest(p,q))continue
    const nearby=gap(p,q)
    if(nearby<139&&q.y<=p.y+100)pressure=Math.max(pressure,.15)
    if((q.hands||q.guard)&&nearby<192&&q.y<=p.y+232){
      pressure=Math.max(pressure,(.25+.0018*q.block)*(1-.32*nearby/192))
    }
  }
  if(d<260)pressure=Math.max(pressure,.71*paintPressure(p))
  if(jumpContest(p))pressure=Math.max(pressure,.58)
  // Supernova releases above every hand.
  if(p.clutch)pressure=0
  const base=deep?.04+p.three*.005:.62
  return clamp(base+timing*.38+(p.protected?.25:0)-Math.max(0,d-680)*.00145-pressure,.035,.98)
}
function dunkChance(p,pressure,special){
  const toughness=1.04-(p.dunk-110)*.0026
  return clamp(1-pressure*toughness*(special?.45:.88),.13,1)
}
// Accuracy controls the spread of the launch. Near the edge of a good
// release, aim at the iron and let the angle and speed decide the result.
function shotOffset(roll,odds){
  const band=Math.min(.2,odds*.4,.095+(1-odds)*.5)
  if(roll<odds-band)return 6+5*roll/odds
  const short=Math.random()<.5
  if(roll<odds){
    const edge=1-(odds-roll)/band
    return short?-12-29*edge:21+24*edge
  }
  if(!short&&roll-odds<band*.5)return 48+70*(roll-odds)/band
  const miss=(roll-odds)/(1-odds)
  return -51-32*miss
}
function shoot(p,special=false,oop=false){
  if(p!==owner||p.slam||p.launch||resetTime)return
  if(challenge&&!rushRelease(p))return
  if(drill&&!drillRelease(p))return
  if(doubles)clearScreen(mate(p))
  const d=distance(p),points=d>=arc?3:2
  const fade=!special&&p.y<floor-25&&
    (p.vx*p.side< -50||controlled(p)&&horizontal(p)*p.side<0)
  if(p.putback)announce('PUTBACK!',teamColor(p),.42)
  p.putback=false
  p.mustShoot=false;p.release=null;p.fake=0;p.dir=p.side;p.move=null;endCombo()
  const created=elapsed-p.skillAt<=2
  p.shotZone=special||d>930?null:d>=arc?'arc':(d<260||oop?'paint':'mid')
  p.covering=false
  const forceDunk=special==='Meteor'||special==='Thunder'||special==='Solar'&&!doubles
  p.fieldGoalAttempts++
  if(oop||forceDunk||(d<=p.dunk&&p.y<floor-28&&!special&&!fade&&!p.clutch&&!drill?.spec.jumpers&&challenge?.goal?.shot!=='layup')){
    p.slam={x:p.x,y:p.y,t:0,duration:special?.68:.39,special,oop,tried:new Set(),pressure:paintPressure(p)}
    return
  }
  if(points===3)p.threeAttempts++
  const odds=accuracy(p),timing=releaseTiming(p)
  // Grade every release for the shooter: 1 early, 2 late, 3 good, 4 perfect.
  if(!special){
    p.grade=p.y===floor?(p.landing?2:0):timing>=perfectRelease?4:timing>=.6?3:p.v<0?1:2
    p.gradeTime=.9
  }
  let high=false,bonus=0
  if(!special&&p.clutch){
    // A perfect Supernova release cannot miss. A mistimed one is a clean, open look.
    p.clutch=0;high=true
    if(timing>=clutchRelease){special='Nova';bonus=1;p.grade=4}
  }
  const roll=special?0:Math.random()
  const offset=special?0:shotOffset(roll,odds)
  // Finish on the court side when directly under the hoop. Give even a
  // standing layup enough lift to clear the iron before it comes down.
  if(!special&&(p.target-p.x)*p.side<rimRadius+8)p.dir=-p.side
  const x=p.x+p.dir*(fade?40:60),y=p.y-148
  const T=special==='Lightning'?.5:special==='Eclipse'?.69:special?.64:Math.max(.7,.61+d*.00034)
  const rise=Math.sqrt(Math.max(0,2*(y-175)))+Math.sqrt(2*(rim-175))
  const g=Math.min(special?5450:gravity,(rise/T)**2)
  ball={x,y,vx:(p.target+p.side*offset-x)/T,vy:(rim-y)/T-g*T/2,g,p,points,bonus,high,special,fade,created,
    layup:d<260&&!special,age:0,live:true,trail:[],duration:T,grade:p.grade,
    rimHits:0,bank:false,releaseX:p.x,releaseY:p.y,
    lateContest:!high&&!special&&!jumpContest(p)&&roll<odds&&roll>odds-.32}
  owner=null;p.throwing=.3;p.fade=fade?.39:0
  beep(245,.1,490)
}

// Handles affect execution timing and control, never a random dropped input.
const handleSkill=p=>clamp((p.dribble-58)/41,0,1)
const loadedDribble=p=>p===owner&&grounded(p)&&(p.covering||p.loadTime>0)
const comboWindow=p=>p!==owner?.38:.34+.13*handleSkill(p)+(loadedDribble(p)?.16:0)
const ghosting=p=>p.power==='Ghost'&&p.burst&&elapsed-p.burst.at<1.8
const moves={
  dash: {duration:.22,speed:1040,rest:.74,label:'SPRINT'},
  cross:{duration:.25,speed:795,rest:.58,label:'CROSSOVER'},
  step: {duration:.36,speed:913,rest:.9,label:'STEP THROUGH'},
  spin: {duration:.34,speed:815,rest:1.05,label:'SPIN'}
}
function skill(p,name,dir){
  const spec=moves[name]
  if(!grounded(p)||p.slam||p.evaded||reaching(p))return
  const loaded=loadedDribble(p),ghost=p===owner&&ghosting(p)
  const touch=p===owner?handleSkill(p):0
  if(p.rest>(loaded?.19:0)&&!ghost&&name!=='cross'&&name!=='step')return
  if(name!=='dash'&&owner!==p)return
  if(owner===p&&name!=='dash')p.skillAt=elapsed
  const speed=spec.speed*(1+(loaded?.12:0)+(ghost?.16:0))
  p.move={...spec,name,dir,t:0,speed,loaded}
  p.covering=false;p.loadTime=0;p.fake=0;p.stance=false
  p.rest=ghost?0:spec.rest*(1-.23*touch)*(loaded?.83:1)
  p.moveLabel=loaded&&name==='dash'?'BURST':spec.label;p.moveTime=name==='dash'?.29:.5
  if(challenge)noteChallengeMove(p,name)
  if(controlled(p))beep(name==='step'?570:375,.13,86)
}
function biteChance(q,hesi){
  const level=oppositionLevel(q)
  const discipline=level===1?-.06:.032*level
  return (hesi?.81:.36)-discipline
}
function fake(p,hesi=false){
  if(!grounded(p)||p.fake||p.slam)return
  p.covering=false;p.fake=.36;p.move=null;p.hesi=hesi
  if(hesi){
    p.vx*=.12;p.skillAt=elapsed;p.moveLabel='HESI';p.moveTime=.43
    beep(235,.11,520,.04)
    if(challenge)noteChallengeMove(p,'hesi')
  }
  // One read per feint. A real jump shot is judged separately on release.
  if(challenge&&challenge.wave<=2)return
  for(const q of rivals(p)){
    if(!controlled(q)&&gap(q,p)<185&&grounded(q)&&!q.lock&&!q.evaded&&
      Math.random()<biteChance(q,hesi)&&jump(q)){
      q.lock=.67;q.guard=.26
    }
  }
}
function horizontal(p=human){
  const held=controllers[p.team].held
  return Number(held.has('KeyD')||held.has('ArrowRight'))-
    Number(held.has('KeyA')||held.has('ArrowLeft'))
}
function handleMove(p,letter){
  const input=controllers[p.team]
  if(elapsed-input.lastInput>comboWindow(p))input.combo=''
  input.lastInput=elapsed
  const combo=input.combo=(input.combo+letter).slice(-5)
  if(letter==='s'){
    if(p===owner)fake(p,input.held.has('ShiftLeft')||input.held.has('ShiftRight'))
    return
  }
  const dir=letter==='d'?1:-1
  if(p===owner&&(combo==='ddasd'||combo==='aadsa')){
    skill(p,'step',dir);input.combo=''
  }else if(p===owner&&(combo.endsWith('dda')||combo.endsWith('aad'))){
    skill(p,'cross',dir)
  }else if(p===owner&&input.held.has('KeyW')){
    skill(p,'spin',dir)
  }else if(combo.endsWith(letter+letter)){
    skill(p,'dash',dir)
  }
}

function control(code,p=viewer()){
  const keys=controllers[p.team].held
  keys.add(code)
  if(resetTime||p.slam||p.launch||clock<=0||drillReset||interval||p.screened||p.stunned||reaching(p))return
  if(code==='Space'||code==='ArrowUp')jump(p,true)
  if(tip)return
  if(!grounded(p)&&keys.has('KeyK')&&attackSide()!==p.side&&!p.evaded&&
     (code==='KeyK'||code==='Space'||code==='ArrowUp')){
    p.contestTime=.65;p.hands=true
  }
  const letter={KeyA:'a',KeyD:'d',KeyS:'s',ArrowLeft:'a',ArrowRight:'d',ArrowDown:'s'}[code]
  if(letter&&!(isRebound()&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))))handleMove(p,letter)
  if(code==='KeyL'||code==='KeyX'){
    if(owner?.team===p.team&&owner.recover>0){
      // Repeated defensive taps must go quiet before they count as a shot.
      owner.recover=Math.max(owner.recover,.225)
    }else if(owner===p)shoot(p)
    else if(owner?.team===p.team)orderShot(owner)
    else if(ball?.to&&ball.p.team===p.team)ball.shootOnCatch=true
    else steal(p)
  }
  if(code==='KeyK'||code==='KeyJ'){
    if(owner?.side===p.side)pass(owner,keys.has('KeyW'))
  }
  if(code==='KeyE'&&p===owner)callScreen(p)
  if(code==='KeyZ')callSuper(captain(p))
}
function userIntent(p=viewer()){
  if(p===owner&&p.ordered&&p.release===null&&jump(p))p.release=-90
  if(p===owner&&p.ordered&&p.release!==null&&p.v>=p.release)shoot(p)
  const held=controllers[p.team].held
  const defends=attackSide()!==p.side
  const shift=held.has('ShiftLeft')||held.has('ShiftRight')
  p.covering=owner===p&&shift&&grounded(p)&&!p.move&&!p.slam&&!p.launch&&!p.fake
  if(p.screened||p.stunned||reaching(p)){
    p.covering=p.stance=p.hands=false
    return p.swipeTarget?horizontal(p):0
  }
  // Carry the setup through releasing Shift so the next tap can start a move.
  if(p.covering)p.loadTime=.24
  p.settingPick=shift&&!defends&&!!owner&&owner!==p&&grounded(p)&&!p.move&&!p.evaded&&!p.pickWait
  p.stance=defends&&grounded(p)&&!p.move&&shift
  p.hands=defends&&(held.has('KeyK')||p.contestTime>0)
  return p.settingPick?0:horizontal(p)
}

function deflect(q,x,y,powered=false){
  // No ownership is awarded. Direction is independent of the blocker's team.
  rememberShot(owner||ball?.p,false)
  q.blocks++
  if(!powered)earn(q,1,'BLOCK')
  const dir=Math.random()<.5?-1:1
  ball={x:clamp(x,85,width-85),y,vx:dir*(220+Math.random()*176),vy:-190,
    g:gravity,live:false,age:0,catchAfter:.24,trail:[],blocked:true,lastTeam:1-q.team}
  owner=null;quake=.2
  announce('BLOCK!',teamColor(q),.48)
  beep(120,.2,45)
}
function rimOut(p,b=null){
  rememberShot(p,false)
  if(b){
    // Carry the actual deflection into the rebound, including long bounces.
    ball={x:b.x,y:b.y,vx:clamp(b.vx,-500,500),vy:b.vy,g:gravity,age:0,
      live:false,catchAfter:.12,lastTeam:p.team,trail:b.trail}
  }else{
    ball={x:p.target-p.side*rimRadius,y:rim-rimContact,vx:-p.side*(215+Math.random()*235),vy:-310,
      age:0,g:gravity,live:false,catchAfter:.27,lastTeam:p.team,trail:[]}
  }
  beep(170,.16,80)
}
function throughHoop(p,x=p.target){
  ball={x,y:rim,vx:0,vy:218,g:560,p,age:0,trail:[],live:false,swish:true}
}
function contest(p,a){
  if(a.t>a.duration*.8)return false
  for(const q of rivals(p)){
    if(!q.guard||q.y>=floor||a.tried.has(q)||!canContest(p,q)||gap(p,q)>100||q.y>p.y+60||q.y<p.y-120)continue
    a.tried.add(q)
    const odds=clamp(.45+(q.block-p.dunk/1.9)*.007+(p.y-q.y)*.002-(a.special?.25:0),.08,.82)
    if(Math.random()>=odds)continue
    p.slam=null;p.v=90
    deflect(q,p.x,p.y-130)
    announce('DENIED!',teamColor(q));beep(150,.18,45)
    return true
  }
  return false
}
function score(p,n,dunk=false,fade=false,oop=false,powered=false,created=false,bonus=0){
  rememberShot(p,true)
  captain(p).score+=n+bonus;p.points+=n+bonus
  p.fieldGoals++
  if(n===3)p.threes++
  if(dunk)p.dunks++
  const assisted=!!p.from&&p.hold<=3
  if(assisted)p.from.assists++
  if(!powered)rewardBasket(p,n,dunk,assisted,created)
  next=p.team===0&&!practice?1:0;resetTime=1.05
  const buzzer=clock<=0&&!practice&&!suddenDeath&&!challenge&&!drill
  let call=powered==='Nova'?'SUPERNOVA!':oop?'ALLEY-OOP!':dunk?'SLAM!':fade?'FADEAWAY!':
    ball?.rimHits>1?'RATTLES IN!':ball?.bank?'BANK!':n===3?'SPLASH!':'BUCKET!'
  if(buzzer)call=ball?.rimHits>1?'BUZZER BEATER! · RATTLES IN!':'BUZZER BEATER!'
  if(dunk)quake=.24
  announce(call+'  +'+(n+bonus),p.color,buzzer?1.3:1)
  beep(510,.28,1040)
  for(let i=0;i<46;i++)particles.push({x:p.target,y:rim,vx:Math.random()*620-310,vy:-Math.random()*450,c:i%2?p.color:'#fff494'})
  if(drill)drillBasket(p,n+bonus,{dunk,oop,assisted})
}
function advanceBall(b,dt){
  b.x+=b.vx*dt;b.y+=dt*(b.vy+b.g*dt/2);b.vy+=b.g*dt
}
function hitIron(b){
  // In side view each lip of the hoop is a small circle. Project the ball
  // out of contact, then damp the normal and tangential speeds separately.
  const center=b.p.target+(b.x<b.p.target?-rimRadius:rimRadius)
  const dx=b.x-center,dy=b.y-rim,len=Math.hypot(dx,dy)
  if(!len||len>=rimContact)return
  const nx=dx/len,ny=dy/len,inward=b.vx*nx+b.vy*ny
  b.x=center+nx*rimContact;b.y=rim+ny*rimContact
  if(inward>=0)return
  const rolling=inward> -55
  let tangent=(b.vy*nx-b.vx*ny)*(rolling?.998:.73)
  if(rolling&&Math.abs(tangent)<45)tangent=45*(Math.sign(tangent+nx*65)||-b.p.side)
  const recoil=rolling?0:-.49*inward
  b.vx=recoil*nx-tangent*ny
  b.vy=recoil*ny+tangent*nx
  b.g=gravity
  if(!rolling||!b.rimHits){b.rimHits++;b.rimAt=b.age}
}
function shotFlight(b,dt){
  const p=b.p
  if(b.lateContest&&b.age<.14&&jumpContest(p,b.releaseX,b.releaseY)){
    b.lateContest=false
    b.vx=(p.target-p.side*56-b.x)/(b.duration-b.age)
    announce('CONTESTED!',teamColor(rivals(p)[0]),.4)
  }
  // Only the rising release can be swatted. A descending shot or a ball
  // rattling on the rim stays live for the shooter, including at the buzzer.
  if(!b.high&&b.vy<0&&!b.rimHits&&!b.bank&&(!b.special||b.special==='Flare'||b.special==='Solar')){
    const q=rivals(p).find(d=>d.guard&&!grounded(d)&&canContest(p,d,b.releaseX)&&
      gap(d,b)<74&&b.y>d.y-190&&b.y<d.y-78)
    if(q){deflect(q,b.x,b.y);return}
  }
  // Substep only at the basket so a fast ball cannot skip over a lip.
  const steps=Math.abs(b.x-p.target)<145&&b.y>rim-175?4:1
  for(let i=0;i<steps;i++){
    const old=b.y
    advanceBall(b,dt/steps)
    if(!b.special&&(b.vy>=0||b.rimHits)){
      const board=78-ballRadius
      if((b.x-p.target)*p.side>=board&&b.vx*p.side>0&&b.y>=rim-136&&b.y<rim-rimContact){
        b.x=p.target+p.side*board;b.vx*=-.66;b.vy*=.88;b.bank=true;b.g=gravity
      }
      if(Math.abs(b.y-rim)<=rimContact){
        const hits=b.rimHits
        hitIron(b)
        if(hits!==b.rimHits&&sealed(p))return
      }
    }
    if(old<rim&&b.y>=rim){
      if(sealed(p))return
      const x=b.x-b.vx*dt/steps*(b.y-rim)/(b.y-old)
      if(Math.abs(x-p.target)<=rimRadius-rimContact){
        score(p,b.points,false,b.fade,false,b.special,b.created,b.bonus)
        throughHoop(p,b.special?p.target:x)
      }else rimOut(p,b)
      return
    }
    if(b.rimHits&&Math.abs(b.x-p.target)>110||b.rimHits>6||b.age>b.duration+2){
      rimOut(p,b)
      return
    }
  }
}
function flight(dt){
  const b=ball
  b.age+=dt;b.trail.unshift([b.x,b.y]);b.trail.length=Math.min(b.trail.length,b.special?21:7)
  if(b.to){passFlight(b,dt);return}
  if(b.live){shotFlight(b,dt);return}
  advanceBall(b,dt)
  if(b.swish)b.x=mix(b.x,b.p.target,Math.min(1,dt*15))
  for(const leader of [human,cpu]){
    if(leader.armed&&activate(leader.armed))return
  }
  if(b.x<80||b.x>width-80){b.x=clamp(b.x,80,width-80);b.vx*=-.66}
  if(b.y>=floor-20){
    b.y=floor-20;b.vy*=-.58;b.vx*=.82
    if(b.vy< -50)beep(110,.08,45)
  }
  if(resetTime||b.age<b.catchAfter)return
  const eligible=players.filter(p=>!p.pinned&&!p.stunned&&!reaching(p)&&b.y>p.y-178&&b.y<p.y+15&&gap(p,b)<76)
  if(!eligible.length)return
  const nearest=Math.min(...eligible.map(p=>gap(p,b)))
  const tied=eligible.filter(p=>gap(p,b)<=nearest+6)
  const winner=tied[Math.floor(Math.random()*tied.length)]
  recoverBall(winner)
  announce('REBOUND',teamColor(winner),.38)
}

function boxOut(dt){
  for(const p of players){p.pinned=false;p.boxing=false;p.push=0}
  if(!isRebound())return
  for(const p of players){
    if(!p.stance||!grounded(p)||p.pinned)continue
    const q=rivals(p).filter(q=>!q.pinned&&!q.boxing&&grounded(q)&&gap(p,q)<=125)
      .sort((a,b)=>gap(p,a)-gap(p,b))[0]
    if(!q)continue
    p.boxing=true;q.pinned=true
    q.move=null;q.vx=0
    const dir=controlled(p)?horizontal(p):0
    p.dir=Math.sign(p.x-q.x)||-dir||p.side
    if(dir&&dir===-p.dir){
      const displacement=dir*225*dt
      const before=q.x
      q.x=inBounds(q.x+displacement)
      p.push=dir
      p.vx=(q.x-before)/dt
    }
  }
}

function drive(p,dir,dt){
  if(p.pinned||p.screened||p.settingPick&&grounded(p)){p.vx=0;p.run=0;return}
  const move=p.move
  if(p.stunned){p.vx=0}
  else if(move){
    move.t+=dt
    dir=move.dir
    p.vx=dir*move.speed*(p.chilled?.45:1)*(.7+.48*Math.sin(Math.PI*move.t/move.duration))
  }else if(!p.push){
    const scale=p.boxing?.28:p.stance?.45:p.hands?.67:p.fake?.26:p.covering?.48:controlled(p)?1:Math.min(1,.88+.027*oppositionLevel(p))
    const cutting=doubles&&!controlled(p)&&p!==owner&&players.some(q=>
      q!==p && gap(p,q)<152 && dir*(p.aim-q.x)>120)
    const speed=p.speed*scale*(p.chilled?.4:1)*(cutting?1.42:1)
    const accel=grounded(p)?4900:3150
    p.vx+=clamp(dir*speed-p.vx,-accel*dt,accel*dt)
  }
  let dest=inBounds(p.x+p.vx*dt)
  if(p.stance&&owner&&owner.side!==p.side&&!owner.move&&
    Math.abs(owner.x-dest)<103&&Math.abs(owner.x-dest)<gap(owner,p)){
    dest=p.x;p.vx=0
  }
  if(p===owner){
    for(const q of rivals(p)){
      if(!q.stance||q.evaded||!grounded(q))continue
      const toward=Math.sign(q.x-p.x)||p.side
      if((dest-p.x)*toward<=0||Math.abs(dest-q.x)>=103)continue
      if(move){
        p.skillAt=elapsed
        q.evaded=.44+.15*handleSkill(p)+(move.loaded?.07:0);q.stance=false;q.lock=.4
        if(controlled(q)||controlled(p))beep(260,.13,460)
      }else{
        dest=p.x;p.vx=0;p.blocked+=dt;q.posture=.14
      }
    }
  }
  if(move&&move.t>=move.duration){
    if(p===owner)p.slipTime=.025+.115*handleSkill(p)+(move.loaded?.05:0)
    p.move=null
    p.vx*=.3
  }
  const travel=dest-p.x
  p.x=dest;p.run=travel/dt
  p.stride+=travel*.038*p.dir
  p.bounce+=dt*(8+2*handleSkill(p)+Math.abs(p.run)*.009)
  if(Math.abs(travel)>.1||!dir)p.blocked=0
  if(!p.passPose&&!p.throwing&&!p.fade&&!p.boxing){
    p.dir=p===owner?p.side:Math.sign((owner||ball).x-p.x)||p.side
  }
  const wasAir=p.y<floor
  p.v+=gravity*dt
  p.y=Math.min(floor,p.y+p.v*dt)
  if(p.y===floor){
    if(wasAir)landed(p)
    if(p.mustShoot&&p===owner&&clock>0)shoot(p)
    p.v=0
  }
}

function animatePlayer(p,dir,dt){
  for(const k of ['shield','protected','chilled','clutch','gradeTime','loadTime','slipTime','rest','stunned','screened','switchTime','pickWait','jumpWait','followWindow','contestTime','guard','lock','reach','stealWait','fake','throwing','passPose','catchPose','evaded','posture','landing','fade','moveTime','call','callWait','recover']){
    p[k]=p[k]>dt+1e-9?p[k]-dt:0
  }
  if(p.leaps===1&&grounded(p)&&!p.followWindow)p.leaps=0
  if(p.jumpQueued&&!p.jumpWait){
    p.jumpQueued=false
    const launched=controlled(p)&&clock>0&&jump(p)
    if(launched&&controllers[p.team].held.has('KeyK')&&attackSide()!==p.side){
      p.contestTime=.65;p.hands=true
    }
  }
  if(owner===p)p.hold+=dt
  p.coverPose+=clamp(Number(p.covering)-p.coverPose,-dt*12,dt*12)
  p.plant+=clamp(Number(p.stance||p.settingPick)-p.plant,-dt*8,dt*8)
  p.raised+=clamp(Number(!!(p.hands||p.guard))-p.raised,-dt*10,dt*10)
  if(p.launch){aerialMove(p,dt);return}
  if(p.slam){
    const a=p.slam,t=Math.min(1,(a.t+=dt)/a.duration)
    p.x=mix(a.x,p.target-p.side*55,t)
    p.y=mix(a.y,rim+151,t)-Math.sin(t*Math.PI)*(a.special?146:65)
    a.pressure=Math.max(a.pressure,paintPressure(p))
    if(contest(p,a))return
    if(t===1){
      p.slam=null;p.v=0;p.throwing=.3
      owner=null
      if(sealed(p))return
      const cleanFinish=a.special==='Meteor'||a.special==='Solar'&&!doubles
      if(!cleanFinish&&Math.random()>=dunkChance(p,a.pressure,a.special)){
        announce('CONTESTED!',teamColor(rivals(p)[0]))
        rimOut(p)
      }else{
        score(p,2,true,false,a.oop,a.special)
        throughHoop(p)
      }
    }
    return
  }
  drive(p,dir,dt)
}
function tick(dt){
  if(mode!=='play')return
  quake=Math.max(0,quake-dt)
  if(challenge){tickChallenge(dt);return}
  if(drill){tickDrill(dt);return}
  if(interval){
    interval=Math.max(0,interval-dt)
    if(!interval){
      if(doubles&&onHalftime)onHalftime()
      else secondHalf()
    }
    return
  }
  elapsed+=dt
  if(banner)banner.age+=dt
  for(const a of particles){a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=920*dt}
  if(resetTime||drillReset){
    if(ball)flight(dt)
    if(resetTime)resetTime=Math.max(0,resetTime-dt)
    if(drillReset)drillReset=Math.max(0,drillReset-dt)
    if(!resetTime&&!drillReset){setup(practice?0:next,!practice);particles=[]}
    return
  }
  if(suddenDeath&&human.score!==cpu.score){finishMatch();return}
  if(clock<=0&&!ball?.live&&!owner?.slam&&!owner?.launch&&!ball?.solar){finishPeriod();return}
  if(tip)jumpBall(dt)
  else if(!practice&&!suddenDeath)clock=Math.max(0,clock-dt)
  if(!practice&&!online)autoSuper(1)
  const directions=players.map(p=>tip||!clock?0:controlled(p)?userIntent(p):ai(p,dt))
  boxOut(dt)
  if(owner&&doubles)resolveScreen(owner)
  players.forEach((p,i)=>animatePlayer(p,directions[i],dt))
  for(const p of players)if(p.swipeTarget)resolveSwipe(p)
  if(ball&&!tip)flight(dt)
}
