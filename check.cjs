const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const {pathToFileURL}=require('node:url')
const {browser,sandbox}=require('./browser.cjs')
const modeName=process.argv[2]||'test'
const viewports={'small':'900,600','victorySmall':'900,600','wide':'1550,880','cupRoundSmall':'900,600'}
const layouts={
  home:'',
  experimental:'$("#experimentalTab").click()',
  rushMenu:'$("#challenge").click()',
  rushPlay:'startChallenge(2);down("KeyD");advance(.83)',
  rushGuide:'$("#challenge").click();$("#rushHow").click();$("#rushNext").click();$("#rushNext").click()',
  silk:'$("#teams").click();browse(10)',
  ghost:'lineup=[10,1,2,3];begin();setup(0);human.x=560;cpu.x=775;human.charge=10;tap("KeyZ");advance(.26)',
  rushClear:'startChallenge(10);challenge.wave=8;challenge.wavesDone=7;beginRushWave();challenge.waveCleared=rushCount();resetRushPossession();finishRushWave(2);advance(.53)',
  rushFinish:'startChallenge(0);challenge.wave=5;beginRushWave();challenge.waveCleared=rushCount();resetRushPossession();human.x=995;advance(.1)',
  rushElite:'startChallenge(2);Object.assign(challenge,{wave:12,wavesDone:11,buckets:11,bestChain:4,score:203,bank:2});beginRushWave();advance(.57)',
  rushTrio:'startChallenge(3);Object.assign(challenge,{wave:10,wavesDone:9,buckets:9,bestChain:3,score:162,bank:1});beginRushWave();down("KeyD");advance(.51)',
  rushEnd:'startChallenge(2);Object.assign(challenge,{wave:6,wavesDone:5,cleared:16,score:41,buckets:5,bestChain:3,lives:0});endChallenge()',
  cupLeaderboard:'$("#tournament").click();$("#tipOff").click();begin();Object.assign(human,{score:9,points:9,fieldGoals:3,fieldGoalAttempts:5,threes:3,threeAttempts:5});finishMatch();$("#cupLeaderboard").click()',
  cupLost:'$("#tournament").click();$("#tipOff").click();cup.index=2;begin();Object.assign(cpu,{score:13,points:13,fieldGoals:5,fieldGoalAttempts:8,threes:3,threeAttempts:5});human.score=9;finishMatch()',
  cup:'$("#tournament").click();$("#tipOff").click()',
  squad:'$("#tournament").click()',
  victory:'begin();human.score=17;cpu.score=12;Object.assign(human,{points:11,threes:3,threeAttempts:4,fieldGoals:4,fieldGoalAttempts:6});Object.assign(mate(human),{points:6,dunks:2,fieldGoals:3,fieldGoalAttempts:5});Object.assign(cpu,{points:8,threes:2,threeAttempts:5,fieldGoals:3,fieldGoalAttempts:8});Object.assign(mate(cpu),{points:4,rebounds:4,fieldGoals:2,fieldGoalAttempts:6});finishMatch()',
  roundWin:'$("#tournament").click();$("#tipOff").click();begin();Object.assign(human,{score:15,points:9,threes:3,threeAttempts:5,fieldGoals:3,fieldGoalAttempts:7,assists:3});Object.assign(mate(human),{points:6,dunks:2,fieldGoals:3,fieldGoalAttempts:4});cpu.score=10;finishMatch()',
  cupRoundSmall:'$("#tournament").click();$("#tipOff").click();begin();Object.assign(human,{score:15,points:9,threes:3,threeAttempts:5,fieldGoals:3,fieldGoalAttempts:7,assists:3});Object.assign(mate(human),{points:6,dunks:2,fieldGoals:3,fieldGoalAttempts:4});cpu.score=10;finishMatch()',
  victorySmall:'begin();human.score=3;cpu.score=0;Object.assign(mate(human),{points:3,threes:1,threeAttempts:2,fieldGoals:1,fieldGoalAttempts:2});finishMatch()',
  soloWin:'setSize(false);lineup=[9,2,3,4];begin();human.score=12;cpu.score=10;human.points=12;human.dunks=3;human.blocks=1;finishMatch()',
  medalCase:'begin();human.score=3;human.points=3;human.threes=1;finishMatch();mainMenu();$("#guide").click();$("#stats").click();$("[aria-controls=medalCase]").click()',
  loss:'begin();human.score=3;cpu.score=6;finishMatch()',
  trophy:'$("#tournament").click();$("#tipOff").click();cup.index=2;begin();human.score=18;cpu.score=12;human.points=8;mate(human).points=10;human.assists=4;mate(human).steals=3;finishMatch()',
  settings:'$("#settings").click()',
  tactics:'$("#settings").click();$("#tacticTab").click();$("[data-play=cut]").click()',
  paused:'begin();setup(0);tap("Escape")',
  pop:'begin(true);offense[0]="pop";setup(0);human.x=705;cpu.x=820;mate(cpu).x=1240;mate(human).x=875;tap("KeyE");advance(.66)',
  recover:'begin();setup(1);owner.x=885;owner.hold=.6;tap("KeyL");advance(.35)',
  rattle:'begin();setup(0);human.x=human.target-500;cpu.x=200;mate(cpu).x=120;shoot(human);ball.vx=(human.target-21-ball.x)/ball.duration;advance(.99)',
  scoop:'begin();setup(0);human.x=human.target;cpu.x=human.x-230;shoot(human);advance(.24)',
  courts:'$("#settings").click()',
  pier:'$("#settings").click();info.querySelectorAll("[data-venue]")[1].click();$("#done").click();begin();setup(0);clock=4.98;advance(.06)',
  dome:'$("#settings").click();info.querySelectorAll("[data-venue]")[2].click();$("#done").click();begin();secondHalf();setup(1);clock=3.14;advance(.25)',
  shield:'$("#settings").click();info.querySelectorAll("[data-venue]")[2].click();$("#done").click();begin();secondHalf();setup(0);cpu.charge=10;human.charge=10;human.x=930;activate(mate(cpu));tap("KeyZ");advance(.25)',
  cards:'chooseTeams();browse(7)',
  solo:'setSize(false);chooseTeams();browse(6)',
  stun:'begin();setup(1);owner.x=551;owner.hold=.7;owner.delay=1;owner.from=mate(owner);Math.random=()=>.01;tap("KeyL");advance(.15)',
  halftime:'begin();setup(1);clock=.1;advance(1.81);draw()',
  whistle:'begin();setup(1);clock=.1;advance(.77);draw()',
  screen:'begin(true);human.x=705;cpu.x=820;mate(cpu).x=1240;mate(human).x=494;tap("KeyE");advance(.77)',
  hesi:'begin(true);human.x=780;cpu.x=908;down("ShiftLeft");Math.random=()=>.51;tap("KeyS");advance(.19)',
  legend:'$("#settings").click();document.querySelectorAll("[data-level]")[6].click()',
  switching:'$("#settings").click();$("#controlsTab").click();$("#switchPlayer").click();$("#done").click();begin(true);tap("Tab");advance(.14)',
  controlPanel:'$("#settings").click();$("#controlsTab").click()',
  defense:'$("#settings").click();$("#tacticTab").click();$("[data-page=defense]").click()',
  protect:'begin(true);setup(0);down("ShiftLeft");down("KeyD");advance(.48)',
  flip:'$("#teams").click();browse(3);$("#flipCard").click()',
  net:'begin();setup(0);human.charge=10;tap("KeyZ");advance(.61)',
  steal:'begin();setup(1);owner.x=592;owner.hold=.32;owner.from=mate(owner);Math.random=()=>.01;tap("KeyL");advance(.13)',
  inbound:'begin();setup(0,true);advance(.15)',
  contest:'begin();setup(1);owner.x=646;tap("Space");tap("KeyK");advance(.25)',
  block:'begin();setup(1);owner.x=654;tap("Space");tap("KeyL");advance(.21)',
  oop:'begin(true);mate(human).x=1245;cpu.x=225;mate(cpu).x=320;down("KeyW");tap("KeyK");tap("KeyL");advance(.98)',
  box:'begin();setup(1);owner.x=610;shoot(owner);down("ShiftLeft");advance(.3)',
  small:'chooseTeams()',
  wide:'begin();advance(.16);tap("Space");advance(.47)',
  lineup:'chooseTeams()',
  stats:'begin();$("#guide").click();$("#stats").click()',
  help:'$("#guide").click()',
  moves:'$("#moves").click()',
  demoSteal:'$("#guide").click();$("[data-demo=steal]").click();$("#demoPause").click();paintShowcase($("#showcase canvas").getContext("2d"),roster[0],"steal",.754)',
  court:'begin(true);advance(1.8)',
  cross:'begin(true);tap("KeyD");advance(.09);tap("KeyD");advance(.18);tap("KeyA");advance(.125)',
  guard:'begin();setup(1);owner.x=630;down("ShiftLeft");down("KeyK");advance(.26)',
  fade:'begin(true);tap("Space");down("KeyA");advance(.39);tap("KeyL");advance(.08)',
  lob:'begin(true);advance(1.6);down("KeyW");tap("KeyK");advance(.23)',
  shot:'begin(true);tap("Space");advance(.40);tap("KeyL");advance(.085)',
  end:'begin();advance(90)',
  heat:'startDrill("heat",0);human.x=drill.spot;advance(.3);tap("Space");advance(.33)',
  heatGuard:'startDrill("heat",8);drill.rack=2;drill.ballNo=3;drill.heat=6;drill.score=64;drill.spec.possession(drill);human.x=drill.spot;advance(.75)',
  heatMenu:'$("#experimentalTab").click();$("[data-drill=heat]").click()',
  heatEnd:'startDrill("heat",0);Object.assign(drill,{score:87,made:11,shots:14,perfect:6,bestStreak:5,rack:2,time:.05});advance(1.2)',
  lock:'startDrill("lock",3);advance(1.35);down("ShiftLeft");advance(.4)',
  lockMenu:'$("#experimentalTab").click();$("[data-drill=lock]").click()',
  lob:'startDrill("lob",0);drill.wave=2;drill.spec.possession(drill);advance(1.5)',
  lobMenu:'$("#experimentalTab").click();$("[data-drill=lob]").click()',
  cupSemi:'$("#tournament").click();$("#tipOff").click();begin();human.score=15;cpu.score=11;finishMatch();$("#resume").click()',
  cupSolo:'setSize(false);$("#tournament").click();$("#tipOff").click()',
  novaCard:'chooseTeams();browse(11)',
  test:''
}
function spotlight(id,delta,start=545,team=false){
  return 'lineup=['+id+','+(id===1?0:1)+',2,3];setSize('+team+');begin();setup(0);human.x=human.target-'+start+';'+
    'cpu.x=380;earn(human,10,"DUNK");human.gain=null;tap("KeyZ");advance('+delta+')'
}
layouts.meteor=spotlight(1,.34)
layouts.solar=spotlight(4,.27)
layouts.skywalk=spotlight(5,.46)
layouts.step=spotlight(7,.25,260)
layouts.freeze=spotlight(6,.38,555,true)
layouts.supernova=spotlight(11,.5,500)+';tap("Space");advance(.3)'
layouts.ready='begin();setup(0);human.charge=10;advance(.3)'
layouts.readyaway='begin();setup(1);human.charge=10;advance(.3)'
if(!Object.hasOwn(layouts,modeName))throw Error('Unknown scene')
const dir=fs.mkdtempSync(path.resolve('check-'))
const html=fs.readFileSync('index.html','utf8').replace('<title>',`<base href="../"><script>
let failure=''
window.onerror=(msg,file,line)=>{failure=msg+' on line '+line;document.title='FAIL '+failure}
let seed=73
Math.random=()=> (seed=seed*16807%2147483647)/2147483647
</script><title>`)
const scenario=modeName==='test'?'('+tests.toString()+')()':layouts[modeName]
const page=html.replace('</body>',`<script>
// Preload every court for the synchronous scenarios that exercise all venues.
venues.forEach((_,i)=>requestCourt(i))
const down=code=>dispatchEvent(new KeyboardEvent('keydown',{code,cancelable:true}))
const up=code=>dispatchEvent(new KeyboardEvent('keyup',{code}))
function tap(code){down(code);up(code)}
function advance(t){for(let i=0;i<Math.round(t/step);i++)tick(step)}
onload=()=>{
  if(failure)return
  try{
    ${scenario}
    if(mode==='play')draw()
    if(mode==='end'){
      // Capture one settled frame rather than the first beat of the entrance.
      for(const animation of document.getAnimations())if(isFinite(animation.effect.getComputedTiming().endTime))animation.finish()
      if(!$('#ceremony').hidden){
        paintVictory(2.52)
        lastCelebration=Infinity
      }
    }
    if('${modeName}'==='test'){
      const t=elapsed
      document.title='Waiting for frame · '+document.title
      requestAnimationFrame(()=>{
        if(!failure && elapsed>t)document.title=document.title.replace('Waiting for frame','PASS animated')
        mode='snapshot'
      })
    }else{
      if(mode==='play')mode='snapshot'
      if(!failure)document.title='PASS '+document.title
    }
  }catch(e){document.title='FAIL '+e.stack}
}
</script></body>`)
try{
  const file=path.join(dir,'scene.html')
  fs.writeFileSync(file,page)
  const output=path.resolve(modeName==='test'&&!process.argv.includes('--review')?'preview.png':'review-'+modeName+'.png')
  const result=cp.spawnSync(browser,[
    ...sandbox,'--headless','--no-first-run','--disable-background-networking','--disable-gpu','--disable-extensions',
    '--user-data-dir='+dir,'--virtual-time-budget=750','--window-size='+(viewports[modeName]||'1200,800'),
    '--screenshot='+output,'--dump-dom',pathToFileURL(file).href
  ],{encoding:'utf8',timeout:45000,windowsHide:true})
  const report=result.stdout?.match(/<title>([\s\S]*?)<\/title>/)?.[1]
  console.log(modeName,result.error||report||result.stderr?.slice(-700)||result.status)
  if(result.status!==0||!report?.startsWith('PASS')||report.includes('FAIL'))process.exitCode=1
}finally{
  if(path.dirname(fs.realpathSync(dir))===fs.realpathSync('.')&&path.basename(dir).startsWith('check-')){
    fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})
  }
}

