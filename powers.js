'use strict'

// The captain holds the meter. Partners contribute and can spend it, on either side of halftime.
const chargeMax=10, superLimit=2
const supers=p=>captain(p)
const superReady=p=>supers(p).uses>0&&supers(p).charge===chargeMax

function earn(p,amount,reason){
  const m=supers(p)
  if(!m.uses||superReady(p))return
  const before=m.charge
  m.charge=Math.min(chargeMax,before+amount)
  m.gain={amount:m.charge-before,reason,at:elapsed}
  if(superReady(p))beep(730,.31,1320,.05)
}
function rewardBasket(p,n,dunk,assisted,created){
  const stolen=supers(p).transition
  const gain=n===3?(created?3:2):dunk?2:1
  const reason=stolen?'FAST BREAK':assisted?'ASSIST':created&&n===3?'COMBO 3':dunk?'DUNK':n===3?'THREE':'BUCKET'
  earn(p,gain+Number(assisted)+Number(stolen),reason)
}

// Each ability has a context, so an invalid Z press never costs charge.
const powers={
  Lightning:{name:'Lightning',icon:'bolt',role:'Shoot',hint:'Move up from the baseline',
    when:'Shoot from your own three-point line or closer. Wait for any rim shield to expire.',
    desc:'Shoot from deep, even through a defender’s hands. Only Rim Lock can stop it.',
    ready:p=>p===owner&&distance(p)<=865,
    cast:p=>shoot(p,'Lightning')},
  Meteor:{name:'Meteor Jam',icon:'meteor',role:'Drive',hint:'Cross midcourt with the ball',
    when:'Carry the ball over halfway and attack just after the defender jumps.',
    desc:'Launch a flaming dunk from the attacking half. Only a timed swat or rim shield can stop it.',
    ready:p=>p===owner&&distance(p)<=mid-hoop,
    cast:p=>shoot(p,'Meteor')},
  Flash:{name:'Flash Swipe',icon:'dash',role:'Steal',hint:'Close in on an exposed dribble',
    when:'Get within a few steps of a grounded handler. Wait for their sprint or fake to end.',
    desc:'Dash to a nearby dribbler and strip the ball. A sprint, fake or jump beats it.',
    ready:p=>owner&&p.team!==owner.team&&grounded(p)&&grounded(owner)&&!owner.move&&
      !owner.fake&&!owner.slam&&!owner.launch&&!owner.protected&&!ghosting(owner)&&owner.hold>.28&&gap(p,owner)<330,
    cast:p=>{
      const dir=Math.sign(owner.x-p.x)||p.side
      p.burst.from=p.x;p.x=inBounds(owner.x-dir*56)
      p.swipeDir=dir;p.reach=.26
      recoverBall(p,true,true)
      p.rest=0
    }},
  Quake:{name:'Rim Lock',icon:'shield',role:'Defend',hint:'Use on defense',
    when:'Activate on defense as a shot goes up or a dunk starts. Save it for a charged rival.',
    desc:'Seal your hoop for 4 seconds. The next shot or dunk to reach the rim bounces out, even a super.',
    ready:p=>!p.shield&&(owner&&p.team!==owner.team||ball&&(ball.live||ball.to)&&ball.p.team!==p.team),
    cast:p=>{p.shield=4}},
  Solar:{name:'Solar Link',icon:'sun',role:'Create',hint:'Get into scoring range',
    when:'With the ball, wait for your partner to cross near halfway. Solo, cross halfway first.',
    desc:'Send an unpickable pass for a pinpoint finish. Solo, throw a self-lob and dunk.',
    ready:p=>owner===p&&(doubles?distance(mate(p))<805:distance(p)<605),
    cast:p=>{
      if(!doubles){shoot(p,'Solar');return}
      pass(p,true)
      ball.solar=true;ball.shootOnCatch=true;ball.duration*=.74
    }},
  Eclipse:{name:'Skywalk',icon:'orbit',role:'Float',hint:'Cross midcourt with the ball',
    when:'Dribble into the attacking half. Use it over a crowded lane or a late block.',
    desc:'Soar over traffic and drop in a two-point sky hook, above the reach of normal blocks.',
    ready:p=>p===owner&&distance(p)<=mid-hoop,
    cast:p=>launchAerial(p,145,255,.52)},
  Blizzard:{name:'Blizzard',icon:'frost',role:'Control',hint:'Use while dribbling',
    when:'Activate on the dribble. Drive through pressure or pull up before the frost fades.',
    desc:'Slow defenders and shield your dribble for 4 seconds. Take a more accurate shot.',
    ready:p=>p===owner&&!p.protected,
    cast:p=>{
      for(const q of rivals(p)){q.chilled=4;q.move=null}
      p.protected=4
    }},
  Flare:{name:'Ruby Step',icon:'step',role:'Step back',hint:'Take the ball inside the arc',
    when:'Start inside the arc. Bait a close defender into moving toward the basket first.',
    desc:'Leap backward from inside the arc for a three. A defender can still block the release.',
    ready:p=>p===owner&&distance(p)<arc,
    cast:p=>launchAerial(p,arc+46,165,.4)},
  Tempest:{name:'Tempest',icon:'wind',role:'Intercept',hint:'Catch a pass or normal shot in flight',
    when:'On defense, wait for a normal pass or shot to leave the opponent’s hand.',
    desc:'Pull an opposing pass or jumper into your hands. Cannot catch dunks or super shots.',
    ready:p=>ball&&(ball.to||ball.live&&!ball.rimHits&&!ball.bank)&&ball.p.team!==p.team&&!ball.special&&!ball.solar&&ball.age>.055,
    cast:p=>{
      p.burst.from=ball.x;p.burst.y=ball.y
      if(ball.to)recoverBall(p,true,true)
      else{p.blocks++;receive(p);p.move=null;p.recover=recoveryTime}
    }},
  Ghost:{name:'Ghost Step',icon:'handles',role:'Dribble',hint:'Dribble outside the paint',
    when:'Use on the ground outside the paint as a defender closes in. Chain another move or pull up.',
    desc:'Burst through a triple crossover. For 1.8s you can chain moves without cooldown and resist every steal.',
    ready:p=>p===owner&&grounded(p)&&distance(p)>=260&&!ghosting(p),
    cast:p=>{
      p.burst.from=p.x;p.burst.y=p.y-80
      p.rest=p.fake=p.loadTime=0;p.covering=false
      p.move={name:'ghost',dir:p.side,t:0,duration:.43,speed:820}
      p.skillAt=elapsed;p.moveLabel='GHOST STEP';p.moveTime=.5
      for(const q of rivals(p)){
        const ahead=(q.x-p.x)*p.side
        if(ahead< -52||ahead>310||!grounded(q))continue
        q.evaded=.76;q.lock=.56;q.stance=false;q.swipeTarget=null
      }
    }},
  Nova:{name:'Supernova',icon:'nova',role:'Clutch',hint:'Get inside your shooting range',
    when:'Plant your feet inside your range, rise over the defense and release at the very top.',
    desc:'For 5 seconds your jumper clears every block and contest. A perfect release cannot miss and scores +1.',
    ready:p=>p===owner&&grounded(p)&&!p.clutch&&distance(p)<=arc+150,
    cast:p=>{p.clutch=5;p.fake=0;p.covering=false}},
  Thunder:{name:'Gravity',icon:'gravity',role:'Rebound',hint:'Use as a shot flies or comes loose',
    when:'Arm while the ball is in flight or trigger on a loose rebound. Get close for a putback.',
    desc:'Pull in a loose ball and dunk close offensive boards. Arm during a shot and spend only on a miss.',
    ready:p=>isRebound()&&!ball.swish&&!ball.live,
    cast:p=>{
      const x=ball.x,putback=ball.lastTeam===p.team&&Math.abs(p.target-x)<410
      p.burst.from=x;p.burst.y=ball.y
      recoverBall(p,false,true)
      p.release=null;p.putback=false
      if(putback)shoot(p,'Thunder')
      else{p.x=inBounds(x);p.protected=2}
    }}
}

