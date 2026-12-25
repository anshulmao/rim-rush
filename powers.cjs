// Deterministic on-court scenarios. Only AI decisions are suspended here.
// scrimmage.cjs and difficulty.cjs exercise live computer opponents.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const core=['game.js','powers.js','ai.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
eval(core+'\n;('+scenarios.toString()+')()')
function scenarios(){
  let tests=0
  const check=(ok,label)=>{assert.ok(ok,label);tests++}
  const advance=t=>{for(let i=0;i<Math.round(t/step);i++)tick(step)}
  const tap=code=>{control(code);keys.delete(code)}
  const byName=name=>roster.find(p=>p.name===name).frame
  const team=(lead='Volt',two=false,period=1,rival='Blaze')=>{
    const ids=[byName(lead),byName(lead===rival?'Volt':rival)]
    lineup=ids.concat(roster.map(p=>p.frame).filter(n=>!ids.includes(n)).slice(0,2))
    practice=false;mode='play';doubles=two;cup=null;init()
    if(period===2)secondHalf()
    setup(0)
    for(const p of rivals(human))p.x=human.target-p.side*15
    return human
  }
  const place=(p,d)=>p.x=p.target-p.side*d
  const simulateAI=autoSuper
  ai=()=>0
  autoSuper=()=>{}
  Math.random=()=>.01
  check(new Set(roster.map(p=>p.power)).size===roster.length,'unique signatures')
  for(const period of [1,2])for(const two of [false,true]){
    const label=(name)=>name+' '+(two?'2v2':'1v1')+' H'+period
    for(const card of roster){
      const p=team(card.name,two,period)
      place(p,520)
      if(p.power==='Flare')place(p,210)
      if(two)place(mate(p),315)
      if(['Quake','Flash','Tempest'].includes(p.power)){
        receive(cpu)
        cpu.x=p.x+p.side*208;cpu.hold=.65
        if(p.power==='Tempest'){shoot(cpu);advance(.16)}
      }
      if(p.power==='Thunder')rimOut(p)
      tap('KeyZ')
      check(!p.charge&&p.uses===2&&!p.burst,label(card.name+' must earn charge'))
      earn(p,10,'TEST')
      check(availablePower(0)===p,label(card.name+' can use super'))
      tap('KeyZ')
      check(p.uses===1&&p.charge===0&&p.burst,label(card.name+' charged once'))
      if(p.power==='Flash'){
        check(p===owner&&p.steals===1&&cpu.stunned===.5,label('flash stagger'))
        advance(.49)
        check(cpu.stunned&&owner===p&&!canStrip(cpu,p),label('stagger duration'))
        advance(.03);check(!cpu.stunned,label('stagger clears'))
      }else if(p.power==='Quake'){
        shoot(cpu,'Lightning');advance(.52)
        check(!p.shield&&ball?.blocked&&p.blocks===1&&!cpu.score,label('shield beats super'))
      }else if(p.power==='Tempest'){
        check(owner===p&&p.blocks===1&&p.recover>0,label('shot catch'))
      }else if(p.power==='Ghost'){
        const x=p.x
        check(p.move?.name==='ghost'&&owner===p,label('triple cross retains possession'))
        advance(.5)
        check((p.x-x)*p.side>320&&!p.move&&!p.rest,label('burst clears a defender'))
        cpu.x=p.x+p.side*70
        check(!canStrip(cpu,p),label('ghost protects dribble'))
        skill(p,'spin',-p.side);advance(.36)
        check(!p.rest,label('free move chain'))
        advance(1);cpu.x=p.x+p.side*70
        check(canStrip(cpu,p)&&!ghosting(p)&&!p.score,label('protection expires without free basket'))
      }else if(p.power==='Blizzard'){
        check(p.protected&&rivals(p).every(q=>q.chilled===4),label('frozen defenders'))
        place(p,600);cpu.x=p.x+45;p.hold=.8
        const odds=accuracy(p)
        check(!canStrip(cpu,p),label('protected dribble'))
        advance(4.02)
        check(!p.protected&&!cpu.chilled&&canStrip(cpu,p)&&accuracy(p)<odds,label('thaw'))
      }else if(p.power==='Nova'){
        check(p.clutch===5&&owner===p&&!ball,label('supernova window opens'))
        cpu.x=p.x+p.side*60;cpu.hands=true;cpu.contestTime=.6;cpu.guard=.39
        jump(p);while(p.v<0)advance(step)
        check(releaseTiming(p)>=clutchRelease,label('top of the jump'))
        Math.random=()=>.99;shoot(p);Math.random=()=>.01
        check(ball?.special==='Nova'&&ball.bonus===1&&!p.clutch&&p.grade===4,label('perfect release cannot miss'))
        advance(1.2)
        check(p.score===4&&p.points===4&&p.threes===1&&!cpu.blocks,label('supernova bonus point'))
        setup(0);place(p,520);earn(p,10,'TEST');tap('KeyZ')
        jump(p);advance(step*3);shoot(p)
        check(ball&&!ball.special&&ball.high&&!ball.bonus&&!p.clutch&&p.grade===1,label('early release is an open jumper'))
        advance(1.2)
        check(p.score===7&&p.uses===0,label('open jumper scores no bonus'))
        p.uses=1
      }else{
        advance(1.43)
        const pts=['Flare','Lightning'].includes(p.power)?3:2
        check(p.score===pts,label(p.name+' finish expected '+pts+' got '+p.score))
        if(two&&p.power==='Solar')check(p.assists===1&&mate(p).points===2,label('solar link'))
      }
      check(p.charge===0,label(card.name+' no charge for super itself'))
    }
    let p=team('Volt',two,period)
    place(p,1050);earn(p,9,'TEST');advance(11)
    check(p.charge===9&&!superReady(p),label('no passive charge'))
    earn(p,4,'ASSIST');tap('KeyZ')
    check(p.charge===10&&p.uses===2&&owner===p,label('out of range keeps charge'))
    place(p,600);tap('KeyZ');tap('KeyZ');advance(.55)
    check(p.uses===1&&p.score===3&&p.charge===0,label('no instant repeat'))
    setup(0)
    earn(p,10,'TEST');tap('KeyZ');advance(.52)
    setup(0);earn(p,10,'TEST');tap('KeyZ')
    check(!p.uses&&!p.charge&&owner===p,label('two use cap'))
    p=team('Onyx',two,period);receive(cpu);earn(p,10,'TEST')
    place(cpu,380);tap('KeyZ');advance(4.02);shoot(cpu,'Meteor');advance(.71)
    check(!p.shield&&cpu.score===2,label('shield expiry'))
    p=team('Onyx',two,period);receive(cpu);earn(p,10,'TEST')
    place(cpu,380);shoot(cpu,'Meteor');advance(.34);tap('KeyZ');advance(.36)
    check(ball?.blocked&&!cpu.score&&p.blocks===1,label('lock mid-dunk'))
    p=team('Atlas',two,period)
    earn(p,10,'TEST');place(p,468);shoot(p);tap('KeyZ')
    check(p.armed===p&&superReady(p),label('gravity request'))
    advance(.85)
    check(superReady(p)&&p.score===3,label('make costs no gravity'))
    setup(0);place(p,468);Math.random=()=>.99;shoot(p);tap('KeyZ')
    Math.random=()=>.01;advance(.85)
    check(p.slam?.special==='Thunder'&&p.uses===1,label('gravity putback'))
    p=team('Atlas',two,period);earn(p,10,'TEST')
    rimOut(cpu);tap('KeyZ')
    check(p===owner&&p.protected&&!p.slam&&p.rebounds===1,label('gravity defensive board'))
    p=team('Jet',two,period);receive(cpu);place(p,620)
    cpu.x=p.x+105;cpu.hold=1;skill(cpu,'spin',cpu.side);earn(p,10,'TEST')
    tap('KeyZ');check(superReady(p)&&owner===cpu,label('spin counters flash swipe'))
  }

  // Exercise actual reward events, including an assist after a steal and a skill into a three.
  for(const [d,jumpShot,gain] of [[200,false,1],[330,false,1],[105,true,2],[530,false,2]]){
    const p=team();place(p,d)
    if(jumpShot){jump(p);advance(.2)}
    shoot(p);advance(.93)
    check(p.charge===gain,'basket charge '+d)
  }
  for(const [delay,gain] of [[.35,3],[2.2,2]]){
    const p=team();place(p,760);skill(p,'spin',p.side);advance(delay)
    shoot(p);advance(.98)
    check(p.charge===gain&&p.score===3,'combo window '+delay)
  }
  const p=team('Volt',true)
  receive(cpu);cpu.hold=.7;cpu.x=p.x+85
  tap('KeyL');advance(.08)
  check(cpu.stunned&&p.charge===1,'strip charge')
  place(mate(p),520);pass(p);advance(.48);shoot(mate(p));advance(.95)
  check(p.charge===5&&p.score===3&&p.assists===1&&p.gain.amount===4,'steal to assisted three')
  setup(1);deflect(p,human.x,floor-78)
  check(p.charge===6&&p.blocks===1,'block charge')
  recoverBall(mate(p))
  check(p.charge===7&&mate(p).rebounds===1,'team defensive board')
  rimOut(p);recoverBall(p)
  check(p.charge===7,'offensive board does not farm charge')
  secondHalf()
  check(p.charge===7,'charge survives halftime')
  team('Vex',true);receive(cpu)
  pass(cpu);advance(.08);earn(human,10,'TEST');tap('KeyZ')
  check(human===owner&&human.steals===1&&!cpu.stunned,'tempest pass is an interception')
  team('Vex');receive(cpu);shoot(cpu,'Lightning');advance(.1);earn(human,10,'TEST');tap('KeyZ')
  check(superReady(human)&&ball?.special,'tempest cannot take a super')
  team('Blaze',false,1,'Volt');receive(cpu);place(cpu,650);cpu.hold=.8
  simulateAI(1);check(owner===cpu&&cpu.uses===2,'AI needs charge')
  earn(cpu,10,'TEST');simulateAI(1)
  check(ball?.special==='Lightning'&&cpu.uses===1&&!cpu.charge,'AI spends charge')
  // Z can spend a shared meter for the partner at either end.
  team('Jet',true)
  const scorer=mate(human)
  check(scorer.name==='Volt','second handler')
  place(scorer,560);receive(scorer,human);earn(scorer,10,'TEST');tap('KeyZ')
  check(ball?.special==='Lightning'&&ball.p===scorer&&human.uses===1,'teammate shot costs team charge')
  advance(.52)
  check(human.score===3&&human.assists===1&&!human.charge,'teammate shot has no super rebate')
  lineup=['Volt','Jet','Onyx','Blaze'].map(byName);init();setup(1)
  const rimGuard=mate(human)
  earn(human,10,'TEST');tap('KeyZ')
  check(rimGuard.shield===4&&human.uses===1&&!human.charge,'teammate protects hoop')
  team('Jet',true)
  receive(cpu);cpu.x=human.x+97;cpu.hold=.8
  tap('KeyL');advance(.08)
  check(human.transition,'fast break window')
  receive(cpu);receive(human)
  score(human,2)
  check(human.charge===2&&!human.transition,'turnover clears steal bonus')
  team('Volt',true)
  const board=mate(human)
  rimOut(board);recoverBall(human)
  check(!human.charge,'same team rebound')
  team('Jet');receive(cpu);cpu.hold=.6;cpu.x=human.x+95
  tap('KeyL')
  for(let i=0;owner===cpu&&i<30;i++)advance(step)
  check(owner===human&&cpu.stunned===.5,'stun starts at contact')
  const x=cpu.x
  for(let i=0;i<59;i++){
    jump(cpu);steal(cpu);advance(step)
  }
  check(cpu.stunned&&grounded(cpu)&&cpu.x===x&&!cpu.reach&&owner===human,'no counter-steal during stun')
  advance(step);jump(cpu)
  check(!cpu.stunned&&cpu.v<0,'can jump after recovery')
  console.log('PASS · '+tests+' checks across '+roster.length+' signatures, both formats and both halves')
}