function tests(){
  let total=0
  function check(ok,label){
    if(!ok)throw Error(label+' (after '+total+' checks)')
    total++
  }
  const click=sel=>document.querySelector(sel).click()
  const pick=id=>{$('#pips').children[id].click();click('#assign')}
  const fresh=(two=false,training=false)=>{
    cup=null;gameLength=60;lineup=[0,1,2,3];setSize(two);practice=training;init();show('play')
  }
  const oldRand=Math.random
  check(hasArt(spriteSheet)&&backgrounds.every(hasArt),'all compressed art loaded')
  check(!$('#home').hidden,'home')
  click('#guide');check(info.open,'rules');info.close()
  click('#moves');check($('#sheet').textContent.includes('Step-through'),'moves');info.close()
  click('#guide');click('#stats');check($('tbody').rows.length===roster.length,'ratings');info.close()
  click('#settings')
  check(info.querySelectorAll('[data-venue]').length===3,'court picker')
  click('[data-venue="1"]');click('#done')
  check(!info.open&&venue===1&&venues[venue].name==='Pacific Pier','pier selection')
  click('#teams')
  check(mode==='lineup'&&$('#slots').children.length===5,'2v2 editor')
  click('#lineupTactics')
  check(info.open&&!$('#tacticPanel').hidden&&!$('#offenseGrid').hidden,'team lobby tactics shortcut')
  click('[data-page="defense"]')
  check(!$('#defenseGrid').hidden,'team lobby defense tab')
  click('#done')
  check(mode==='lineup'&&focusId===0&&!info.open,'return from tactics to current draft')
  check(deck.children.length===roster.length&&$('#scout').children.length===7,'cards and stats')
  for(const p of roster){
    browse(p.frame)
    const active=$('.collectible[data-distance="0"]')
    active.click()
    const reverse=active.querySelector('.cardBack')
    check(flipped&&reverse.textContent.includes(powers[p.power].when)&&reverse.textContent.includes('10 charge'),'card instructions '+p.name)
    check(reverse.scrollHeight<=reverse.clientHeight+1,'super text fits '+p.name)
    click('#flipCard')
    check(!flipped&&focusId===p.frame,'return to portrait '+p.name)
    check(active.textContent.includes(p.name)&&$('#signature').textContent.includes(powers[p.power].name),'player card '+p.name)
    check($('#scout').textContent.includes(secondJumpDelay(p).toFixed(2)+'s to jump again'),'card recovery time '+p.name)
    check([...$('#scout').querySelectorAll('b')].map(el=>+el.textContent).join()===rating(p).join(),'visible stats '+p.name)
    check($('#lineup').scrollHeight<=$('#lineup').clientHeight+1&&$('#profile').scrollWidth<=$('#profile').clientWidth+1,'fit '+p.name)
  }
  tap('ArrowRight');check(focusId===0,'keyboard wraps')
  click('#previous');check(focusId===roster.length-1,'back wraps')
  click('[data-player="0"]');check(focusId===0,'side card')
  const drag=(type,x)=>deck.dispatchEvent(new PointerEvent(type,{isPrimary:true,pointerId:1,clientX:x}))
  drag('pointerdown',380);drag('pointermove',220);drag('pointerup',210)
  check(focusId===1&&lineup[0]===0,'swipe to preview')
  deck.dispatchEvent(new WheelEvent('wheel',{deltaY:-50,cancelable:true}))
  check(focusId===0,'scroll carousel')
  tap('Space');check(activeSlot===2,'keyboard confirm')
  click('[data-slot="2"]');pick(4)
  pick(5);pick(2)
  check(lineup.join()==='0,5,4,2','both teams')
  click('[data-slot="0"]');pick(5)
  check(lineup.join()==='5,0,4,2','swap')
  click('#tipOff')
  check(players.map(p=>p.name).join()==='Echo,Volt,Sunny,Jet','lineup played')
  tap('Escape');check(mode==='pause','pause')
  click('#editTeams');click('#shuffle');click('#lineup [data-mode="1"]')
  check($('#lineupTactics').hidden,'no teammate tactics shortcut in singles')
  click('#back')
  check(mode==='pause'&&doubles&&lineup.join()==='5,0,4,2','cancel changes')
  click('#quit');click('#home [data-mode="1"]');click('#go')
  check(players.length===2&&tip!==0,'1v1 start')
  advance(.7);tap('Space');advance(.6);check(owner===human,'jump ball')

  fresh();Math.random=()=>.01
  const low=accuracy(human);tap('Space');advance(.4)
  check(accuracy(human)>low&&low>0,'timing')
  tap('KeyL');check(ball?.points===3,'L three');advance(1.1)
  check(human.score===3&&human.points===3,'three')
  check(human.fieldGoals===1&&human.fieldGoalAttempts===1&&human.threeAttempts===1,'three shooting totals')
  fresh();human.x=1050;cpu.x=300;tap('ArrowUp');advance(2*human.jump/gravity-.035)
  check(owner===human&&!grounded(human),'still in air');advance(.05);check(ball?.points===2&&grounded(human),'landing release')
  advance(.9);check(human.score===2,'two')
  fresh();human.x=1250;cpu.x=420;tap('Space');advance(.1);tap('KeyX');advance(.43)
  check(human.score===2,'dunk')
  check(human.fieldGoals===1&&human.fieldGoalAttempts===1&&human.threeAttempts===0,'dunk is one field goal')
  fresh();cpu.x=580;receive(cpu);cpu.hold=.3;tap('KeyL')
  check(owner===cpu&&human.reach>0,'steal windup')
  advance(.09)
  check(owner===human&&human.steals===1&&human.reach>0,'visible steal follow through')
  const stunnedX=cpu.x
  advance(.41);check(cpu.stunned>0&&cpu.x===stunnedX&&!cpu.hands,'AI stagger')
  advance(.1);check(!cpu.stunned,'AI recovers after half a second')
  fresh();human.hold=.7;cpu.x=580;steal(cpu);advance(.07)
  const stuck=human.x
  down('KeyD');tap('Space');tap('KeyL');advance(.42)
  check(owner===cpu&&human.stunned&&human.x===stuck&&grounded(human)&&!human.reach,'human stagger prevents retaliation')
  advance(.13);up('KeyD')
  check(!human.stunned&&human.x>stuck,'movement resumes')
  fresh();cpu.x=576;receive(cpu);shoot(cpu);tap('Space');tap('KeyL');advance(.05)
  check(banner.label==='BLOCK!','block')
  check(cpu.fieldGoalAttempts===1&&!cpu.fieldGoals,'blocked shot is an attempt')
  fresh();cpu.x=296;human.x=213;receive(cpu)
  tap('Space');tap('KeyL');advance(.13);cpu.x=296;cpu.y=544;cpu.vx=0;shoot(cpu);advance(.12)
  check(!cpu.slam&&banner.label==='DENIED!','dunk block')
  check(cpu.fieldGoalAttempts===1&&!cpu.fieldGoals,'blocked dunk is an attempt')
  fresh();tap('Space');down('KeyA');advance(.38);tap('KeyL');up('KeyA')
  check(ball.fade,'lean back');advance(1.15)
  check(human.score===3&&banner.label.includes('FADEAWAY'),'fadeaway call')
  fresh();Math.random=()=>.999;tap('KeyL');advance(2.1)
  check(human.score===0&&owner,'rebound')
  check(human.fieldGoalAttempts===1&&!human.fieldGoals,'miss is an attempt')
  fresh(true,true);tap('KeyK');check(ball.to===mate(human)&&!ball.lob,'K pass')
  advance(.33);check(owner===mate(human),'catch')
  down('KeyW');tap('KeyK');up('KeyW')
  check(ball.to===human&&ball.lob,'lob call');advance(.55);check(owner===human,'lob catch')
  fresh(true,true);tap('KeyK');advance(.31);Math.random=()=>.01;shoot(owner);advance(1.1);Math.random=()=>.999
  check(human.score===3&&human.assists===1&&mate(human).points===3,'assist')

  function lane(lob,jumpNow){
    fresh(true);cpu.x=980;mate(cpu).x=390;mate(human).x=110
    human.x=685;receive(cpu);pass(cpu,lob)
    down('KeyK');if(jumpNow)tap('Space')
    advance(lob?.74:.49);up('KeyK')
  }
  lane(false,false);check(owner===mate(cpu),'standing in lane alone does not intercept')
  lane(true,false);check(owner===mate(cpu),'lob clears standing defender')
  lane(true,true);check(owner===mate(cpu),'jump in midcourt leaves receiver open')
  for(const [dx,press,pick] of [[32,false,false],[32,true,true],[109,false,false],[109,true,true],[205,true,false]]){
    fresh(true);cpu.x=980;mate(cpu).x=390;mate(human).x=110
    human.x=390+dx;receive(cpu);pass(cpu)
    ball.age=ball.duration-.15
    if(press)tap('KeyL')
    advance(.16)
    check(!cpu.stunned&&!mate(cpu).stunned,'no stun on a pass')
    check(owner===(pick?human:mate(cpu)),'coverage '+dx+' swipe '+press)
  }
  for(const timed of [false,true]){
    fresh(true);cpu.x=980;mate(cpu).x=390;mate(human).x=110
    human.x=675;receive(cpu);pass(cpu)
    down('KeyA');advance(.32)
    if(timed)tap('KeyL')
    advance(.165);up('KeyA')
    check(owner===(timed?human:mate(cpu)),'moving closeout, timed swipe '+timed)
  }
  fresh(true,true);mate(human).x=1245;cpu.x=225;mate(cpu).x=320
  down('KeyW');tap('KeyK');up('KeyW');tap('KeyL')
  advance(ball.duration+.02)
  check(mate(human).slam?.oop,'lob caught above the floor')
  advance(.41)
  check(human.score===2&&human.assists===1&&banner.label.includes('ALLEY-OOP'),'alley-oop finish')
  check(!human.fieldGoalAttempts&&mate(human).fieldGoalAttempts===1&&mate(human).fieldGoals===1,'alley-oop counts only for finisher')
  fresh();human.x=700;cpu.x=823;receive(cpu)
  down('KeyK');down('ShiftLeft');advance(.12)
  const pressure=accuracy(cpu)
  check(human.hands&&human.stance,'defense controls')
  up('KeyK');userIntent()
  check(!human.hands&&pressure<accuracy(cpu),'pressure')
  check(cpu.x-human.x>=100,'stance stops dribble')
  skill(cpu,'dash',-1);advance(.2)
  check(cpu.x<human.x,'sprint beats stance')

  fresh(false,true);cpu.x=604;advance(.18)
  down('KeyD');advance(.16);up('KeyD')
  check(human.x<cpu.x&&cpu.stance,'AI stance')
  tap('KeyD');advance(.2);check(human.x>cpu.x,'dash past AI')
  const reached=human.x;tap('KeyA');advance(.11)
  check(human.move?.name==='cross'&&human.x<reached,'crossover')
  tap('KeyS');advance(.09);check(human.fake>0,'pump fake')
  tap('KeyD');advance(.2)
  check(human.move?.name==='step'&&human.x>reached,'step through')
  fresh(false,true)
  for(const key of 'AADSA'){tap('Key'+key);advance(.12)}
  check(human.move?.name==='step'&&human.vx<0,'mirrored chain')
  fresh(false,true);down('KeyW');tap('KeyD');advance(.12)
  check(human.move?.name==='spin'&&human.vx>0,'spin')
  tap('KeyR');check(!human.move&&owner===human&&clock===60,'practice reset')
  Math.random=oldRand
  for(const two of [false,true])for(let id=0;id<roster.length;id++){
    lineup=[0,1,2,3].map(i=>(i+id)%roster.length)
    setSize(two);practice=false;init();show('play')
    tap('KeyZ');advance(.2)
    check(owner===human&&!human.charge&&human.uses===2&&cpu.charge===0,human.name+' no free opening special')
    for(let i=0;i<560&&mode==='play';i++){
      if(owner===human&&!resetTime&&human.hold>.4){
        if(grounded(human))tap('Space')
        else if(human.v>-200)tap('KeyL')
      }
      advance(.2)
      if(mode==='halftime')click('#done')
      if(i%20===0)draw()
    }
    check(mode==='end'&&cpu.score>0,human.name+' full match '+two)
    check([cpu,human].every(m=>m.charge>=0&&m.charge<=10&&m.uses>=0&&m.uses<=2),'team super bounds')
    check(players.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)),'positions')
    check(players.filter(p=>p.team===1).reduce((s,p)=>s+p.points,0)===cpu.score,'opponent totals')
  }
  fresh();secondHalf();human.x=995;human.charge=10;clock=.05;tap('KeyZ');advance(2);check(mode==='end'&&human.score===3,'buzzer')
  click('#resume');check(mode==='play'&&clock===30&&half===1,'rematch')
  tap('Escape');click('#quit');click('#teams');click('#lineup [data-mode="2"]')
  click('[data-slot="2"]');pick(5);click('#lineupDrill')
  check(practice&&mode==='play'&&mate(human).name==='Echo','practice lineup')
  fresh(true,true);down('KeyD');advance(3.5);up('KeyD')
  check(mate(human).x>human.x+200,'cut past a stopped drive')
  check(clock===60,'practice is untimed')
  click('#guide');click('#stats');check(mode==='pause'&&info.open&&info.querySelectorAll('table').length===2,'live stats')
  check(info.scrollHeight<=info.clientHeight+1,'full box score fits '+info.scrollHeight+'/'+info.clientHeight)
  info.close();tap('Escape')
  check(mode==='play','resume')
  fresh()
  cpu.x=555;receive(cpu);cpu.hold=.5;cpu.delay=1
  const pointBlank=canStrip(human,cpu)
  cpu.x=610;check(pointBlank&&!canStrip(human,cpu),'close steal bonus')
  cpu.x=555;skill(cpu,'spin',-1);check(!canStrip(human,cpu),'spin protection')
  cpu.move=null;Math.random=()=>.01
  tap('KeyL')
  for(let i=0;i<7;i++){advance(.082);tap('KeyL')}
  check(owner===human&&!ball,'steal spam keeps possession')
  // Make space before the defender reaches back in. Steal rolls here always succeed.
  down('KeyA')
  for(let i=0;i<3;i++){advance(.2);tap('KeyL')}
  up('KeyA')
  check(owner===human&&!ball&&human.x<300,'steady defensive taps still protected while moving')
  advance(.25);tap('KeyL')
  check(!!ball?.live,'shoot after quiet interval')
  fresh()
  cpu.x=572;receive(cpu);shoot(cpu);tap('Space');tap('KeyL');advance(.05)
  check(owner===null&&ball.blocked&&human.blocks===1,'block stays loose')
  cpu.evaded=1
  ball.x=human.x;ball.y=human.y-70;ball.vx=0;ball.vy=0;ball.age=.25
  advance(step);tap('KeyL')
  check(owner===human&&human.rebounds===1,'block rebound protection')
  fresh();cpu.x=597;shoot(human);down('ShiftLeft');advance(.1)
  const pinX=cpu.x;advance(.28)
  check(human.boxing&&cpu.pinned&&cpu.x===pinX,'box out')
  up('ShiftLeft');advance(.09);check(!cpu.pinned&&cpu.x!==pinX,'release box out')
  for(const sign of [-1,1]){
    fresh();cpu.x=human.x+sign*102;shoot(human)
    down('ShiftLeft');down(sign>0?'KeyD':'KeyA');advance(.21)
    check(cpu.pinned&&sign*(cpu.x-485)>144&&gap(cpu,human)>95,'push opponent '+sign)
  }
  fresh();cpu.x=human.x+100;shoot(human);jump(cpu)
  down('ShiftLeft');down('KeyD');advance(.1)
  check(!cpu.pinned&&!human.boxing,'no box out against jumper')
  fresh();cpu.x=365;cpu.y=floor-130;cpu.v=-180;recoverBall(cpu);advance(.1)
  check(ball?.live&&ball.p===cpu&&cpu.y<floor,'AI aerial second chance')
  fresh();cpu.x=214;cpu.y=floor-120;cpu.v=75;recoverBall(cpu);advance(.04)
  check(cpu.slam&&cpu.y<floor,'AI putback dunk')
  fresh();human.x=1245;cpu.x=1272;cpu.hands=true
  cpu.y=human.y=floor-148
  const guarded=accuracy(human),pressureAtRim=paintPressure(human)
  cpu.x=600
  check(guarded<accuracy(human)&&dunkChance(human,pressureAtRim,false)<.55,'close defense')
  cpu.x=1325;check(!paintPressure(human),'standing under the basket cannot contest')
  cpu.x=1272;Math.random=()=>.99;shoot(human);advance(.41)
  check(human.score===0&&!owner&&!ball.live,'contested miss')
  fresh();human.x=240;cpu.x=370;receive(cpu);human.stance=true
  cpu.plan=.42;cpu.hold=1;cpu.delay=.4
  runOffense(cpu);check(cpu.retreat&&cpu.v<0,'guarded AI pulls up')
  fresh(true,true)
  advance(.65);check(mate(human).call>0,'calls for ball')
  tap('KeyK');tap('KeyL')
  check(ball.shootOnCatch,'in-flight order')
  advance(.34);check(owner?.ordered&&owner.v<0,'catch and shoot')
  advance(.42);check(ball?.live&&ball.p===mate(human),'partner release')
  fresh(true,true);tap('KeyK');advance(.35);tap('KeyL');advance(.43)
  check(ball?.live&&ball.p===mate(human),'order after catch')
  Math.random=oldRand
  fresh(true)
  human.charge=10;tap('KeyZ');advance(.61)
  check(ball.swish&&ball.y>rim&&ball.y<rim+54,'ball in net')
  setup(0);receive(mate(human));tap('KeyZ')
  check(owner===mate(human)&&human.uses===1&&!human.charge,'shared meter')
  secondHalf()
  check(human.side===-1&&human.target===hoop&&human.uses===1&&human.score===3,'switch teams and retain score')
  human.x=995;human.charge=10;tap('KeyZ');advance(.61)
  check(human.uses===0&&human.score===6&&cpu.score===0&&ball.x===hoop,'left hoop allocation')
  setup(0);receive(mate(human));earn(human,10,'TEST');tap('KeyZ')
  check(owner===mate(human)&&cpu.uses===2,'two-use limit across halves')
  for(const team of [0,1])for(const period of [1,2]){
    fresh(true)
    if(period===2)secondHalf()
    score(players[1-team],2);advance(1.07)
    check(owner===activePlayer(team)&&Math.abs(owner.x-(owner.side===1?hoop:width-hoop))<5,'baseline after score '+team+' H'+period)
  }
  fresh();setup(0,true);human.y=floor-160;human.v=0
  const heave=accuracy(human)
  human.x=human.target-arc
  check(heave<.20&&accuracy(human)>.8,'baseline heave penalty')
  fresh();cpu.x=610;receive(cpu);cpu.y=floor-145
  const clearShot=accuracy(cpu)
  tap('Space');tap('KeyK')
  check(human.hands&&human.contestTime&&!human.guard&&accuracy(cpu)<clearShot-.3,'jump K pressure')
  fresh();cpu.x=610;receive(cpu);cpu.y=floor-145
  Math.random=()=>.58;shoot(cpu)
  const beforeVelocity=ball.vx
  tap('Space');tap('KeyK');advance(.04)
  check(ball.live&&ball.vx!==beforeVelocity&&!human.blocks,'late hands up contest')
  Math.random=oldRand
  fresh(true,true)
  offense[0]='three';setup(0);advance(2.2)
  check(distance(mate(human))>=arc&&distance(mate(human))<arc+70,'spot up at arc')
  offense[0]='cut';setup(0);advance(2.6)
  check(inOopRange(mate(human)),'cut into lob range')
  offense[0]='roll';setup(0);cpu.x=610;mate(human).x=684;tap('KeyE');advance(.05)
  check(cpu.screened&&mate(human).settingPick&&!cpu.stance,'screen frees handler while planted')
  advance(.48);check(mate(human).rolling&&!mate(human).settingPick,'release the pick before rolling')
  advance(2);check(inOopRange(mate(human)),'roll after screen')
  tap('Escape')
  const pausedAt=elapsed
  click('#editTactics')
  check(info.open&&!$('#tacticPanel').hidden&&!$('#offenseGrid').hidden,'edit tactics opens from pause')
  check(info.scrollHeight<=info.clientHeight+1&&info.scrollWidth<=info.clientWidth+1,'both lists of plays fit')
  click('[data-team="0"][data-play="pop"]');click('#done');advance(.8)
  check(mode==='pause'&&playCall[0]==='pop'&&elapsed===pausedAt,'tactic edit keeps match paused')
  click('#resume')
  setup(0);human.x=740;cpu.x=860;mate(human).x=946;tap('KeyE');advance(.55)
  check(mate(human).popping&&!mate(human).rolling,'pick and pop releases away from the rim')
  advance(1.35)
  check(distance(mate(human))>=arc,'pop to the three-point line')
  for(const period of [1,2]){
    offense[0]='three';fresh(true,true)
    if(period===2)secondHalf()
    setup(0)
    const handler=human,roller=mate(handler),help=mate(cpu)
    handler.x=mid;cpu.x=mid+handler.side*120;help.x=mid+handler.side*448
    roller.x=mid-handler.side*204
    tap('KeyE')
    check(roller.seekingPick&&roller.pick.mark===cpu&&!cpu.screened,'E tracks the on-ball defender')
    const start=roller.x
    advance(.15)
    check((roller.x-start)*handler.side>30&&!cpu.screened&&!help.screened,'teammate travels to the screen')
    for(let i=0;i<200&&!cpu.screened;i++)advance(step)
    check(cpu.screened&&roller.settingPick&&grounded(roller)&&gap(cpu,roller)<=106,'contact plants the screen')
    check(help.mark===handler&&cpu.mark===roller&&help.switchTime>0,'help switches onto handler')
    const planted=roller.x,frozen=cpu.x
    const direction=handler.side>0?'KeyD':'KeyA'
    down(direction);advance(.35)
    check(roller.x===planted&&cpu.x===frozen&&(handler.x-frozen)*handler.side>0,'drive past a planted pick')
    up(direction);advance(.12)
    check(roller.rolling&&playCall[0]==='three','roll overrides play for one possession')
    tap('KeyE');check(!roller.pick,'no chained stuns')
    setup(0)
    check(!roller.rolling&&!roller.settingPick&&playCall[0]==='three','return to selected play')
    tap('KeyE');tap('KeyK')
    check(!roller.pick&&!roller.settingPick&&ball.to===roller,'pass cancels a pending screen')
  }
  fresh();tap('KeyE')
  check(owner===human&&!cpu.screened,'1v1 ignores screen')
  tap('Escape');click('#editTactics')
  check(info.open&&!$('#defenseGrid').hidden&&!$('#offenseGrid')&&
    info.querySelectorAll('[data-team="1"][data-plan]').length===4,'local 1v1 offers opponent defense')
  const planBefore=defense[1]
  click('[data-team="1"][data-plan="full"]')
  check(coveragePlan[1]==='full','in-game defensive adjustment')
  click('[data-team="1"][data-plan="'+planBefore+'"]')
  click('#done');click('#resume')
  fresh(true);setup(1);tap('KeyE')
  check(!mate(human).pick&&!mate(cpu).pick,'defender cannot request a screen')
  fresh(true,true);tap('KeyE');advance(.04)
  check(mate(human).pick,'screen starts with alternate tactic')
  setup(0);receive(mate(human));mate(human).x=mid;cpu.x=mid+111;human.x=mid+181
  down('ShiftLeft');advance(.04)
  check(cpu.screened&&mate(cpu).mark===owner,'hold Shift off ball to screen manually')
  up('ShiftLeft')
  for(const level of [0,1,2,3,4,5,6]){
    quickLevel=level;fresh();cpu.x=human.x+128
    Math.random=()=>.5;tap('KeyS')
    check(human.fake&&!human.hesi&&grounded(cpu),'plain pump can be read at '+level)
    setup(0);cpu.x=human.x+128;down('ShiftLeft');tap('KeyS');up('ShiftLeft')
    check(human.hesi&&human.moveLabel==='HESI'&&!grounded(cpu),'hesitation baits at '+level)
    check(biteChance(cpu,true)>biteChance(cpu,false)&&biteChance(cpu,true)<1,'hesi probability balanced at '+level)
  }
  Math.random=oldRand;quickLevel=0
  fresh();cpu.x=human.x+240;down('ShiftLeft');tap('KeyS');up('ShiftLeft')
  check(grounded(cpu),'no bait outside contest range')
  const waits=[]
  for(const rating of [940,770]){
    fresh();setup(1);cpu.delay=10;cpu.x=width-hoop;human.x=hoop
    human.jump=rating
    tap('Space');advance(.1);tap('Space')
    check(human.leaps===1&&!human.jumpQueued,'airborne taps cannot double jump')
    for(let i=0;i<150&&!grounded(human);i++)advance(step)
    check(grounded(human)&&human.jumpWait>0,'land before second jump')
    tap('Space')
    check(human.jumpQueued&&grounded(human),'buffer a tap on landing')
    const landTime=elapsed
    for(let i=0;i<50&&grounded(human);i++)advance(step)
    waits.push(elapsed-landTime)
    check(human.leaps===2&&human.v<0,'second takeoff')
    for(let i=0;i<150&&!grounded(human);i++)advance(step)
    tap('Space');advance(.36);tap('Space')
    check(grounded(human)&&!human.jumpQueued,'two jump limit and recovery')
    advance(.21);tap('Space')
    check(human.leaps===1&&human.v<0,'fresh pair after recovery')
  }
  check(waits[0]<.085&&waits[1]>.24,'rating controls actual landing delay')
  fresh(true,true)
  offense[0]='random';setup(0)
  const call=playCall[0];advance(.3)
  check(offensivePlays.includes(call)&&call===playCall[0],'random play holds')
  offense[0]='three';fresh(true);human.x=human.target-arc-35;cpu.x=1120;mate(cpu).x=1265
  const passer=mate(human)
  receive(passer);passer.plan=.01;passer.hold=1
  runOffense(passer)
  check(ball?.to===human&&!ball.shootOnCatch,'return pass leaves player in control')
  offense[0]='auto'
  mainMenu();click('#settings')
  click('[data-venue="2"]');check(venue===2&&info.open,'court via settings')
  click('#tacticTab');check(!$('#tacticPanel').hidden&&info.querySelectorAll('.strategy button svg').length===20,'tactics icons')
  click('[data-team="1"][data-play="three"]')
  check(playCall[1]==='three','opponent offensive tactic')
  click('[data-team="1"][data-play="auto"]')
  check(!$('#offenseGrid').hidden&&$('#defenseGrid').hidden,'offense page')
  click('[data-page="defense"]')
  check($('#offenseGrid').hidden&&!$('#defenseGrid').hidden,'defense page')
  for(const plan of ['back','full','half']){
    click('[data-team="1"][data-plan="'+plan+'"]')
    setup(0,true)
    const x=guardTarget(primaryGuard(human),human)
    check(plan==='back'?x>1000:plan==='half'?x>mid&&x<900:x<300,'opponent tactic '+plan)
    click('[data-team="0"][data-plan="'+plan+'"]')
    check(defense[0]===plan,'teammate tactic '+plan)
  }
  click('#matchTab');check(!$('#matchPanel').hidden,'match settings')
  setSize(true)
  check(quickLevel===0&&$('[data-level="0"]').getAttribute('aria-pressed')==='true','classic default')
  for(const level of [1,2,3,4,5,6]){
    click('[data-level="'+level+'"]')
    const round=cupLevels.indexOf(level)
    check(quickLevel===level&&$('#aiDetail').textContent.length>10,'quick setting '+level)
    if(round>=0)check($('#aiDetail').textContent.includes(stages[round].toLowerCase()),'cup setting '+level)
  }
  for(const seconds of [30,60,120,180,300,90]){
    click('[data-time="'+seconds+'"]')
    check(gameLength===seconds&&$('#lengthDetail').textContent.includes(formatClock(seconds/2)),'length option '+seconds)
  }
  click('#done')
  click('#go')
  check(halfLength===45&&clock===45,'custom clock')
  check(oppositionLevel(cpu)===6&&oppositionLevel(mate(cpu))===6&&oppositionLevel(mate(human))===0,'legend opponents only')
  setup(0);human.charge=10;secondBall=1;clock=.04;tap('KeyZ');advance(.4)
  check(half===1&&!interval&&ball.live,'wait for first half buzzer shot')
  advance(1.4);check(interval>0&&human.score===3,'half break')
  advance(9);check(mode==='halftime'&&info.open&&!$('[data-team="1"]'),'halftime is player only and waits')
  click('[data-play="cut"]');click('[data-page="defense"]');click('[data-plan="full"]');click('#done')
  check(playCall[0]==='cut'&&defense[0]==='full'&&defense[1]==='half'&&offense[1]==='auto','halftime plans')
  check(half===2&&human.side===-1&&owner===activePlayer(1)&&owner.dribble>=mate(owner).dribble,'second half inbound to CPU handler')
  click('#settings');click('[data-time="30"]');click('[data-level="2"]');click('#done')
  check(roundLevel===6&&quickLevel===2,'difficulty does not change live match')
  check(halfLength===45&&gameLength===30,'settings do not restart match')
  click('#quit')
  setSize(false);click('#go')
  check(oppositionLevel(cpu)===2,'1v1 pro')
  tap('Escape');click('#quit');click('#practice')
  check(roundLevel===0,'practice ignores difficulty')
  tap('Escape');click('#quit')
  for(const two of [false,true]){
    setSize(two)
    click('#tournament')
    pick(6)
    if(two)pick(7)
    click('#tipOff')
    const ids=cup.rounds.flatMap(r=>r.ids)
    check(mode==='draw'&&new Set(ids).size===(two?6:3)&&ids.every(i=>!cup.team.includes(i)),'unique opponents')
    const field=cup.entries.flat()
    check(cup.entries.length===(two?6:8)&&new Set(field).size===field.length&&cup.games.map(r=>r.length).join()==='4,2,1','bracket field')
    check(cup.games.every((r,i)=>r[0].a===0&&cup.rounds[i].ids===cup.entries[r[0].b]),'your path through the bracket')
    check(cup.games[1].concat(cup.games[2]).every(g=>g.a===0||cup.games.flat().some(f=>f.winner===g.a))&&
      cup.games.flat().every(g=>g.a===0||g.a===null||g.b===null||g.score[g.winner===g.a?0:1]>g.score[g.winner===g.a?1:0]),'simulated games feed the next round')
    check($('#rounds').querySelectorAll('.tie').length===7&&$('#rounds .tie.current .you')&&
      $('#rounds').querySelectorAll('.bye').length===(two?2:0)&&!$('#rounds .won'),'bracket draw hides future results')
    for(let j=0;j<3;j++){
      click('#playRound')
      check(mode==='play'&&roundLevel===cupLevels[j]&&players.length===(two?4:2),'round '+j)
      if(j===2){
        tap('Escape')
        check(!$('#editTactics').hidden,'cup tactics shortcut')
        click('#editTactics')
        check(info.open&&(two?$('#offenseGrid').querySelectorAll('[data-play="pop"]').length===2:
          !$('#defenseGrid').hidden),'cup tactical options')
        click('#done');click('#resume')
        check(mode==='play'&&cup.index===j,'back to current cup round')
      }
      check(clock===(j===2?30:15),'round length')
      check(human.uses===2&&cpu.uses===2&&human.score===0,'reset per game')
      for(let s=0;s<100&&half===1;s++){
        advance(.6)
        if(mode==='halftime')click('#done')
      }
      check(half===2&&human.side===-1,'cup halftime')

      // Force just the end score so progression is reproducible for every draw.
      const medalsBefore=JSON.stringify(medalCounts)
      setup(0);clock=.02;human.score=cpu.score+2
      advance(.2)
      check(mode==='end'&&cup.rounds[j].result,'round result')
      check(!$('#matchBox').hidden&&$('#matchBox tbody').rows.length===players.length,'round box score')
      check(!$('#matchMvp').hidden&&cup.rounds[j].stats.length===players.length,'round MVP and archived stats')
      const totals=cupTotals()
      check(totals.find(p=>p.frame===human.frame).games===j+1,'cumulative games')
      check(totals.reduce((sum,p)=>sum+p.games,0)===(j+1)*players.length,'all played players counted')
      const saved=JSON.stringify(totals);storeCupRound()
      check(JSON.stringify(cupTotals())===saved,'record round exactly once')
      if(j!==2){
        check($('#ceremony').hidden&&$('#honors').hidden&&JSON.stringify(medalCounts)===medalsBefore,'interim round earns no medals')
        if(matchHighlights().length)check(!$('#roundBadges').hidden&&$('#roundBadges .statBadge'),'interim round highlights')
        click('#resume');check(mode==='draw'&&cup.index===j+1,'advance cup')
        check($('#rounds').querySelectorAll('.won').length===(two?[2,4]:[4,6])[j]&&$('#rounds .tie.current .you')&&
          !$('#rounds .stage.current .won'),'bracket reveals finished rounds')
      }
    }
    check($('#medal').getBoundingClientRect().height>0&&$('#break h2').textContent==='Champions!','win cup')
    check(prizes[0].key==='cup'&&$('#break').classList.contains('champion'),'championship medal on final round')
    check($('#matchMvp').textContent.includes('Cup MVP'),'tournament MVP')
    click('#cupLeaderboard')
    check(info.open&&info.querySelector('.cupStats').rows.length===1+cupTotals().length,'tournament leaderboard')
    info.close()
    click('#resume');check(mode==='lineup'&&!cup,'new cup')
    click('#tipOff');click('#playRound')
    secondHalf();clock=.01;cpu.score=human.score=2;advance(.2)
    check(suddenDeath&&tip&&mode==='play','sudden death')
    setup(1);cpu.score+=2;advance(.01)
    check(mode==='end'&&$('#break h2').textContent==='Eliminated','cup loss')
    check(!$('#ceremony').hidden&&ceremonyTeam===1&&$('#medal').hidden,'early elimination round-winner podium')
    click('#quit')
  }
  check(swipePoint(.13)[0]>swipePoint(.04)[0]+45&&swipePoint(.22)[1]>swipePoint(.04)[1]+70,'swipe arc')
  // Inspect the text actually drawn on the scoreboard, including the boundaries.
  const words=[],sizes=[],paint=c.fillText
  c.fillText=function(label,x,y,...args){
    if(x===mid&&y<120){words.push(String(label));sizes.push(parseFloat(c.font))}
    return paint.call(this,label,x,y,...args)
  }
  for(const period of [1,2]){
    fresh(true)
    if(period===2)secondHalf()
    for(const n of [5.01,5,4.4,4,3.3,3,2.75,2,1,.02,0]){
      clock=n;words.length=0;hud()
      check(n>0&&n<=5?words[0]===String(Math.ceil(n))&&words[1]===(period===1?'TO HALF':'FINAL'):
        words[0]===formatClock(n),'H'+period+' clock at '+n)
    }
    clock=1;suddenDeath=true;words.length=0;hud()
    check(words[0]==='OT','no countdown in sudden death')
  }
  sizes.length=0;fresh();clock=4;hud();clock=3.5;hud()
  check(reduceMotion?sizes[0]===sizes[2]:sizes[0]>sizes[2]+15,'countdown pulse or reduced motion')
  fresh(true,true);clock=2;words.length=0;hud()
  check(words[0]==='FREE','no countdown in practice')
  c.fillText=paint

  // The last preview counts when proceeding, without an extra confirm click.
  mainMenu();click('#teams');browse(7);click('#tipOff')
  check(human.frame===7,'play highlighted card')
  mainMenu();click('#teams');browse(5);click('#lineupDrill')
  check(practice&&human.frame===5,'practice highlighted card')
  mainMenu();click('#tournament');browse(8);click('#tipOff')
  check(cup.team[0]===8,'draw highlighted card')
  mainMenu();click('#settings');click('#controlsTab')
  check(!$('#controlsPanel').hidden&&info.querySelectorAll('[data-key]').length===24,'binding panel')
  const rebind=(i,code,alt=0)=>{click('[data-key="'+i+'"][data-alt="'+alt+'"]');tap(code)}
  const oldKeys=defaults().slice(0,10)
  oldKeys[5][0]='KeyE'
  localStorage.setItem(inputStore,JSON.stringify(oldKeys))
  check(loadBindings()[5][0]==='KeyE'&&loadBindings()[10][0]==='KeyQ'&&loadBindings()[11][0]==='Tab','preserve E in old key layouts')
  localStorage.setItem(inputStore,JSON.stringify([...oldKeys,['KeyG','']]))
  check(loadBindings()[10][0]==='KeyG'&&loadBindings()[11][0]==='Tab','upgrade existing layout with optional Tab')
  rebind(11,'KeyQ');rebind(11,'KeyB',1)
  check(keyFor('Tab')==='Q'&&$('#switchPlayer kbd').textContent==='Q'&&$('#switchHint kbd').textContent==='Q','switch key labels')
  check(loadBindings()[11].join()==='KeyQ,KeyB','save custom switch keys')
  rebind(10,'KeyG')
  check(actionFor('KeyG')==='KeyE'&&keyText('E   SCREEN').startsWith('G'),'remap screen')
  rebind(6,'ControlLeft')
  check(actionFor('ControlLeft')==='ShiftLeft'&&keyFor('ShiftLeft')==='Ctrl','assign left Control')
  rebind(7,'AltRight')
  check(actionFor('AltRight')==='KeyW'&&keyFor('KeyW')==='R Alt','assign right Alt')
  rebind(7,'KeyW')
  rebind(6,'ShiftLeft')
  rebind(4,'KeyF');rebind(1,'KeyA');rebind(2,'KeyH',1);rebind(5,'Backspace',1)
  check(keyFor('KeyL')==='F'&&$('footer [data-bind="KeyL"]').textContent==='F','HUD binding')
  check(actionFor('KeyA')==='KeyD'&&actionFor('KeyD')==='KeyA','swap used binding')
  check(actionFor('KeyH')==='Space'&&!actionFor('ArrowUp')&&!actionFor('KeyJ'),'edit secondary binding')
  check(loadBindings()[4][0]==='KeyF','key preferences persisted')
  rebind(5,'Escape');check(!bindingEdit&&info.open&&actionFor('KeyK')==='KeyK','cancel remap')
  click('#done');click('#guide')
  check($('[data-demo="shoot"] kbd:last-child')&&$('#demoSequence').textContent.includes('F'),'guide uses bindings')
  click('[data-demo="steal"]')
  check($('#demoSequence').textContent==='F','steal preview uses remapped shot button')
  click('[data-demo="pass"]')
  check($('#demoTip').textContent.includes('tap F'),'interception instructions follow bindings')
  click('[data-demo="screen"]')
  check($('#demoTip').textContent.includes('Press G'),'screen instructions follow bindings')
  const previousPlay=offense[localTeam]
  for(const play of ['pop','roll']){
    offense[localTeam]=play
    const demo=showcaseFrame(roster[0],'screen',2)
    check((demo.actors[1].x>demo.owner.x)===(play==='roll'),'screen preview follows '+play)
  }
  offense[localTeam]=previousPlay
  click('[data-demo="switch"]')
  check($('#demoSequence').textContent==='Q','switch preview uses custom key')
  click('[data-library="skills"]');click('[data-demo="step"]')
  check($('#demoSequence').textContent==='A›A›D›S›A','step-through preview follows remapped directions')
  click('#demoNext');check($('[data-demo="step"]').getAttribute('aria-pressed')==='true','model selection keeps the lesson')
  const demoCtx=$('#showcase canvas').getContext('2d')
  const savedView=[owner,ball,elapsed,players,mode,c]
  for(const skills of [false,true])for(const [id] of showcaseLessons(roster[0],skills)){
    for(const profile of id==='super'?roster:[roster[0]]){
      for(const t of [.17,.53,.75,.95,1.18,1.62])paintShowcase(demoCtx,profile,id,t)
    }
  }
  check([owner,ball,elapsed,players,mode,c].every((v,i)=>v===savedView[i]),'showcase has independent state')
  info.close()
  fresh(false,true);down('KeyA');down('ArrowRight');advance(.12);up('KeyA')
  check(human.vx>0&&horizontal()===1,'alternate still held after primary keyup')
  up('ArrowRight');check(!horizontal(),'all bindings released')
  tap('KeyH');advance(.23);check(!grounded(human),'jump alternate')
  tap('KeyL');check(!ball,'old binding retired')
  tap('KeyF');check(ball?.p===human,'new shoot binding')
  fresh(true);tap('KeyQ')
  check(viewer()===human,'custom handover requires toggle')
  click('#settings');click('#controlsTab');click('#switchPlayer');click('#done');click('#resume')
  tap('Tab');check(viewer()===human,'retire default switch binding')
  tap('KeyQ');check(viewer()===mate(human),'custom switch binding')
  tap('KeyB');check(viewer()===human,'alternate switch binding')
  mainMenu();click('#settings');click('#controlsTab');click('#switchPlayer');click('#restoreKeys');click('#done')
  check(keyFor('KeyL')==='L'&&actionFor('KeyJ')==='KeyK'&&keyFor('Tab')==='Tab','reset defaults')
  // Switching changes the input target, never the identity of the ball or the team captain.
  fresh(true)
  check(!switching&&down('Tab')&&viewer()===human,'teammate switching defaults off')
  up('Tab')
  click('#settings');click('#controlsTab');click('#switchPlayer')
  check($('#switchPlayer').getAttribute('aria-checked')==='true'&&localStorage.getItem(switchStore)==='on','switch preference persisted')
  check(down('Tab')&&viewer()===human,'settings keeps keyboard focus traversal');up('Tab')
  click('#done');click('#resume')
  const partner=mate(human)
  human.score=5;human.charge=6;partner.points=3
  down('KeyD')
  check(!down('Tab')&&viewer()===partner&&controlled(partner)&&!controlled(human),'handover from captain')
  dispatchEvent(new KeyboardEvent('keydown',{code:'Tab',repeat:true,cancelable:true}))
  up('Tab');advance(.11);up('KeyD')
  check(viewer()===partner&&partner.vx>0&&owner===human&&controllers[0].combo==='','held movement without replaying input')
  check(captain(partner).score===5&&captain(partner).charge===6&&partner.points===3,'switch preserves score and meter')
  tap('KeyK');advance(.4)
  check(owner===partner&&partner.from===human,'call for ball on partner')
  tap('Space');advance(.23);tap('KeyL')
  check(ball?.p===partner&&ball.live,'partner takes the shot')
  setup(0,true)
  check(owner===partner&&partner.x===hoop,'active player receives inbound')
  tap('Tab')
  check(owner===partner&&viewer()===human,'switch back leaves ball with partner')
  setup(0);tap('KeyK');tap('Tab')
  check(ball?.to===partner&&viewer()===partner,'switch to intended receiver')
  advance(.4)
  check(owner===partner,'controlled player catches pass')
  setup(1);down('ShiftLeft');advance(.07);up('ShiftLeft')
  check(partner.stance&&owner===activePlayer(1),'partner defends')
  secondBall=0;secondHalf()
  check(partner.side===-1&&viewer()===partner&&owner===partner,'keep selection through halftime')
  click('#settings');click('#controlsTab');click('#switchPlayer');click('#done')
  check(!switching&&viewer()===human&&owner===partner&&$('#switchHint').hidden,'turning off while paused returns to captain')
  click('#settings');click('#controlsTab');click('#switchPlayer');click('#done')
  fresh(false)
  check(down('Tab')&&viewer()===human&&$('#switchHint').hidden,'Tab remains available outside doubles')
  up('Tab');fresh(true);toss();tap('Tab')
  check(viewer()===human&&tip,'switch locked during tip')
  setup(0);tap('Tab');init()
  check(viewer()===human&&owner===human&&activePlayer(1)===mate(cpu),'new match resets control and selects best CPU dribbler')
  click('#settings');click('#controlsTab');click('#switchPlayer');click('#done')
  fresh(false,true);down('ShiftLeft');down('KeyD');advance(.22)
  check(human.covering&&human.coverPose===1&&pose(human).bx<0&&Math.abs(human.vx-human.speed*.48)<1,'protected dribble pose and speed')
  up('KeyD');tap('KeyD');advance(.06)
  check(!human.covering&&human.move?.name==='dash'&&human.vx>human.speed,'sprint out of protection')
  tap('KeyA');check(human.move?.name==='cross','cross out of burst')
  up('ShiftLeft')
  for(const rating of [60,97]){
    fresh()
    human.hold=.6;cpu.x=human.x+91;cpu.steal=rating
    down('ShiftLeft');userIntent()
    let rolls=0
    Math.random=()=>{rolls++;return .33}
    steal(cpu);cpu.reach=.24
    for(let i=0;i<6;i++)resolveSwipe(cpu)
    check(rating===97?owner===cpu&&human.stunned===stunTime:owner===human&&rolls===1,'protected swipe '+rating)
    up('ShiftLeft');Math.random=oldRand
  }
  quickLevel=4;fresh()
  function shotAt(dist,made=true){
    setup(0)
    human.x=human.target-dist*human.side
    shoot(human)
    if(made)score(human,dist>=arc?3:2)
    else rimOut(human)
  }
  shotAt(512);check(!adjustment,'one bucket does not change coverage')
  shotAt(520);check(adjustment==='arc','made threes trigger arc defense')
  setup(0);human.x=human.target-710
  check(guardTarget(cpu,human)===human.x+76,'guard picks up outside the arc')
  secondHalf();check(adjustment==='arc','scouting survives halftime')
  for(let i=0;i<5;i++)shotAt(120)
  setup(0);human.x=human.target+520;cpu.x=human.target+145
  check(adjustment==='paint'&&guardTarget(cpu,human)===human.target+220,'paint help follows reversed side')
  fresh();check(!adjustment&&!tendency,'fresh match forgets scouting')
  shotAt(520,false);shotAt(530,false)
  check(!adjustment&&tendency>0&&tendency<1,'misses carry less weight')
  quickLevel=1;fresh()
  for(let i=0;i<6;i++)shotAt(550)
  check(!adjustment,'rookie stays on the chosen plan')
  fresh(true);clock=.01;advance(.06)
  const positions=players.map(p=>[p.x,p.y]).join(),atBreak=elapsed
  tap('Space');tap('KeyL');advance(1.2)
  check(interval>0&&!info.open&&elapsed===atBreak&&players.map(p=>[p.x,p.y]).join()===positions,'whistle freezes play')
  advance(.35);check(mode==='halftime'&&info.open&&$('#offenseGrid').querySelector('.playDiagram svg'),'tactics after 1.5 seconds')
  click('#done');quickLevel=0
  // Award only real highlights, once per completed win, across rematches.
  fresh(true)
  const winsBefore=medalCounts.win||0
  // Track one missed three, a made three, and a made dunk without counting a pass.
  human.x=human.target-human.side*(arc+75)
  shoot(human);check(human.fieldGoalAttempts===1&&human.threeAttempts===1,'three attempt at release')
  rimOut(human);check(human.fieldGoals===0,'miss does not count a make')
  setup(0);human.x=human.target-human.side*(arc+5);shoot(human)
  score(human,3);setup(0);receive(mate(human),human);score(mate(human),2,true)
  mate(human).fieldGoalAttempts=1
  check(human.fieldGoals===1&&human.fieldGoalAttempts===2&&human.threes===1&&human.threeAttempts===2,'made and attempted shot totals')
  check(mate(human).dunks===1&&human.threes===1&&human.assists===1,'count the finish and the assist')
  finishMatch()
  check($('#editTactics').hidden,'tactics shortcut only during a match')
  check($('#break').classList.contains('victory')&&$('#break h2').textContent==='You win!'&&$('#rivalLabel').textContent==='CPU','quick match win screen')
  check(!$('#ceremony').hidden&&$('#honors').children.length===3&&confetti.length>0,'trophy, confetti and three medals')
  check($('#matchBox tbody').rows[0].cells[6].textContent==='1/2'&&$('#matchBox tbody').rows[0].cells[7].textContent==='1/2','final box score displays shooting splits')
  check(matchMvp()===human&&$('#matchMvp').textContent.includes(human.name),'match MVP honours total impact')
  check(prizes.map(p=>p.key).join()==='win,threes,dunks'&&prizes[1].detail==='1 three','team highlights ranked by actual performance')
  check(medalCounts.win===winsBefore+1&&JSON.parse(localStorage.getItem(medalStore)).win===winsBefore+1,'match medals persist')
  const finalState=players.map(p=>[p.x,p.y,p.v,p.dir,p.score,p.points]).join()
  paintVictory(.7);show('end')
  check(medalCounts.win===winsBefore+1&&c===display&&players.map(p=>[p.x,p.y,p.v,p.dir,p.score,p.points]).join()===finalState,'celebration is cosmetic and counted once')
  click('#honors')
  check(info.open&&!$('#medalCase').hidden&&document.querySelectorAll('.collection .award').length===9,'open medal case from win')
  click('#stats')
  check(!$('#numbers').hidden&&info.querySelectorAll('table').length===2&&!$('#medalCase'),'return to player stats')
  click('[aria-controls="medalCase"]')
  check(!$('#medalCase').hidden&&info.scrollHeight<=info.clientHeight+1,'medal case fits')
  info.close();click('#resume')
  check(mode==='play'&&human.score===0&&!human.threes&&!mate(human).dunks&&$('#break').hidden,'rematch resets points and finishes')
  show('pause');check($('#ceremony').hidden&&$('#honors').hidden&&$('#break h2').textContent==='Paused','pause hides rewards')
  fresh();score(cpu,2);finishMatch()
  check(!$('#break').classList.contains('victory')&&$('#ceremony').hidden&&medalCounts.win===winsBefore+1,'loss earns no win')
  check(!$('#matchBox').hidden&&$('#matchBox tbody').rows.length===2,'loss shows box score')
  fresh();finishMatch()
  check($('#ceremony').hidden&&$('#break h2').textContent==='Draw'&&medalCounts.win===winsBefore+1,'draw earns no win')
  fresh();score(human,2);finishMatch()
  check($('#ceremony').classList.contains('solo')&&prizes.length===2&&prizes[1].key==='scorer','solo podium, no invented highlights')
  // Drive every power through the actual keyboard listener and render mid-action.
  for(const two of [false,true])for(const card of roster){
    const rest=roster.filter(a=>a!==card).map(a=>a.frame)
    lineup=[card.frame,...rest.slice(0,3)]
    setSize(two);practice=false;init();show('play')
    const p=human
    p.x=p.target-(p.power==='Flare'?250:530)
    if(two)mate(p).x=p.target-305
    for(const q of rivals(p))q.x=335
    if(defensivePower(p)){
      receive(cpu);cpu.x=p.x+205;cpu.hold=.8
      if(p.power==='Tempest'){shoot(cpu);advance(.13)}
    }
    if(p.power==='Thunder')rimOut(p)
    earn(p,10,'DUNK')
    draw();tap('KeyZ')
    check(p.uses===1&&!p.charge&&p.burst,'keyboard super '+card.name+' '+two)
    for(const amount of [.08,.18,.18,.14]){advance(amount);draw()}
    check(players.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)),'animated super '+card.name+' '+two)
  }
  fresh(true)
  const before=clock
  click('#settings');click('[data-venue="0"]');click('#done')
  check(mode==='pause'&&!info.open&&venue===0&&clock===before,'midgame court switch pauses safely')
  tap('Escape');check(mode==='play'&&clock===before,'resume after choosing court')
  // A high handle gives more input slack, less recovery and longer protection.
  const silk=roster.find(p=>p.power==='Ghost')
  check(silk.dribble===99&&roster.every(p=>p===silk||overall(p)<overall(silk)),'Silk leads dribble and overall')
  function moveTrial(id,protect,gapTime){
    fresh(false,true)
    lineup[0]=id;init()
    if(protect)down('ShiftLeft')
    advance(.05);tap('KeyD');advance(gapTime)
    if(protect)up('ShiftLeft')
    tap('KeyD')
    const move=human.move
    const result=[!!move,move?.speed,human.rest]
    advance(.23)
    result.push(human.slipTime)
    return result
  }
  const regular=moveTrial(9,false,.2),elite=moveTrial(silk.frame,false,.2),burst=moveTrial(9,true,.2)
  check(regular[0]&&elite[0]&&regular[2]>elite[2]&&regular[3]<elite[3],'handle recovery and protection window')
  check(burst[1]>regular[1]&&burst[2]<regular[2],'Shift burst quicker and recovers earlier')
  check(!moveTrial(9,false,.44)[0]&&moveTrial(silk.frame,false,.44)[0]&&moveTrial(9,true,.44)[0],'rating and protection widen the input window')
  for(const id of [9,silk.frame]){
    fresh(false,true);lineup[0]=id;init()
    human.hold=.5;cpu.x=human.x+96;cpu.steal=85
    human.covering=true;steal(cpu);cpu.reach=.22
    Math.random=()=>.33;resolveSwipe(cpu)
    check((owner===human)===(id===silk.frame),'dribble helps resist reach '+id)
  }
  mainMenu();setSize(true);const savedLineup=[...lineup]
  click('#challenge');check(info.open&&$('#rushRoster').children.length===roster.length,'rush mode menu')
  $('#rushRoster').children[2].click();click('#rushHow')
  for(let i=0;i<4;i++){
    check($('#rushSlide img').src.includes(rushLessons[i][0]),'tutorial step '+i)
    click('#rushNext')
  }
  click('#rushStart')
  check(challenge&&human.frame===2&&!doubles&&rushCount()===1&&rushWaves===12,'short rush and selected character')
  click('#rushHelp');check(mode==='pause'&&!!$('#rushGuide'),'in-run tutorial pauses')
  check($('#editTactics').hidden,'no teammate tactics in Dribble Rush')
  click('#closeInfo');click('#resume')
  check(challenge.goal.shot==='layup'&&!challenge.goal.guards,'first finish open layup')
  Math.random=()=>.99
  const openingX=cpu.x
  advance(.48);check(cpu.x===openingX&&!cpu.stance&&!cpu.reach,'stationary start')
  down('KeyD');advance(1.35);up('KeyD')
  check(challenge.cleared===1&&challenge.score===1&&challenge.lives===3,'forgiving first defender')
  check(challenge.phase==='finish'&&!challenge.defenders.length,'open hoop')
  tap('KeyL');check(!ball&&owner===human&&challenge.lives===3&&!human.fieldGoalAttempts,'wrong zone keeps possession')
  human.x=human.target-185;tap('KeyL');advance(.89)
  check(challenge.lives===2&&challenge.phase==='turnover'&&!challenge.wavesDone,'miss costs exactly one life')
  advance(1.1)
  check(challenge.rim&&challenge.lives===2&&owner===human&&challenge.waveCleared===1,'retry at open hoop')
  Math.random=()=>.001
  human.x=human.target-85;tap('Space');advance(.35);tap('KeyL')
  check(ball?.layup&&!human.slam,'layup stays a layup in the dunk zone')
  advance(.9);draw()
  check(challenge.wavesDone===1&&challenge.phase==='transition'&&!challenge.bank,'wave clear after target make')
  advance(1.23)
  const firstRush=challenge
  const shots=['layup','dunk','layup','mid','mid','three','three','dunk','mid','three','any','any']
  const guards=[0,0,1,0,1,0,1,1,1,1,2,3]
  for(let wave=2;wave<rushWaves;wave++){
    const r=challenge
    check(r.wave===wave&&r.goal.shot===shots[wave-1]&&r.goal.guards===guards[wave-1],'goal '+wave)
    check(r.defenders.length===r.goal.active&&rivals(human).length===r.goal.active,'concurrent defense '+wave)
    if(wave>=5)check(r.defenders.every(p=>p.stance||p.hands),'active defensive poses '+wave)
    if(wave===2){const x=cpu.x;advance(.5);check(cpu.x===x&&!cpu.stance&&!cpu.hands,'second guard stands still')}
    if(wave===3||wave===4){
      const x=cpu.x;advance(.35);check(cpu.x<x&&!cpu.stance&&!cpu.reach,'tracking without pressure '+wave)
    }
    if(wave===5)check(r.lives===3&&!r.bank&&activeCourt()===1,'new set lives and pier')
    if(wave===9)check(r.lives===5&&!r.bank&&activeCourt()===2,'two threes banked for the dome')
    for(let n=0;n<rushCount();n++){
      const front=r.defenders.find(p=>!p.chasing)
      for(const p of r.defenders){p.nextSwipe=elapsed+2;p.evaded=1.45}
      human.x=front.x+85;advance(.02)
      for(let i=0;i<200&&r.defenders.includes(front);i++)advance(step)
    }
    check(r.rim&&r.waveCleared===rushCount()&&r.defenders.length===r.goal.guards,'finish guard count '+wave)
    draw()
    if(wave===2){
      human.x=human.target-96;tap('KeyL')
      check(!ball&&!human.slam&&!r.shot,'dunk requires an airborne shot')
    }
    for(const p of r.defenders)p.evaded=2
    human.x=human.target-({dunk:90,layup:175,mid:370,three:510,any:510})[r.goal.shot]
    tap('Space');advance(.4);tap('KeyL')
    check(r.goal.shot==='dunk'?!!human.slam:ball?.points===(['three','any'].includes(r.goal.shot)?3:2),'correct finish '+wave)
    advance(.91);draw()
    check(r.phase==='transition'&&r.setClear===(wave===r.set.last),'set or wave pop '+wave)
    advance(r.setClear?1.91:1.33)
  }
  check(challenge.final&&challenge.lives===7&&challenge.defenders.length===3&&challenge.rim,'five final lives plus threes')
  check(new Set(challenge.defenders.map(p=>p.frame)).size===3&&challenge.defenders.every(p=>p.elite&&!p.uses&&
    rating(p).slice(2).every(v=>v===99)),'distinct 99 defense, speed and jump elites')
  tap('KeyZ');check(!human.uses&&!human.launch&&!ball&&owner===human,'supers disabled')
  human.x=cpu.x-110;cpu.nextSwipe=elapsed;advance(.33)
  check(owner?.team===1&&owner.reach>0&&human.stunned>0&&challenge.lives===6,'live elite steal and hand follow-through')
  const stolenReach=owner.reach
  advance(.1);check(owner.reach<stolenReach&&challenge.lives===6,'swipe continues after steal')
  advance(1)
  human.x=human.target-145
  Math.random=()=>.001
  tap('Space');advance(.43);tap('KeyL');advance(.48)
  check(ball?.blocked&&challenge.lives===5&&challenge.phase==='turnover','elite block costs one life')
  advance(1.05)
  Math.random=()=>.99
  tap('KeyL');advance(2.2)
  check(challenge.final&&challenge.wavesDone===11&&challenge.lives===4&&owner===human,'miss in final retries same defense')
  Math.random=()=>.001
  human.x=740
  for(const p of challenge.defenders)p.evaded=2
  tap('Space');advance(.41);tap('KeyL');advance(2.95)
  check(mode==='end'&&challenge.wavesDone===12&&challenge.buckets===12&&
    challenge.cleared===rushPlan.slice(0,-1).reduce((n,g)=>n+g.count,0)&&$('#challengeSummary').textContent.includes('Personal best'),'final bucket wins the run')
  click('#resume');check(challenge!==firstRush&&challenge.wave===1&&!challenge.score&&challenge.lives===3&&!challenge.bank,'rush replay reset')
  check(activeCourt()===0,'replay restores chosen venue')
  challenge.wave=8;beginRushWave()
  human.x=cpu.x+90;cpu.steal=97;cpu.evaded=0;advance(.02)
  check(cpu.chasing&&cpu.pursuit,'elite defender pursues after being beaten')
  advance(.56);check(challenge.lives===2&&challenge.phase==='turnover','backtap costs life')
  click('#pause');check(mode==='pause','rush pauses')
  click('#quit');check(!challenge&&doubles&&lineup.join()===savedLineup.join(),'rush restores normal team selection')
  startChallenge(0);challenge.wave=rushWaves;beginRushWave()
  check(challenge.lives===5,'five lives with no bonus in final')
  challenge.lives=1;Math.random=()=>.99
  tap('KeyL');advance(2.3)
  check(mode==='end'&&!challenge.lives&&$('#break h2').textContent==='Run over','last miss ends the run')
  mainMenu();Math.random=()=>.001
  startChallenge(2)
  human.x=cpu.x-115;human.rest=0
  tap('KeyD');tap('KeyD');tap('KeyA')
  check(challenge.chain.has('dash')&&challenge.chain.has('cross'),'rush records distinct combo moves')
  human.x=cpu.x+90;cpu.evaded=.6;advance(.02)
  check(challenge.cleared===1&&challenge.bestChain>=2&&challenge.score===2,'combo bonus on crossing')
  mainMenu()
  // Play a complete run through controls, including the guarded finishes.
  startChallenge(2)
  const rushTap=code=>{challengeControl(code);keys.delete(code)}
  for(let wave=1;wave<=rushWaves;wave++){
    let feintAt=null
    for(let i=0;i<3600&&challenge.wave===wave&&mode==='play';i++){
      const r=challenge,p=human,front=r.defenders.find(q=>!q.chasing)
      const target=r.final?885:({layup:175,mid:431,dunk:95,three:675,any:675})[r.goal.shot]
      const feint=()=>{keys.add('ShiftLeft');rushTap('KeyS');keys.delete('ShiftLeft')}
      if(r.phase==='run'||(r.phase==='finish'&&!r.shot&&distance(p)>target&&feintAt===null)){
        keys.add('KeyD')
        if(front&&!p.move&&p.rest&&!p.fake&&front.x-p.x<181&&r.phase==='run')feint()
        if(front&&!p.move&&!p.rest&&front.x-p.x<(r.phase==='run'?122:128)){
          keys.delete('KeyD');rushTap('KeyD');challengeControl('KeyD')
        }
      }else if(r.phase==='finish'&&!r.shot){
        keys.delete('KeyD')
        if(front&&feintAt===null&&grounded(p)&&r.goal.shot!=='dunk'&&gap(p,front)<185){
          feint();feintAt=elapsed
        }else if(grounded(p)&&(feintAt===null||elapsed-feintAt>.14))rushTap('Space')
        else if(!grounded(p)&&p.v>-50)rushTap('KeyL')
      }else{keys.clear();feintAt=null}
      tick(step)
    }
    check(challenge.buckets===wave,'complete wave '+wave+' through movement and shots')
  }
  check(mode==='end'&&challenge.wavesDone===rushWaves,'input playthrough reaches final results')
  mainMenu()

  // Release feedback, the buzzer call and the impact shake use the match rules directly.
  fresh();setup(0);human.x=human.target-300;Math.random=()=>.01
  jump(human);while(human.v<0)tick(step)
  shoot(human)
  check(human.grade===4&&human.gradeTime>0&&ball.grade===4,'perfect release is graded')
  setup(0);human.x=human.target-300;jump(human);advance(.04);shoot(human)
  check(human.grade===1,'early release is graded')
  setup(0);human.x=human.target-300;jump(human);while(human.v<0)tick(step)
  shoot(human);clock=.05
  for(let i=0;i<400&&!human.score;i++)tick(step)
  check(banner.label.startsWith('BUZZER BEATER')&&human.score>=2,'buzzer beater call')
  fresh();setup(1);deflect(human,cpu.x,floor-200)
  check(quake>0,'a block shakes the court');advance(.3);check(!quake,'shake settles')
  const nova=roster.find(p=>p.name==='Nova')
  check(roster.length===12&&nova.frame===11&&nova.tall>1&&overall(nova)<overall(silk)&&nova.block>=95&&nova.dribble<75&&nova.speed<370,'twelfth player is a tall shooter and shot blocker')
  mainMenu()

  // Practice modes share the match rules. Drive each one through its own events.
  setSize(true);lineup=[...savedLineup]
  check(document.querySelectorAll('[data-drill]').length===3,'practice mode buttons')
  click('#experimentalTab');click('[data-drill=heat]')
  check(info.open&&$('#rushRoster').children.length===roster.length&&$('#rushRoster .topStat'),'heat check menu')
  $('#rushRoster').children[7].click();click('#rushStart')
  check(mode==='play'&&drill.kind==='heat'&&players.length===1&&!doubles&&human.frame===7&&!human.uses&&
    $('main').classList.contains('drillMode')&&$('#where').textContent==='Heat Check','heat check starts')
  const riseAndFire=(early=false)=>{
    human.x=drill.spot;advance(.02);jump(human)
    if(early)advance(.04);else while(human.v<0)tick(step)
    shoot(human)
  }
  Math.random=()=>.01
  human.x=drill.spot-200;jump(human);advance(.3);shoot(human)
  check(owner===human&&!drill.shots&&!ball,'wrong spot is a cue, not a miss')
  advance(1.3)
  const heatClock=drill.time
  riseAndFire()
  check(ball?.live&&drill.shots===1&&human.grade===4,'perfect release from the spot')
  advance(1.3)
  check(drill.made===1&&drill.perfect===1&&drill.heat===2&&drill.score===3&&drill.time>heatClock&&owner===human&&drill.ballNo===1,'perfect make adds heat and time')
  Math.random=()=>.99;riseAndFire(true);advance(1.3)
  check(drill.made===1&&drill.shots===2&&!drill.heat&&!drill.streak&&owner===human&&drill.ballNo===2,'a miss cools the streak and the next ball arrives')
  Math.random=()=>.01
  for(let i=0;i<3;i++){riseAndFire();advance(1.3)}
  check(drill.rack===1&&drill.ballNo===0&&drill.score===30&&heatKind(drill.spot)==='THREE'&&players.length===1,'money ball doubles and the rack moves')
  drill.ballNo=4;riseAndFire();advance(1.3)
  check(drill.rack===2&&players.length===2&&cpu===drill.guard&&cpu.team===1&&roundLevel===2,'a defender closes out from the third rack')
  tap('KeyZ');tap('KeyK');check(owner===human&&!ball,'no supers or passes in heat check')
  drill.time=.05;advance(1.2)
  check(mode==='end'&&$('#break h2').textContent==='Time!'&&!$('#challengeSummary').hidden&&
    $('.rushStats').children.length===5&&drillBest.heat===drill.score&&drill.newBest,'heat check result and personal best')
  click('#resume');check(mode==='play'&&drill.kind==='heat'&&!drill.score&&drill.time===45&&players.length===1,'play again')
  advance(.5);tap('KeyR');check(mode==='play'&&drill.time===45&&!drill.shots,'restart key')
  tap('Escape');check(mode==='pause'&&$('#break h2').textContent==='Paused','pause a practice mode');tap('Escape')
  mainMenu();check(!drill&&doubles&&lineup.join()===savedLineup.join()&&!$('main').classList.contains('drillMode'),'squad restored after heat check')

  click('#experimentalTab');click('[data-drill=lock]');$('#rushRoster').children[0].click();click('#rushStart')
  Math.random=()=>.5
  check(mode==='play'&&drill.kind==='lock'&&owner===cpu&&cpu.side===-1&&roundLevel===1&&players.length===2&&
    drill.pool.length===8&&!drill.pool.some(p=>p.frame===0)&&cpu.frame===drill.pool[0].frame,'lockdown starts on defense')
  recoverBall(human,true);advance(.01)
  check(drill.stops===1&&drill.steals===1&&drill.score===3&&drill.pause>0,'a steal is a stop')
  advance(1.1);check(owner===cpu&&!drill.pause&&drill.shot>11,'next possession')
  drill.shot=.005;advance(.02)
  check(drill.stops===2&&drill.score===5,'shot clock stop')
  advance(1.1);rimOut(cpu);recoverBall(human);advance(.01)
  check(drill.stops===3&&drill.boards===1&&drill.score===9&&drill.index===1&&drill.swap,'rebound stop with a streak multiplier')
  advance(1.1)
  check(cpu.frame===drill.pool[1].frame&&roundLevel===2&&!drill.attackerStops&&owner===cpu,'next scorer raises the difficulty')
  score(cpu,2)
  check(drill.lives===2&&!drill.streak&&drill.allowed===2,'a basket costs a life')
  advance(1.2);deflect(human,cpu.x,floor-200);advance(.01);recoverBall(human);advance(.01)
  check(drill.blocks===1&&drill.stops===4&&drill.score===12,'block stop')
  advance(1.1);drill.lives=1;score(cpu,3);advance(1.3)
  check(mode==='end'&&$('#break h2').textContent==='Run over'&&$('#result').textContent==='12 points','lockdown ends without lives')
  click('#resume');drill.index=7;drill.attackerStops=2;recoverBall(human,true);advance(1.2)
  check(mode==='end'&&drill.cleared&&$('#break h2').textContent==='Locked down!','lockdown clears every scorer')
  mainMenu()

  const savedPlay=offense[0]
  click('#experimentalTab');click('[data-drill=lob]');$('#rushRoster').children[3].click();click('#rushStart')
  const lobMate=()=>mate(human),assist=(...basket)=>{receive(lobMate(),human);score(lobMate(),...basket);advance(.01)}
  check(mode==='play'&&drill.kind==='lob'&&players.length===4&&doubles&&human.frame===3&&lobMate().frame===savedLineup[2]&&
    cpu.frame===drill.pool[0].frame&&roundLevel===1&&owner===human&&drill.goal.key==='any','lob city starts with your teammate')
  human.from=null;score(human,2);advance(.01)
  check(!drill.wave&&!drill.score&&drill.lives===3,'an unassisted basket does not count')
  advance(1.1);assist(2)
  check(drill.wave===1&&drill.score===7&&drill.assists===1,'any assist completes the first play')
  advance(1.1);check(drill.goal.key==='three'&&offense[0]==='three'&&playCall[0]==='three','the play call drives the teammate')
  assist(2);check(drill.wave===1&&drill.score===9,'the wrong finish still pays the assist')
  advance(1.1);assist(3);check(drill.wave===2&&drill.score===17&&drill.threes===1,'catch and shoot three')
  advance(1.1);check(playCall[0]==='cut','cut for the lob')
  assist(2,true,false,true);check(drill.wave===3&&drill.oops===1&&drill.score===31,'alley-oop play')
  advance(1.1);assist(2);check(drill.wave===3&&drill.score===35,'pick and roll needs a screen')
  advance(1.1);drill.screen=true;assist(2)
  check(drill.wave===4&&drill.score===49&&drill.swap,'pick and roll play')
  advance(1.1)
  check(roundLevel===3&&cpu.frame===drill.pool[3].frame&&drill.lives===3&&drill.goal.key==='any','tougher defenders for the next set')
  recoverBall(cpu,true);advance(.01);check(drill.lives===2&&!drill.streak,'a steal costs a life')
  advance(1.2);rimOut(human);recoverBall(cpu);advance(.01)
  check(drill.lives===2&&drill.pause>0,'a missed shot is only a retry')
  advance(1);drill.shot=.005;advance(.02);check(drill.lives===1,'lob city shot clock')
  advance(1.2);drill.wave=11;drill.goal=lobGoals[3];drill.screen=true;assist(2);advance(1.2)
  check(mode==='end'&&drill.cleared&&$('#break h2').textContent==='Play of the day!','lob city completes all plays')
  mainMenu()
  check(!drill&&offense[0]===savedPlay&&doubles&&lineup.join()===savedLineup.join(),'tactics and squad restored after lob city')
  Math.random=oldRand
  fresh(true);advance(1.3);tap('Space');advance(.39);tap('KeyL');advance(.085)
  document.title=total+' checks'
}
