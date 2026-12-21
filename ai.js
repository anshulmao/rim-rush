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

function resolveScreen(handler){
  const p=mate(handler)
  if(!p.settingPick||p.rolling||!grounded(p)||handler.slam||gap(handler,p)>245)return
  const mark=rivals(p).filter(d=>grounded(d)&&!d.evaded&&gap(d,p)<94&&
    (d.x-handler.x)*handler.side>=-22).sort((a,b)=>gap(a,handler)-gap(b,handler))[0]
  if(!mark)return
  mark.screened=mark.evaded=.65
  mark.stance=mark.hands=false
  mark.guard=mark.reach=mark.vx=0
  mark.move=null
  p.settingPick=false;p.rolling=true;p.think=0
  announce('SCREEN!',teamColor(p),.52)
  beep(125,.14,65)
}
function calledTarget(p,q,play){
  const at=d=>inBounds(p.target-p.side*d)
  if(play==='three'){
    // Slide farther outside when the handler also occupies the arc.
    const wing=arc+35
    return at(Math.abs(distance(q)-wing)<145?distance(q)+215:wing)
  }
  if(play==='screen'&&!p.rolling&&distance(q)>240){
    const target=inBounds(q.x+q.side*165)
    p.settingPick=grounded(p)&&Math.abs(p.x-target)<60
    return target
  }
  p.settingPick=false
  if(distance(q)<190)return at(arc+32)
  if(distance(p)>560&&!p.move&&!p.rest&&grounded(p))skill(p,'dash',p.side)
  return at(90)
}
function getOpen(p,q){
  p.stance=p.hands=false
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
  const threshold=[2.94,Infinity,2.5,2.05,1.6][roundLevel]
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
  if(p.mark===null||p.mark===q&&gap(p,q)>gap(partner,q)+235){
    const nearer=gap(p,q)<gap(partner,q)?p:partner
    nearer.mark=q;mate(nearer).mark=mate(q)
  }
  return p.mark===q
}
function guardTarget(p,q){
  const onBall=coverage(p,q)
  const plan=practice?'full':coveragePlan[p.team]
  const read=p.team===1&&!online&&!practice?adjustment:''
  const chaseArc=read==='arc'
  const pack=read==='paint'
  const tight=chaseArc&&distance(q)>arc-55
  const pickup=plan==='back'?375:plan==='half'?width/2-hoop:Infinity
  const line=chaseArc?Math.max(pickup,arc+325):pickup
  if(distance(q)>line&&gap(p,q)>155){
    p.hands=p.stance=false
    let depth=plan==='half'?(onBall?535:290):(onBall?265:95)
    if(chaseArc)depth=onBall?arc+185:arc+12
    if(pack)depth=onBall?300:85
    return q.target-q.side*depth
  }
  if(!onBall){
    p.hands=p.stance=false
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
  const d=gap(p,q),level=oppositionLevel(p)
  const goalSide=(p.x-q.x)*q.side>0
  const driving=q.vx*q.side>50
  if(pack&&distance(q)>340&&goalSide&&d>168){
    p.hands=p.stance=false
    return q.target-q.side*220
  }
  p.stance=grounded(p)&&!p.evaded&&!p.move&&goalSide&&d<167&&
    (pack||driving||practice||q.blocked>0||distance(q)<350||level>=3)
  p.hands=d<176&&!p.evaded&&(q.y<floor-25||q.hold>.85-.12*level||tight||pack||practice||distance(q)<260)
  if(!p.evaded && !p.lock && !practice){
    const closeout=tight?184:153
    const shot=q.slam||q.y<floor-(tight?26:47)
    if(d<closeout&&shot&&grounded(p)&&Math.random()<.36+.115*level){
      jump(p);p.guard=.46;p.lock=.85
    }else if(d<=132&&q.hold>.8-.065*level&&Math.random()<.088+.021*level)steal(p)
  }
  if(!goalSide&&d<135&&!p.rest&&!practice&&grounded(p))skill(p,'dash',q.side)
  const cushion=tight?76:pack?125:111-2*level
  return inBounds(q.x+q.side*(q.slam?55:cushion))
}
function runOffense(p){
  p.stance=p.hands=false
  if(p.release!==null){
    if(p.v>=p.release)shoot(p)
    return p.x
  }
  const dist=distance(p),partner=mate(p),level=oppositionLevel(p)
  const near=rivals(p).sort((a,b)=>gap(a,p)-gap(b,p))[0]
  const guarded=gap(p,near)<188&&!near.evaded
  const contested=paintPressure(p)>.39||guarded&&(near.hands||near.stance)
  const charged=superReady(p)
  const stepBack=charged&&p.power==='Flare'&&dist>=arc
  const deep=!stepBack&&p.plan<(p.style==='bolt'?.61:.18)
  // Give the user a chance to call for a return pass or order a shot.
  if(p.hold<.32&&controlled(p.from)&&!suddenDeath&&clock>.8)return p.x
  // Give a charged partner time to reach a useful spot for Solar Link.
  const linking=charged&&p.power==='Solar'&&p.hold<1.3&&playCall[p.team]==='auto'
  if(p.hold>.44&&partner&&!p.from&&!linking){
    const {open,lane}=passingOption(p,partner)
    const play=playCall[p.team]
    const lob=(play==='cut'||partner.rolling)&&inOopRange(partner)
    if(!online&&p.team===1&&open&&(lob||play==='three'&&Math.abs(distance(partner)-arc-35)<50)){
      pass(p,lob)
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
  const urgent=!suddenDeath&&clock<1.05
  if((p.hold>p.delay&&(dist<=(deep?arc+70:p.dunk-8)||pullUp||p.hold>3.35))||urgent){
    if(grounded(p)){
      jump(p)
      // The final anticipates the apex; every side still uses the same shot odds.
      p.release=urgent?-550:(Math.random()-.63)*(530-101*level)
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
  return target
}
function ai(p,dt){
  if(p.slam||p.launch||p.evaded||drillReset)return 0
  p.routeAge+=dt;p.think-=dt
  if(p===owner){
    p.aim=runOffense(p)
  }else if(p.think<=0){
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
  if(owner&&owner!==p&&owner.team===p.team&&playCall[p.team]!=='auto')return dir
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