function usablePower(p){
  return p&&!p.stunned&&!p.screened&&!p.slam&&!p.launch&&!p.evaded&&powers[p.power].ready(p)
}
function availablePower(team){
  if(owner?.team===team)return usablePower(owner)?owner:null
  const active=activePlayer(team)
  return usablePower(active)?active:players.find(p=>p.team===team&&usablePower(p))
}
function activate(p){
  if(!superReady(p)||!usablePower(p)||resetTime||tip||interval||clock<=0)return false
  const m=supers(p),power=powers[p.power]
  m.uses--;m.charge=0;m.gain=null;m.armed=null
  p.burst={at:elapsed,x:p.x,y:p.y}
  power.cast(p)
  announce(power.name.toUpperCase()+'!',p.color,.76)
  beep(120,.48,1020)
  return true
}
const defensivePower=p=>['Flash','Quake','Tempest'].includes(p.power)
function gravityOption(leader=human){
  return ball?.live&&players.find(p=>p.team===leader.team&&p.power==='Thunder'&&!p.stunned)
}
function superHint(leader=human){
  if(leader.armed)return 'GRAVITY ARMED'
  if(gravityOption(leader))return 'Z   ATLAS  /  ARM GRAVITY'
  const team=players.filter(p=>p.team===leader.team)
  if(owner?.team===leader.team){
    if(owner.power==='Solar'&&doubles)return 'GET '+mate(owner).name.toUpperCase()+' INTO RANGE'
    if(!defensivePower(owner))return powers[owner.power].hint.toUpperCase()
    const target=mate(owner)
    if(target&&!defensivePower(target)&&target.power!=='Thunder')return 'K   GET THE BALL TO '+target.name.toUpperCase()
    return 'USE '+powers[owner.power].name.toUpperCase()+' ON DEFENSE'
  }
  const guard=team.find(defensivePower)
  if(guard)return powers[guard.power].hint.toUpperCase()
  if(team.some(p=>p.power==='Thunder'))return 'ARM GRAVITY DURING A SHOT'
  return 'USE ON OFFENSE'
}
function callSuper(leader=human){
  if(!leader.uses)return announce('NO SUPERS LEFT',teamColor(leader),.5)
  if(!superReady(leader))return announce('CHARGE  '+leader.charge+' / '+chargeMax,teamColor(leader),.52)
  const p=availablePower(leader.team)
  if(p){activate(p);return}
  const atlas=gravityOption(leader)
  if(atlas){
    leader.armed=atlas
    announce('GRAVITY ARMED',atlas.color,.55)
    return
  }
  announce(superHint(leader),teamColor(leader),.62)
}
function autoSuper(team){
  const leader=players[team]
  if(!superReady(leader)||tip||interval||!clock||resetTime)return
  const p=availablePower(team)
  if(!p)return
  if(p===owner){
    if(p.hold<.36&&clock>1)return
    if(p.power==='Blizzard'&&distance(p)>800)return
    if(p.power==='Ghost'&&!rivals(p).some(q=>gap(p,q)<286))return
    if(p.power==='Lightning'&&distance(p)<arc&&clock>3&&p.hold<1)return
    if(p.power==='Nova'&&distance(p)>arc+70&&clock>2.5)return
  }else if(p.power==='Quake'){
    if(!(ball?.live&&ball.age>.15||owner?.slam?.t>.1))return
  }else if(p.power==='Tempest'&&ball.age<.18)return
  else if(p.power==='Flash'&&owner.hold<.6)return
  else if(p.power==='Thunder'&&ball.age<.16)return
  activate(p)
}
function launchAerial(p,range,height,duration){
  p.launch={from:p.x,to:p.target-range*p.side,y:p.y,height,duration,t:0}
  p.move=null;p.fake=0;p.v=p.vx=0;p.mustShoot=false;p.release=null
}
function aerialMove(p,dt){
  const a=p.launch,t=Math.min(1,(a.t+=dt)/a.duration)
  p.x=mix(a.from,a.to,t*t*(3-2*t))
  p.y=mix(a.y,floor-a.height,Math.sin(t*Math.PI/2))
  p.dir=p.side
  if(t===1){
    p.launch=null
    shoot(p,p.power)
    if(p.power==='Flare')p.fade=.36
  }
}
function sealed(p){
  const keeper=rivals(p).find(q=>q.shield>0)
  if(!keeper)return false
  keeper.shield=0
  deflect(keeper,p.target,rim-20,true)
  announce('RIM LOCK!',keeper.color,.65)
  return true
}
