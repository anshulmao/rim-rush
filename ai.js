'use strict'

// In side view the passing lane is a line. A receiver with lots of
// room can still need a lob if a defender is between the two players.
function inLane(p,to,q){
  return q.x>Math.min(p.x,to.x)+34 && q.x<Math.max(p.x,to.x)-34
}
function passingOption(p,to){
  const defenders=rivals(p)
  const free=Math.min(...defenders.map(q=>gap(to,q)))
  const lane=defenders.some(q=>inLane(p,to,q))
  return {free,lane,open:free>155&&gap(p,to)>200}
}
function spaceTarget(p,handler){
  const defenders=rivals(p)
  const candidates=[140,250,380,510,670,810,970,1110,1230,1340,
    handler.x+330*p.side,handler.x-350*p.side,p.x]
  let best=-Infinity,choice=p.x
  for(let x of candidates){
    x=inBounds(x)
    const separation=Math.abs(x-handler.x)
    const free=Math.min(...defenders.map(q=>Math.abs(x-q.x)))
    const range=Math.abs(x-p.target)
    const lane=defenders.some(q=>inLane(handler,{x},q))
    const distancePenalty=Math.max(0,separation-570)*.53
    const rimBonus=range<p.dunk?52:range>=arc&&range<arc+160?36:0
    const score=Math.min(free,270)+Math.min(separation,350)*.42
      -Math.max(0,280-separation)*3.4-Math.max(0,165-free)*1.15
      -Math.abs(x-p.x)*.14-distancePenalty-Math.max(0,range-750)*.35
      +(x-handler.x)*p.side*.095+rimBonus-(lane?70:0)
    if(score>best){best=score;choice=x}
  }
  return choice
}

