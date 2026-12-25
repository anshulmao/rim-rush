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
function clearScreen(p,keepRoute=false){
  p.pick=null
  p.settingPick=p.seekingPick=false
  if(!keepRoute)p.rolling=p.popping=false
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
  if(controlled(p)||p.pick||p.stunned||p.evaded||p.pickWait||automatic&&(p.rolling||p.popping))return false
  const mark=primaryGuard(handler)
  p.pick={mark,until:elapsed+3.2,release:0,pop:playCall[p.team]==='pop'}
  p.seekingPick=true
  p.rolling=p.popping=false;p.think=p.call=p.routeTime=0
  p.route=null;p.aim=p.x
  if(!automatic)beep(485,.13,860,.042)
  return true
}
function screenTarget(p,handler){
  const pick=p.pick
  if(pick.release){
    if(elapsed<pick.release)return p.x
    clearScreen(p)
    p.popping=pick.pop;p.rolling=!pick.pop
    if(p.popping){
      // Pick one spot on release so the screener stays put as the driver
      // cuts inside. Keep the kick-out within normal shooting range.
      const wing=arc+35,d=distance(handler)
      const range=Math.abs(d-wing)<155?Math.min(arc+195,d+215):wing
      return p.route=inBounds(p.target-p.side*range)
    }
    return calledTarget(p,handler,'roll')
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
  mark.swipeTarget=null
  p.pickWait=2.35
  if(p.pick)p.pick.release=elapsed+.41
  // The second defender takes the ball. The first picks up the screener on recovery.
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
  p.settingPick=false
  if(play==='cut'&&distance(q)<190)return at(arc+32)
  if(distance(p)>560&&!p.move&&!p.rest&&grounded(p))skill(p,'dash',p.side)
  return at(90)
}
function getOpen(p,q){
  p.stance=p.hands=false
  if(p.pick)return screenTarget(p,q)
  if(p.popping)return p.route
  if(p.rolling)return calledTarget(p,q,'roll')
  if(!online&&!practice&&p.team===1&&p===activePlayer(1)&&!q.passes&&distance(q)>680){
    // Give the rebounder a clean outlet to the primary ball handler.
    return inBounds(q.x+p.side*345)
  }
  const {free,lane,open}=passingOption(q,p)
  if(controlled(q)&&open&&!p.callWait&&grounded(p)&&!p.move&&distance(p)<1130){
    p.call=1.15;p.callWait=2.6
    beep(590,.105,780,.025)
  }
  if(!open)p.call=0
  const play=playCall[p.team]
  if(play==='three'||play==='cut')return calledTarget(p,q,play)
  // A human handler calls the pick with E. The CPU calls its own set as
  // the on-ball defender closes, then uses the same contact and release.
  if(!controlled(q)&&!q.passes&&!q.ordered&&grounded(q)&&(play==='roll'||play==='pop')&&
      distance(q)>225&&distance(q)<820&&gap(primaryGuard(q),q)<330&&q.hold>.18&&
      callScreen(q,true))return screenTarget(p,q)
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
  if(trailing>465&&free>165&&distance(q)<arc&&(q.vx*q.side>0||q.blocked>.1)){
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
const defenseIntensity=[0,.2,.48,.6,.72,.86,1]
let tendency=0, adjustment='', pressureRead=0, lastPlay=''
function resetScouting(){
  tendency=0
  adjustment=''
  pressureRead=0
  lastPlay=''
}
// Read what the human defender actually shows on court. Positive values
// mean pressure on the ball. Negative values mean dropping toward the rim.
function observeDefense(p,dt){
  if(oppositionLevel(p)<2||!grounded(p)||p.slam||p.launch)return
  const defender=viewer(),d=gap(p,defender)
  if(distance(p)>810&&d>220)return
  const crowd=d<182&&(defender.stance||defender.reach||defender.hands||d<130)
  const drop=d>225&&(defender.x-p.x)*p.side>0
  pressureRead=mix(pressureRead,crowd?1:drop?-1:0,dt*(defender.reach?3:.65))
}
function cpuPlay(p){
  const partner=mate(p)
  const needThree=half===2&&clock<5&&human.score-cpu.score>=3
  let options
  if(needThree||pressureRead<-.32)options=['three','pop']
  else if(pressureRead>.32)options=['cut','roll']
  else options=[...offensivePlays,partner.three>=84?'pop':'roll',partner.dunk>=155?'cut':'three']
  // Keep a set through its passes. Change the look on the next possession.
  lastPlay=choose(options.filter(play=>play!==lastPlay))
  return lastPlay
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
  if(owner?.trapUntil>elapsed)return 'CPU • DOUBLE TEAM'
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
  const intensity=defenseIntensity[level],pro=level>=2
  const chaseArc=read==='arc'
  const pack=read==='paint'
  const tight=(chaseArc||pro&&q.three>=94-14*intensity)&&distance(q)>arc-55
  const pickup=plan==='back'?375:plan==='half'?mid-hoop+140*intensity:Infinity
  const line=chaseArc?Math.max(pickup,arc+325):pickup
  // Sprint to recover a switch or close the gap on a known shooter.
  if(pro&&onBall&&grounded(p)&&!p.rest&&!p.move&&gap(p,q)>535-200*intensity&&
      (p.switchTime||distance(q)<line&&(tight||(q.x-p.x)*q.side>0))){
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
    if(pro){
      const outlet=p.mark
      const lane=(outlet.x-q.x)*q.side
      const first=mate(p),beat=(q.x-first.x)*q.side>20||first.evaded
      // A short trap punishes a stationary dribble, but leaves a pass out.
      const trapSpot=inBounds(q.x-q.side*106)
      if(!q.trapUntil&&!q.passes&&!p.switchTime&&!beat&&plan!=='back'&&grounded(p)&&
         q.hold>1.4-.55*intensity&&q.plan<.2+.55*intensity&&
         (q.blocked>.06||Math.abs(q.vx)<95||adjustment==='arc')&&gap(first,q)<180&&gap(p,q)<490&&
         distance(q)>215&&distance(q)<730&&grounded(q)&&!q.move){
        // Budget time to actually reach the far shoulder before trapping.
        const travel=Math.abs(trapSpot-p.x)
        if(travel>300&&!p.rest&&!p.move)skill(p,'dash',Math.sign(trapSpot-p.x))
        const approach=clamp((travel-(p.move?130:0))/p.speed,.22,1.28)
        q.trapUntil=elapsed+approach+.46+.22*intensity
      }
      if(q.trapUntil>elapsed){
        if(beat||!grounded(q)||q.move)q.trapUntil=elapsed
        else{
          const behind=(q.x-p.x)*q.side
          p.hands=behind>35&&behind<150
          p.stance=behind>90&&behind<135&&grounded(p)&&!p.move
          return trapSpot
        }
      }
      if((beat||pack)&&distance(q)<255+135*intensity){
        p.hands=gap(p,q)<183
        return q.target-q.side*Math.max(78,distance(q)-110)
      }
      if(Math.abs(lane)>255&&distance(outlet)<490+200*intensity){
        p.hands=gap(p,outlet)<147
        return inBounds(outlet.x+q.side*(lane>0?-1:1)*(176-87*intensity))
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
    (pack||driving||practice||q.blocked>0||distance(q)<350||level>=3||q.trapUntil>elapsed)
  p.hands=d<176&&!p.evaded&&(q.y<floor-25||q.hold>.85-.12*level||tight||pack||practice||distance(q)<260)
  if(!p.evaded&&!p.lock&&!p.move&&!practice){
    const closeout=tight?184:153+21*intensity
    const shot=q.slam||q.y<floor-(tight?26:47-14*intensity)
    if(d<closeout&&shot&&grounded(p)&&Math.random()<.36+.61*intensity&&jump(p)){
      // Use the same two counters as a human. Challenge a jumper with hands
      // up or go for a swat at the basket. Neither action guarantees a stop.
      if(pro&&!q.slam&&distance(q)>250&&Math.random()<.77*intensity){
        p.contestTime=.65;p.hands=true
      }else p.guard=.46
      p.lock=.85
    }else if(!p.stealWait&&q.hold>.8-.47*intensity&&canStrip(p,q)){
      const chance=(.088+.24*intensity)*(q.covering?(p.steal>80?.3:.07):q.blocked>.1?1.4:1)
      if(Math.random()<chance&&steal(p))return p.x
    }
  }
  if(!goalSide&&d<135&&!p.rest&&!practice&&grounded(p))skill(p,'dash',q.side)
  const cushion=tight?76:pack?125:111-28*intensity
  return q.target-q.side*Math.max(73,distance(q)-(q.slam?55:cushion))
}
function moveBall(p,to,guarded,needsThree){
  if(to.pick||to.stunned||p.passes>=2)return false
  const {free,lane,open}=passingOption(p,to)
  const dist=distance(p),range=distance(to),ahead=dist-range
  if(online||p.team===0){
    // A human teammate keeps control of the finish, including after a switch.
    if(p.from||!open||!(p.plan<.36||guarded||p.blocked>.12||ahead>260))return false
    pass(p,lane)
    return true
  }
  const outlet=to===activePlayer(1)&&!p.from&&dist>620&&gap(p,to)>110&&free>90
  const cutter=to.rolling||playCall[1]==='cut'
  const inside=!needsThree&&(inOopRange(to)||cutter&&range<to.dunk+165&&ahead>115)
  const outside=range>=arc&&range<arc+205
  const setShot=inside||outside&&(needsThree||to.popping||playCall[1]==='three'||to.three>=83)
  const betterLook=setShot&&(guarded||inside||needsThree||to.popping||to.three>=p.three||dist>600)
  const swing=guarded&&range<Math.max(685,dist+65)||ahead>215&&dist>540&&range<550
  const rotate=!p.from&&p.plan<.68&&dist>350&&range<665
  const available=free>(setShot?98:126)&&gap(p,to)>135
  if(!outlet&&!(available&&(betterLook||swing||rotate)))return false
  // One extra pass is possible if the defense rotates. Don't bounce the
  // ball back to the original passer just because the next read is open.
  if(p.from&&!betterLook&&(!guarded||ahead<60&&to!==activePlayer(1)))return false
  // Float a pass over the defender shading the cutter. A quick pass is
  // better when the lane is clear or a shooter has popped out.
  const lob=inside||lane&&gap(p,to)>260&&!to.popping&&(free<165||p.plan<.38)
  pass(p,lob)
  if(betterLook&&!outlet)ball.shootOnCatch=true
  return true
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
  const guarded=gap(p,near)<188&&!near.evaded&&!reaching(near)
  const contested=paintPressure(p)>.39||guarded&&(near.hands||near.stance)
  const charged=superReady(p)
  const stepBack=charged&&p.power==='Flare'&&dist>=arc
  const elite=level>=5,legend=level===6
  const needsThree=half===2&&clock<4&&players[1-p.team].score-captain(p).score>=3
  const pullFromDeep=elite?p.three>=(legend?77:83)||p.plan<.19:p.plan<(p.style==='bolt'?.61:.18)
  const deep=!stepBack&&(needsThree||level>=2&&pressureRead<-.32&&p.three>=70||pullFromDeep)
  // Leave a brief window to call for the ball after taking control off the ball.
  if(elapsed-controllers[p.team].switchedAt<.45&&grounded(p)&&clock>.8)return p.x
  // Give the user a chance to call for a return pass or order a shot.
  if(p.hold<.32&&controlled(p.from)&&!suddenDeath&&clock>.8)return p.x
  // Give a charged partner time to reach a useful spot for Solar Link.
  const linking=charged&&p.power==='Solar'&&p.hold<1.3&&offense[p.team]==='auto'
  const urgent=!suddenDeath&&clock<1.05
  p.covering=false
  if(!urgent&&!linking&&grounded(p)&&!p.move&&!p.fake){
    const pressure=gap(p,near)<164&&!near.evaded&&grounded(near)
    const hasTime=suddenDeath||clock>1.35
    if(partner&&hasTime&&p.hold>(elite?.3:.4)&&moveBall(p,partner,guarded,needsThree))return p.x
    if(level>=2&&pressure&&p.hold>.19){
      p.covering=p.hold<.29+.23*defenseIntensity[level]||pressureRead>.38||near.reach&&near.reach<.26
    }
    if(partner?.pick&&dist>210&&p.hold<2.55&&gap(partner,near)<355&&!partner.pick.release){
      p.covering=pressure
      if(gap(p,near)<182)return p.x
    }
    // Let the screener separate before deciding to pull up. Drive to open
    // a kick-out for the pop, or hold the wing for the roller's lob.
    if(hasTime&&partner?.pickWait>1.18&&dist>p.dunk&&
       (partner.pick?.release||partner.rolling||partner.popping)){
      p.covering=pressure
      return partner.popping?p.target:p.x
    }
    if(pressure&&level>=2&&!p.rest&&p.hold>(legend?.34:elite?.5:.62)&&dist>176&&!partner?.pick&&
       (legend||pressureRead>.32||p.plan>.75-.062*level)){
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
  }
  if(level>=2&&(p.move||p.fake)&&!urgent)return p.target
  if(stepBack&&dist<arc+135&&grounded(p)&&!p.move&&!p.rest&&p.hold>.32)skill(p,'spin',p.side)
  const pullUp=!stepBack&&contested&&dist<565&&(p.blocked>.06||p.plan<.76||dist<320)
  const freeLook=level>=2&&!guarded&&((dist>=arc&&dist<=arc+120&&deep)||dist<p.dunk)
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
    // Decide once per pass, then time the same swipe a human must use.
    p.planIntercept??=!b.solar&&!p.stealWait&&Math.random()<.08+.42*defenseIntensity[oppositionLevel(p)]
    if(p.planIntercept&&close<285){
      const remaining=b.duration-b.age
      if(b.lob&&remaining<.38&&remaining>.2&&grounded(p))jump(p)
      if(remaining<.19&&remaining>.06&&close<147&&steal(p))p.planIntercept=false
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
  if(p.swipeTarget)return Math.sign(p.vx)
  p.routeAge+=dt;p.think-=dt
  if(p===owner){
    observeDefense(p,dt)
    p.aim=runOffense(p)
  }else if(p.think<=0||p.pick){
    p.think=(.07+Math.random()*.052)*(1-oppositionLevel(p)*.115)
    if(!owner){
      p.aim=chase(p,ball)
    }else{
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
  if(owner&&owner!==p&&owner.team===p.team&&(p.pick||p.rolling||p.popping||playCall[p.team]!=='auto'))return dir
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
