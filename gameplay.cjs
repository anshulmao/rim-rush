// Isolated match situations at the same fixed timestep as live play.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const source=['game.js','powers.js','ai.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
eval(source+'\n;('+scenarios.toString()+')()')
function scenarios(){
  let checks=0
  const check=(ok,message)=>{assert.ok(ok,message);checks++}
  const advance=seconds=>{for(let n=0;n<Math.round(seconds/step);n++)tick(step)}
  const place=(p,d)=>p.x=p.target-p.side*d
  const tap=(p,code)=>{control(code,p);controllers[p.team].held.delete(code)}
  function start(two=false,period=1){
    // Two local input seats let both defenders be driven without AI decisions.
    online=true;mode='play';practice=false;doubles=two
    lineup=[0,9,2,10];quickLevel=0;cup=null
    Math.random=()=>.01
    init();half=period;setup(0)
    human.hold=.75
  }
  for(const period of [1,2]){
    for(const team of [0,1]){
      start(false,period)
      setup(1-team)
      const defender=players[team],handler=owner
      handler.hold=.75
      defender.x=handler.x+handler.side*88
      Math.random=()=>.99
      tap(defender,'KeyL');advance(.08)
      advance(.32)
      check(owner===handler&&!defender.swipeTarget&&defender.stealWait>0,'failed strip starts cooldown')
      control('ShiftLeft',defender);control(defender.side===1?'KeyA':'KeyD',defender)
      for(let i=0;i<3;i++){
        tap(defender,'KeyL');tap(defender,'Space');tap(defender,'KeyK')
        advance(.025)
      }
      check(defender.stealWait>0&&!defender.swipeTarget,'miss leaves cooldown without a recovery state')
      controllers[team].held.delete('ShiftLeft')
      resetKeys()
      for(let i=0;i<6;i++){tap(defender,'KeyX');advance(.05)}
      check(defender.stealWait>0&&defender.steals===0,'alternate key cannot bypass cooldown')
      check(defender.stealWait>0&&defender.steals===0,'cooldown lasts through repeated inputs')
      start(false,period)
      setup(1-team)
      const reachingDefender=players[team]
      tap(reachingDefender,'KeyL');advance(.24)
      check(!reachingDefender.swipeTarget&&reachingDefender.stealWait>0&&!reachingDefender.steals,'air swipe misses into cooldown')
      advance(.4);tap(reachingDefender,'Space');tap(reachingDefender,'KeyL')
      check(reachingDefender.guard&&reachingDefender.stealWait,'legal airborne block remains available after recovery')
      start(false,period)
      setup(1-team)
      const wrongFoot=players[team],driver=owner
      driver.hold=.6
      wrongFoot.x=driver.x+driver.side*4
      wrongFoot.vx=-driver.side*350;driver.vx=driver.side*350
      control(driver.side>0?'KeyD':'KeyA',driver)
      control(driver.side>0?'KeyA':'KeyD',wrongFoot)
      tap(wrongFoot,'KeyL');advance(.1)
      check(owner===driver&&!wrongFoot.swipeTarget,'driving past a swipe beats it even with a favorable roll')
      advance(stealCooldown-.1-step)
      check(!steal(wrongFoot),'cooldown lasts the full interval')
      advance(step)
      check(steal(wrongFoot),'new swipe available exactly at the cooldown boundary')
    }
    for(const timing of ['none','early','late','timed','beforePass','behind']){
      start(true,period)
      const target=mate(human)
      place(human,900);place(target,355)
      cpu.x=target.x+(timing==='behind'?50*human.side:0);mate(cpu).x=human.x
      if(timing==='beforePass')steal(cpu)
      pass(human)
      const b=ball
      for(let i=0;i<120&&ball===b;i++){
        const remaining=b.duration-b.age
        if(timing==='early'&&!b.age||['timed','behind'].includes(timing)&&remaining<.14||timing==='late'&&remaining<.04)steal(cpu)
        animatePlayer(cpu,0,step);resolveSwipe(cpu);flight(step)
      }
      const success=timing==='timed'
      check(owner===(success?cpu:target)&&cpu.steals===Number(success),'pass timing '+timing)
      check(!human.stunned&&!target.stunned,'interception does not stun either player')
      if(['late','behind'].includes(timing))check(!cpu.swipeTarget&&cpu.stealWait>0,'missed pass swipe keeps its cooldown')
    }
    for(const move of ['jump','swipe','both']){
      start(true,period)
      Math.random=()=>.99
      const target=mate(human)
      place(human,850);place(target,130)
      cpu.x=target.x;mate(cpu).x=human.x
      pass(human,true);ball.shootOnCatch=true
      advance(ball.duration-.3)
      if(move!=='swipe')tap(cpu,'Space')
      advance(.16)
      if(move!=='jump')tap(cpu,'KeyL')
      advance(.15)
      check(move==='both'?owner===cpu&&cpu.steals===1:owner===target&&target.slam?.oop,
        'a high alley-oop requires a jump and a timed swipe '+move)
    }
    // Match shot pressure and actual block eligibility at both baskets.
    for(const depth of [-12,0,47,88]){
      start(false,period)
      place(human,150)
      const defender=cpu
      defender.x=human.target-human.side*depth
      defender.y=floor-55;defender.v=-400
      defender.hands=true;defender.guard=defender.contestTime=.4
      const legal=depth===88
      check((paintPressure(human)>0)===legal&&jumpContest(human)===legal,'contest depth '+depth)
      check((accuracy(human)<.62)===legal,'release pressure depth '+depth)
      shoot(human);flight(step)
      check(!!ball.blocked===legal,'swat depth '+depth)
    }
    start(false,period)
    place(human,140);cpu.x=human.target
    jump(cpu);cpu.x=human.target-human.side*92
    check(!canContest(human,cpu),'cannot drift out from beneath the rim for a swat')
    for(const depth of [-22,0,35,85]){
      start(false,period)
      place(human,depth)
      shoot(human)
      const b=ball
      check((b.x-human.target)*human.side<0,'close finish releases on the court side')
      for(let n=0;n<120&&b.vy<0;n++)flight(step)
      check(b.y<rim-rimContact&&ball===b,'close finish clears the iron')
    }
    for(const rebound of [false,true]){
      start(false,period)
      place(human,250)
      shoot(human)
      cpu.x=human.target-human.side*94
      cpu.y=rim+115;cpu.guard=.2
      Object.assign(ball,{x:cpu.x,y:rim-40,age:.68,vy:rebound?-90:180,rimHits:Number(rebound)})
      check(canContest(human,cpu),'defender has legal position')
      flight(step)
      check(!cpu.blocks&&ball.live,'no swat on descent or after rim contact')
    }
    start(false,period)
    place(human,96);human.y=floor-135
    cpu.x=human.target;cpu.y=human.y;cpu.guard=.7;cpu.hands=true
    Math.random=()=>.99
    shoot(human);advance(.41)
    check(human.dunks===1&&!cpu.blocks,'no dunk denial from under the rim')
    // Exercise real trajectories, including an assisted three at the horn.
    for(const [roll,direction,make,hits,bank] of [[.01,.24,true,0,false],[.38,.24,true,2,true],[.49,.24,false,2,false]]){
      start(true,period)
      const passer=mate(human)
      receive(human,passer);place(human,500)
      for(const d of rivals(human))d.x=human.target-human.side*950
      let first=true
      Math.random=()=>first?(first=false,roll):direction
      clock=.025;shoot(human)
      const shot=ball
      for(let i=0;i<480&&ball===shot;i++){
        assert.ok(!human.score&&!human.fieldGoals,'no early credit during a rattle')
        tick(step)
      }
      check(!clock&&!interval&&ball!==shot,'buzzer waits for the shot')
      check(shot.rimHits>=hits&&shot.bank===bank,'expected rim and board contacts')
      if(make&&hits)check(banner.label.includes('RATTLES IN'),'announce the rim make after it falls')
      check(human.score===(make?3:0)&&human.fieldGoalAttempts===1&&human.threeAttempts===1,'shot scored once')
      check(passer.assists===Number(make)&&human.threes===Number(make),'assist and three awarded on make only')
      check(make?ball.swish:!ball.live&&ball.lastTeam===0,'net or loose rebound')
    }
    for(const play of ['roll','pop']){
      start(true,period)
      Math.random=()=>.99
      const screener=mate(human)
      offense[0]=play;pickTactics(0)
      place(human,550);place(screener,339)
      cpu.x=human.x+human.side*120;mate(cpu).x=human.target
      tap(human,'KeyE');advance(.09)
      check(cpu.screened&&screener.settingPick,'pick contact '+play)
      advance(1.7)
      check(play==='pop'?screener.popping&&distance(screener)>=arc&&distance(screener)<680:
        screener.rolling&&inOopRange(screener),'post-screen route '+play)
      offense[0]='auto'
    }
  }
  online=false
  for(const level of [1,2,3,4,5,6]){
    quickLevel=level;init();setup(1,true)
    const handler=activePlayer(1),other=mate(handler)
    check(owner===handler&&handler.dribble>other.dribble&&distance(owner)===width-2*hoop,'inbound to best dribbler '+level)
    receive(other);other.hold=.6
    place(other,940);place(handler,590)
    for(const d of rivals(other))d.x=other.target
    const play=playCall[1]
    runOffense(other)
    check(ball?.to===handler&&!ball.shootOnCatch,'outlet to playmaker '+level)
    for(let n=0;n<150&&ball?.to;n++)flight(step)
    check(owner===handler&&handler.passes===1&&playCall[1]===play,'one call through the pass '+level)
    setup(1)
    check(playCall[1]!==play,'different set on next possession '+level)
    if(level>=2){
      place(handler,550);human.x=handler.x+handler.side*99
      for(let i=0;i<160;i++)observeDefense(handler,step)
      check(['roll','cut'].includes(cpuPlay(handler)),'counter pressure with a cut '+level)
      human.x=handler.target
      for(let i=0;i<360;i++)observeDefense(handler,step)
      check(['pop','three'].includes(cpuPlay(handler)),'punish paint camping '+level)
      offense[1]='cut';setup(1)
      check(playCall[1]==='cut','manual tactic takes priority '+level)
      offense[1]='auto'
    }
    setup(0)
    place(human,525);human.hold=2;human.plan=.01
    handler.x=human.x+human.side*111;other.x=human.x+human.side*316
    guardTarget(other,human)
    check((human.trapUntil>elapsed)===(level>=2),'double team against a stationary dribble '+level)
    pass(human)
    check(!defenseRead(),'passing breaks a double team '+level)
  }
  // Let both defenders travel to the trap, then pass out of it.
  for(const period of [1,2]){
    quickLevel=3;init();half=period;setup(0)
    place(human,525);human.hold=.1;human.plan=.01
    const guard=activePlayer(1),helper=mate(guard),outlet=mate(human)
    guard.x=human.x+human.side*110;helper.x=human.x+human.side*315
    place(outlet,125)
    advance(2.1)
    check([helper,guard].every(p=>p.stance&&gap(p,human)<135)&&
      (guard.x-human.x)*(helper.x-human.x)<0,'defenders trap both sides of the dribble')
    check(passingOption(human,outlet).open,'a trap leaves a free receiver')
    tap(human,'KeyK');advance(ball.duration+.02)
    check(owner===outlet&&!defenseRead(),'a timely pass beats the trap')
  }
  console.log('PASS · '+checks+' checks for steals, passing, legal blocks, rim outcomes and CPU tactics')
}