// Track a defender, not a fixed spot in front of the dribbler. The screener
// has to get there on foot, stop and make contact before anyone is impeded.
function clearScreen(p,keepRoll=false){
  p.pick=null
  p.settingPick=p.seekingPick=false
  if(!keepRoll)p.rolling=false
}
function primaryGuard(handler){
  const defenders=rivals(handler)
  const nearest=defenders.sort((a,b)=>gap(a,handler)-gap(b,handler))[0]
  const assigned=defenders.find(d=>d.mark===handler&&!d.evaded)
  return assigned&&gap(assigned,handler)<=gap(nearest,handler)+125?assigned:nearest
}
function callScreen(handler,automatic=false){
  if(!doubles||handler!==owner||tip||resetTime||handler.slam||handler.launch)return false
  const p=mate(handler)
  if(controlled(p)||p.pick||p.stunned||p.evaded||p.pickWait||automatic&&p.rolling)return false
  const mark=primaryGuard(handler)
  p.pick={mark,until:elapsed+3.2,release:0}
  p.seekingPick=true
  p.rolling=false;p.think=p.call=p.routeTime=0
  p.route=null;p.aim=p.x
  if(!automatic)beep(485,.13,860,.042)
  return true
}
function screenTarget(p,handler){
  const pick=p.pick
  if(pick.release){
    if(elapsed<pick.release)return p.x
    clearScreen(p)
    p.rolling=true
    return calledTarget(p,handler,'cut')
  }
  if(elapsed>pick.until||handler.slam||handler.launch){
    clearScreen(p)
    p.pickWait=.75
    return spaceTarget(p,handler)
  }
  if(p.settingPick)return p.x
  const mark=pick.mark=primaryGuard(handler)
  const x=inBounds(mark.x+handler.side*91)
  if(grounded(p)&&Math.abs(p.x-x)<14){
    p.move=null;p.vx=0;p.seekingPick=false;p.settingPick=true
    pick.until=Math.min(pick.until,elapsed+1.3)
    return p.x
  }
  if(grounded(p)&&!p.move&&!p.rest&&Math.abs(p.x-x)>320)skill(p,'dash',Math.sign(x-p.x))
  return x
}
function resolveScreen(handler){
  const p=mate(handler)
  if(!p.settingPick||p.pick?.release||p.pickWait||!grounded(p)||handler.slam||handler.launch)return
  const mark=p.pick?.mark||primaryGuard(handler)
  if(!grounded(mark)||mark.evaded||mark.move||gap(mark,p)>106||gap(mark,handler)>250)return
  mark.screened=mark.evaded=.7
  mark.stance=mark.hands=false
  mark.guard=mark.reach=mark.contestTime=mark.vx=0
  p.pickWait=2.35
  if(p.pick)p.pick.release=elapsed+.41
  // The second defender takes the ball. The first picks up the roller on recovery.
  const help=mate(mark)
  mark.mark=p;help.mark=handler
  mark.switchTime=help.switchTime=1.35
  help.think=[.32,.46,.35,.29,.23,.16,.09][oppositionLevel(help)]
  help.aim=help.x
  announce('SCREEN!',teamColor(p),.47)
  beep(125,.14,65)
}
function calledTarget(p,q,play){
  const at=d=>inBounds(p.target-p.side*d)
  if(play==='three'){
    // Slide farther outside when the handler also occupies the arc.
    const wing=arc+35
    return at(Math.abs(distance(q)-wing)<145?distance(q)+215:wing)
  }
  if(play==='screen'&&!p.rolling&&distance(q)>220){
    if(callScreen(q,true))return screenTarget(p,q)
    return spaceTarget(p,q)
  }
  p.settingPick=false
  if(distance(q)<190)return at(arc+32)
  if(distance(p)>560&&!p.move&&!p.rest&&grounded(p))skill(p,'dash',p.side)
  return at(90)
}
function getOpen(p,q){
  p.stance=p.hands=false
  if(p.pick)return screenTarget(p,q)
  if(p.rolling)return calledTarget(p,q,'cut')
  const {free,lane,open}=passingOption(q,p)
  if(controlled(q)&&open&&!p.callWait&&grounded(p)&&!p.move&&distance(p)<1130){
    p.call=1.15;p.callWait=2.6
    beep(590,.105,780,.025)
  }
  if(!open)p.call=0
  const play=playCall[p.team]
  if(play!=='auto')return calledTarget(p,q,play)
  if(q.power==='Solar'&&superReady(q)&&distance(p)>arc+54)return p.target-p.side*(arc+35)
  // A trailing outlet cuts to the rim when the user's drive stalls.
  // Follow through the traffic rather than changing course mid-cut.
  if(p.routeTime>elapsed)return p.route
  if(controlled(q)&&q.blocked>.23&&q.hold>.9&&(q.x-p.x)*q.side>195&&
    distance(q)>331&&!p.rest&&grounded(p)){
    p.route=inBounds(q.x+q.side*Math.min(535,distance(q)-56))
    p.routeAge=0
    p.routeTime=elapsed+Math.min(1.9,Math.abs(p.route-p.x)/380-.25)
    skill(p,'dash',q.side)
    return p.route
  }
  const sign=Math.sign(p.x-q.x)||q.side
  const closing=q.vx*sign>140
  if(p.move)return p.route??p.x
  // Follow a break into a useful outlet position. Being unmarked back
  // at our own hoop isn't a reason to stop running with the play.
  const trailing=(q.x-p.x)*q.side
  if(trailing>465&&free>165&&distance(q)<arc&&q.vx*q.side>0){
    const outlet=inBounds(q.x-q.side*390)
    const clear=rivals(p).every(d=>Math.abs(outlet-d.x)>155)
    if(clear||trailing>750){
      p.route=outlet;p.routeAge=0
      if(trailing>750&&grounded(p)&&!p.rest)skill(p,'dash',q.side)
      return p.route
    }
  }
  if(closing&&gap(p,q)<263 && !p.rest && grounded(p)){
    // Sprint to a wing if there's room. Otherwise cut behind the drive
    // immediately so two players don't run shoulder to shoulder.
    const wing=inBounds(p.x+sign*310)
    const room=Math.abs(wing-p.x)>272&&rivals(p).every(d=>gap(d,p)>350)
    const dir=room?sign:-sign
    p.route=inBounds(q.x+dir*390)
    p.routeAge=0
    skill(p,'dash',dir)
  }else if(open&&gap(p,q)<490&&(!lane||p.routeAge<1.3)){
    p.route=p.x
  }else if(p.route===null||p.routeAge>1.1||Math.abs(q.x-p.route)<215||
      (free<125&&Math.abs(p.x-p.route)<65&&p.routeAge>.28)){
    p.route=spaceTarget(p,q)
    p.routeAge=0
  }
  return p.route
}
// Recent shots carry more weight. A make is a stronger signal than a miss.
// Keep this read through halftime, including when the baskets swap.
let tendency=0, adjustment=''
function resetScouting(){
  tendency=0
  adjustment=''
}
function rememberShot(shooter,made){
  if(!shooter?.shotZone||shooter.team!==0||practice||online||roundLevel===1)return
  const zone=shooter.shotZone
  shooter.shotZone=null
  const direction=zone==='arc'?1:zone==='paint'?-1:0
  tendency=tendency*.76+direction*(made?1:.43)
  const threshold=[2.94,Infinity,2.5,2.05,1.6,1.3,.97][roundLevel]
  if(Math.abs(tendency)>=threshold)adjustment=tendency>0?'arc':'paint'
  else if(Math.abs(tendency)<threshold*.53)adjustment=''
}
function defenseRead(){
  if(adjustment==='arc')return 'CPU • GUARDING THE ARC'
  if(adjustment==='paint')return 'CPU • PACKING THE PAINT'
  return ''
}

// Keep one on-ball assignment through a drive. Switch only when the
// other defender is substantially closer, not every time bodies cross.
function coverage(p,q){
  if(!doubles)return true
  const partner=mate(p)
  if(p.mark===null||!p.switchTime&&p.mark===q&&!partner.evaded&&gap(p,q)>gap(partner,q)+235){
    const nearer=gap(p,q)<gap(partner,q)?p:partner
    nearer.mark=q;mate(nearer).mark=mate(q)
  }
  return p.mark===q
}
function guardTarget(p,q){
  const onBall=coverage(p,q)
  const plan=practice?'full':coveragePlan[p.team]
  const read=p.team===1&&!online&&!practice?adjustment:''
  const level=oppositionLevel(p)
  const elite=level>=5,legend=level===6
  const chaseArc=read==='arc'
  const pack=read==='paint'
  const tight=(chaseArc||legend&&q.three>=80)&&distance(q)>arc-55
  const pickup=plan==='back'?375:plan==='half'?width/2-hoop:Infinity
  const line=chaseArc?Math.max(pickup,arc+325):pickup
  // Sprint to recover a switch or close the gap on a known shooter.
  if(elite&&onBall&&grounded(p)&&!p.rest&&!p.move&&gap(p,q)>(legend?335:405)&&
      (p.switchTime||distance(q)<line&&(tight||p.side*(q.x-p.x)<0))){
    skill(p,'dash',Math.sign(q.x-p.x))
  }
  if(!p.switchTime&&distance(q)>line&&gap(p,q)>155){
    p.hands=p.stance=false
    let depth=plan==='half'?(onBall?535:290):(onBall?265:95)
    if(chaseArc)depth=onBall?arc+185:arc+12
    if(pack)depth=onBall?300:85
    return q.target-q.side*depth
  }
  if(!onBall){
    p.hands=p.stance=false
    if(elite){
      const outlet=p.mark
      const lane=(outlet.x-q.x)*q.side
      const beat=(q.x-mate(p).x)*q.side>20||mate(p).evaded
      if((beat||pack)&&distance(q)<390){
        p.hands=gap(p,q)<183
        return inBounds(q.x+q.side*110)
      }
      if(Math.abs(lane)>255&&distance(outlet)<690){
        p.hands=gap(p,outlet)<147
        return inBounds(outlet.x+q.side*(lane>0?-1:1)*(legend?89:113))
      }
    }
    if(pack&&distance(q)<650){
      p.hands=gap(p,q)<230
      return q.target-q.side*68
    }
    if(chaseArc&&distance(p.mark)>arc-50&&distance(p.mark)<arc+220){
      p.hands=gap(p,p.mark)<150
      return inBounds(p.mark.x+q.side*92)
    }
    if(!practice&&plan==='full'&&distance(q)>450)
      return inBounds(p.mark.x+q.side*116)
    // Play help on the basket side of the receiver. Leave a real window
    // to pass, then close out on the catch.
    const ahead=(p.mark.x-q.x)*q.side
    // If the outlet is behind the dribbler, cover the paint instead of
    // running straight through both guards to follow the outlet.
    if(ahead<115 && distance(q)>412)return inBounds(q.x+q.side*415)
    const behind=inBounds(p.mark.x-q.side*193)
    const outside=inBounds(p.mark.x+q.side*188)
    if(ahead>=115&&Math.abs(outside-p.mark.x)>=158)return outside
    if(ahead>505)return behind
    if(ahead>0)return inBounds(q.x-q.side*285)
    return inBounds(Math.abs(behind-q.x)>300?behind:q.x-q.side*350)
  }
  const d=gap(p,q)
  const goalSide=(p.x-q.x)*q.side>0
  const driving=q.vx*q.side>50
  if(pack&&distance(q)>340&&goalSide&&d>168){
    p.hands=p.stance=false
    return q.target-q.side*220
  }
  p.stance=grounded(p)&&!p.evaded&&!p.move&&goalSide&&d<167&&
    (pack||driving||practice||q.blocked>0||distance(q)<350||level>=3)
  p.hands=d<176&&!p.evaded&&(q.y<floor-25||q.hold>.85-.12*level||tight||pack||practice||distance(q)<260)
  if(!p.evaded&&!p.lock&&!practice){
    const closeout=tight?184:elite?174:153
    const shot=q.slam||q.y<floor-(tight?26:elite?33:47)
    if(d<closeout&&shot&&grounded(p)&&Math.random()<Math.min(.97,.36+.115*level)&&jump(p)){
      // Use the same two counters as a human. Challenge a jumper with hands
      // up or go for a swat at the basket. Neither action guarantees a stop.
      if(elite&&!q.slam&&distance(q)>250&&Math.random()<(legend?.77:.33)){
        p.contestTime=.65;p.hands=true
      }else p.guard=.46
      p.lock=.85
    }else if(d<=132&&q.hold>(legend?.33:.8-.065*level)&&
        (!elite||!q.fake&&!q.move&&(!q.covering||p.steal>80))&&
        Math.random()<(legend?.33:.088+.021*level))steal(p)
  }
  if(!goalSide&&d<135&&!p.rest&&!practice&&grounded(p))skill(p,'dash',q.side)
  const cushion=tight?76:pack?125:elite?(legend?83:94):111-2*level
  return inBounds(q.x+q.side*(q.slam?55:cushion))
}
function runOffense(p){
  p.stance=p.hands=false
  if(p.ordered&&p.release===null){
    if(jump(p))p.release=-90
    return p.x
  }
  if(p.release!==null){
    if(p.v>=p.release)shoot(p)
    return p.x
  }
  const dist=distance(p),partner=mate(p),level=oppositionLevel(p)
  // Supernova is live. Step into range and aim for the top of the jump.
  if(p.clutch&&grounded(p)){
    if(dist>arc+70&&p.clutch>1.2)return p.target-p.side*(arc+30)
    if(jump(p)){
      p.release=(Math.random()-.5)*[530,429,328,227,126,70,36][level]
      return p.x
    }
  }
  const near=rivals(p).sort((a,b)=>gap(a,p)-gap(b,p))[0]
  const guarded=gap(p,near)<188&&!near.evaded
  const contested=paintPressure(p)>.39||guarded&&(near.hands||near.stance)
  const charged=superReady(p)
  const stepBack=charged&&p.power==='Flare'&&dist>=arc
  const elite=level>=5,legend=level===6
  const needsThree=half===2&&clock<4&&human.score-cpu.score>=3
  const deep=!stepBack&&(elite?(needsThree||p.three>=(legend?77:83)||p.plan<.19):p.plan<(p.style==='bolt'?.61:.18))
  // Leave a brief window to call for the ball after taking control off the ball.
  if(elapsed-controllers[p.team].switchedAt<.45&&grounded(p)&&clock>.8)return p.x
  // Give the user a chance to call for a return pass or order a shot.
  if(p.hold<.32&&controlled(p.from)&&!suddenDeath&&clock>.8)return p.x
  // Give a charged partner time to reach a useful spot for Solar Link.
  const linking=charged&&p.power==='Solar'&&p.hold<1.3&&playCall[p.team]==='auto'
  const urgent=!suddenDeath&&clock<1.05
  if(elite&&!urgent&&!linking&&grounded(p)&&!p.move&&!p.fake){
    const pressure=gap(p,near)<164&&!near.evaded&&grounded(near)
    p.covering=pressure&&p.hold>.19&&(near.reach>0||p.hold<.52)
    if(pressure&&partner&&playCall[p.team]==='auto'&&!partner.rolling&&
       !partner.pick&&p.hold>.38&&dist>320&&gap(partner,p)<420&&p.plan<.54){
      callScreen(p,true)
    }
    if(pressure&&!p.rest&&p.hold>(legend?.34:.55)&&dist>176&&!partner?.pick&&(legend||p.plan>.44)){
      // Sell a hesitation or turn the corner before taking a crowded jumper.
      if(near.stance&&!p.usedFake&&p.plan<.26){
        p.usedFake=true
        fake(p,true)
        return p.x
      }
      if(!deep||dist<arc+75||near.reach||near.stance){
        skill(p,p.plan>.65?'dash':'spin',p.side)
        return p.target
      }
    }
    if(pressure&&partner?.pick&&p.hold<1.2&&gap(partner,near)<310){
      p.covering=true
      return p.x
    }
  }
  if(elite&&(p.move||p.fake)&&!urgent)return p.target
  if(p.hold>(elite?.32:.44)&&partner&&!p.from&&!linking){
    const {open,lane}=passingOption(p,partner)
    const play=playCall[p.team]
    const lob=(play==='cut'||partner.rolling)&&inOopRange(partner)
    const openThree=elite&&partner.three>=(legend?78:85)&&distance(partner)>=arc&&distance(partner)<635
    const finish=elite&&inOopRange(partner)&&!needsThree
    if(!online&&p.team===1&&open&&(lob||finish||openThree||play==='three'&&Math.abs(distance(partner)-arc-35)<50)){
      pass(p,lob||finish||elite&&lane)
      if(ball?.to)ball.shootOnCatch=true
      return p.x
    }
    if(open&&(p.plan<.23||guarded&&distance(partner)+110<dist||p.blocked>.12||
       level>=3&&contested&&distance(partner)<540)){
      pass(p,lane);return p.x
    }
  }
  if(stepBack&&dist<arc+135&&grounded(p)&&!p.move&&!p.rest&&p.hold>.32)skill(p,'spin',p.side)
  const pullUp=!stepBack&&contested&&dist<565&&(p.blocked>.06||p.plan<.76||dist<320)
  const freeLook=legend&&!guarded&&((dist>=arc&&dist<=arc+120&&deep)||dist<p.dunk)
  const ready=elite?Math.min(p.delay,legend?.37:.61):p.delay
  const inRange=dist<=(deep?arc+70:p.dunk-8)
  if(urgent||freeLook&&p.hold>.21||p.hold>ready&&(inRange||pullUp||p.hold>3.35)){
    if(grounded(p)&&jump(p)){
      const spread=[530,429,328,227,126,70,36][level]
      p.release=urgent?-550:(Math.random()-.63)*spread
      // Pull away for a jumper instead of forcing a contested dunk.
      if(contested&&dist<275&&p.plan<.84)p.retreat=true
    }
    return p.x
  }
  if(grounded(p)&&guarded&&!p.rest&&!p.move&&p.hold>.55&&
    (p.blocked>.22||p.plan>.78-.045*level)){
    skill(p,p.plan<.86?'spin':'dash',p.side)
  }
  return p.target-p.side*(deep?arc+37:78)
}
function chase(p,b){
  p.stance=false
  if(b.to){
    if(p.side===b.p.side){
      p.hands=false
      return b.to===p?p.x:inBounds(p.x-p.side*55)
    }
    p.hands=false
    const close=gap(p,b.to)
    if(p.planIntercept&&close<285){
      const remaining=b.duration-b.age
      if(b.lob&&remaining<.38&&remaining>.2&&grounded(p))jump(p)
      if(remaining<.19&&close<165&&!p.lock){
        steal(p)
        p.planIntercept=false
      }
      return b.to.x
    }
    return inBounds(b.to.x+b.to.side*143)
  }
  p.hands=false
  const target=b.live?b.p.target-b.p.side*170:inBounds(b.x+b.vx*.18)
  if(doubles){
    const other=mate(p)
    if(Math.abs(other.x-target)+32<Math.abs(p.x-target)){
      return inBounds(target+(target>mid?-330:330))
    }
  }
  if(!b.live&&gap(p,b)<120&&b.y<floor-192&&b.vy>0)jump(p)
  if(oppositionLevel(p)>=5&&grounded(p)&&!p.move&&(!b.live||b.age>.32)){
    const attacker=rivals(p).find(q=>grounded(q)&&gap(q,p)<114&&gap(q,{x:target})>Math.abs(p.x-target))
    if(attacker&&Math.abs(p.x-target)<124)p.stance=true
  }
  return target
}
function ai(p,dt){
  if(p.slam||p.launch||p.evaded||drillReset)return 0
  p.routeAge+=dt;p.think-=dt
  if(p===owner){
    p.aim=runOffense(p)
  }else if(p.think<=0||p.pick){
    p.think=(.07+Math.random()*.052)*(1-oppositionLevel(p)*.115)
    if(!owner){
      p.aim=chase(p,ball)
    }else{
      p.planIntercept=Math.random()<.18+.11*oppositionLevel(p)
      p.aim=owner.side===p.side?getOpen(p,owner):guardTarget(p,owner)
    }
  }
  // Hold the catch point instead of sliding out of coverage automatically.
  if(ball?.to===p){
    if(ball.lob&&(playCall[p.team]==='cut'||p.rolling)&&distance(p)>108)return p.side
    return 0
  }
  if(p===owner&&p.release!==null)return p.retreat?-p.side:0
  let dir=Math.abs(p.aim-p.x)<13?0:Math.sign(p.aim-p.x)
  if(owner&&owner!==p&&owner.team===p.team&&(p.pick||p.rolling||playCall[p.team]!=='auto'))return dir
  if(!p.move && grounded(p)){
    // Avoid parking on another player. Give the ball handler priority;
    // allow deliberate runs through occupied spots on the way to a cut.
    for(const q of players){
      if(p===q||q.slam||!grounded(q))continue
      if(owner && p.mark===owner && q!==owner)continue
      if(ball?.to===q&&p.side!==q.side&&(p.planIntercept||p.reach))continue
      const same=p.side===q.side
      const sep=same?150:99
      const dx=p.x-q.x
      if(Math.abs(dx)>=sep)continue
      if(p===owner && !same && q.stance)continue
      if(p===owner && dir && same)continue
      if(dir&&Math.abs(p.aim-q.x)>sep&&Math.sign(p.aim-q.x)===dir)continue
      const away=Math.sign(dx)||(p.slot>q.slot?1:-1)
      dir=away
      if(inBounds(p.x+dir*14)===p.x)dir=-away
      break
    }
  }
  return dir
}
