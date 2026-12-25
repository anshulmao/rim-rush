'use strict'

// Three practice modes built on the real match rules. Shots, steals, passes,
// screens and the computer players all run through the same code as a game,
// so every rep here transfers. Each mode only adds its own goals and scoring.
const drillBest={}
const drillBestKey=kind=>'rimrush.'+kind+'.best.v1'
const drillPause=(d,time)=>{d.pause=time;resetTime=time}
const drillMult=streak=>Math.min(4,1+Math.floor(streak/2))
const drillCell=(name,value)=>[name,value]

// Heat Check: distance of each rack from the hoop. The list repeats with a defender.
const heatSpots=[330,490,400,540,290,610]
const heatMult=d=>1+Math.floor(d.heat/2)
const heatKind=x=>{
  const range=Math.abs(human.target-x)
  return range>=590?'DEEP THREE':range>=arc?'THREE':'MIDRANGE'
}
function heatCool(d,reason){
  d.streak=0;d.heat=Math.max(0,d.heat-3);d.shotLive=false
  if(ball)ball.catchAfter=Infinity
  announce(reason,'#ff8e82',.5)
  beep(155,.16,80)
  drillPause(d,.28)
}

// Lob City: one play per wave. Every basket has to come off a pass.
const lobGoals=[
  {key:'any',play:'auto',name:'Any assist',hint:'K  PASS   /   L  ASK FOR THE SHOT   /   EVERY BASKET NEEDS AN ASSIST'},
  {key:'three',play:'three',name:'Catch and shoot three',hint:'K  PASS TO THE ARC   /   L  WHILE THE BALL IS IN THE AIR FOR A QUICK RELEASE'},
  {key:'oop',play:'cut',name:'Alley-oop',hint:'W + K  LOB WHEN YOUR TEAMMATE REACHES THE RIM   /   L  IN FLIGHT TO FINISH'},
  {key:'screen',play:'screen',name:'Pick and roll',hint:'E  CALL THE SCREEN   /   DRIVE OFF IT   /   K  HIT THE ROLLER'}
]
const lobWaves=12
const lockStopsEach=3

const drills={
  heat:{
    name:'Heat Check',accent:'#ffb347',unit:'points',jumpers:true,trains:'Shot timing',
    blurb:'Get to the glowing spot, rise and release at the top of your jump. <strong>45 seconds</strong> · Makes add time.',
    route:[['Racks','5 balls a spot','Last ball counts double'],['Timing','Perfect release','+2 heat · +2 seconds'],
      ['Heat','Up to ×5','A miss cools you down'],['Closeouts','From rack 3','A defender runs at you']],
    stat:p=>[p.three,'3PT'],best:p=>p.three,badge:'TOP SHOOTER',note:'3PT sets your accuracy from deep. Timing does the rest.',
    lineup(frame){doubles=false;lineup=[frame,roster.find(p=>p.frame!==frame).frame]},
    begin(d){
      Object.assign(d,{time:45,heat:0,rack:0,ballNo:-1,made:0,shots:0,perfect:0,streak:0,bestStreak:0,shotLive:false,guard:null})
      d.template={...cpu,uses:0}
      d.pool=roster.filter(p=>p.frame!==d.frame).sort((a,b)=>a.block-b.block)
      players=[human];cpu=d.template
      setup(0)
      human.x=human.target-heatSpots[0]-150
      this.possession(d)
    },
    // Hand over the next ball. The shooter keeps his feet, so the rhythm never stops.
    possession(d){
      if(++d.ballNo===5){
        d.ballNo=0;d.rack++
        beep(440,.2,660,.04)
      }
      const drift=d.rack>=4?(d.ballNo%2?58:-58):0
      d.spot=human.target-heatSpots[d.rack%heatSpots.length]-drift
      d.money=d.ballNo===4
      roundLevel=Math.min(6,d.rack)
      if(d.rack>=2){
        const profile=d.pool[Math.min(d.pool.length-1,(d.rack-2)*2)]
        if(d.guard?.frame!==profile.frame)d.guard={...d.template,...profile,slot:1,team:1,uses:0,charge:0,score:0}
        const g=d.guard
        Object.assign(g,{x:human.target-65-Math.min(120,(d.rack-2)*30),y:floor,v:0,vx:0,run:0,lock:0,evaded:0,
          stunned:0,reach:0,move:null,rest:0,think:0,leaps:0,jumpWait:0,jumpQueued:false,slam:null})
        g.aim=g.x
        players=[human,g];cpu=g
      }
      receive(human)
      if(!d.ballNo)announce('RACK '+(d.rack+1)+'  ·  '+heatKind(d.spot),this.accent,.9)
      else if(d.money)announce('MONEY BALL  ×2','#ffe45c',.6)
    },
    release(d,p){
      if(Math.abs(p.x-d.spot)>54){
        // Shooting from the wrong place is a coaching cue, never a miss.
        p.mustShoot=false;p.release=null
        announce(p.x<d.spot?'MOVE RIGHT  →':'←  MOVE LEFT','#ffde72',.5)
        return false
      }
      d.shotLive=true;d.shots++
      return true
    },
    basket(d,p,n){
      const perfect=p.grade===4
      const gain=(n+(perfect?1:0))*(d.money?2:1)*heatMult(d)
      d.made++;d.score+=gain
      if(perfect)d.perfect++
      d.bestStreak=Math.max(d.bestStreak,++d.streak)
      d.heat=Math.min(8,d.heat+(perfect?2:1))
      d.time=Math.min(60,d.time+(perfect?2:1))
      d.shotLive=false
      if(ball)ball.catchAfter=Infinity
      announce((perfect?'PERFECT!':d.money?'MONEY!':'BUCKET!')+'  +'+gain,perfect?'#ffe45c':p.color,.6)
      drillPause(d,.28)
    },
    tick(d,dt){
      d.time=Math.max(0,d.time-dt)
      drillSim(dt)
      if(d.pause)return
      if(d.shotLive){
        if(!ball?.live&&!human.slam)heatCool(d,ball?.blocked?'BLOCKED':'MISS')
      }else if(owner&&owner!==human)heatCool(d,'STRIPPED')
      if(!d.time&&!d.shotLive&&!d.over){
        d.over=true
        announce('TIME!',white,1)
        beep(285,.45,150)
        drillPause(d,Math.max(d.pause,.9))
      }
    },
    floor(d){
      const a=d.spot-54,b=d.spot+54,ok=Math.abs(human.x-d.spot)<=54
      const tint=ok?'#78ffd6':d.money?'#ffe45c':'#ffb347'
      c.save()
      c.globalAlpha=reduceMotion?1:.85+.15*Math.sin(elapsed*6)
      rect(a,565,108,109,gradient(565,674,tint+'22',tint+'66'))
      path(tint,4,a,618,a,668,b,668,b,618)
      for(const x of [a,b])path(white,2,x,617,x,582)
      word(ok?'SHOOT!':d.money?'MONEY BALL':heatKind(d.spot),d.spot,684,19,tint,4,'center',true)
      if(!ok){
        const way=human.x<d.spot?1:-1
        const bx=human.x+way*(85+(reduceMotion?0:6*Math.sin(elapsed*7)))
        for(let i=0;i<2;i++){
          const px=bx+i*18*way
          path(ink,10,px,628,px+way*10,637,px,646)
          path(tint,5,px,628,px+way*10,637,px,646)
        }
      }
      c.restore()
    },
    hud(d){
      drillBar(d,'RACK '+String(d.rack+1).padStart(2,'0'),'BALL '+(d.ballNo+1)+' / 5'+(d.money?'  ·  DOUBLE':''),heatKind(d.spot))
      const mult=heatMult(d),hot=d.heat>=8
      word('HEAT',700,27,20,'#adaecb',0,'left')
      word('×'+mult,700,64,36,hot?'#ff7b3d':'#ffd27a',0,'left',true)
      for(let i=0;i<8;i++){
        const lit=i<d.heat
        path(lit?(i>5?'#ff5a2e':i>2?'#ff9a3d':'#ffd27a'):'#403f5b',0,775+i*19,78,789+i*19,78,793+i*19,48,779+i*19,48)
      }
      const low=d.time<=10
      word(formatClock(d.time),1285,44,50,low?'#ff6147':white)
      word('BEST  '+Math.max(drillBest.heat,d.score),1285,84,19,this.accent)
      for(let i=0;i<5;i++){
        const x=mid-80+i*40,done=i<d.ballNo,now=i===d.ballNo
        oval(x,112,now?9:7,now?9:7,done?'#5d5a7d':i===4?'#ffe45c':'#ff9a3d',now?white:null,2)
      }
    },
    hint(d){
      if(d.over)return 'TIME   /   '+d.score+' POINTS'
      if(Math.abs(human.x-d.spot)>54)return (human.x<d.spot?'D  RUN':'A  RUN')+' TO THE GLOWING SPOT   /   THE CLOCK KEEPS RUNNING'
      if(d.guard&&gap(d.guard,human)<230&&grounded(d.guard))return 'S  PUMP FAKE TO GET HIM IN THE AIR   /   THEN SPACE AND L AT THE TOP'
      return 'SPACE  JUMP   /   L  RELEASE WHEN THE MARKER REACHES THE GOLD BAND'
    },
    result(d){return d.score+' points'},
    title(d){return 'Time!'},
    detail(d){return 'Rack '+(d.rack+1)},
    summary(d){
      return [['Makes',d.made+'/'+d.shots],['Perfect releases',d.perfect],['Best streak',d.bestStreak],
        ['Racks',d.rack+(d.ballNo?1:0)],['Personal best',drillBest.heat]]
    }
  },

  lock:{
    name:'Lockdown',accent:'#7fb4ff',unit:'points',trains:'Defense',
    blurb:'One scorer at a time comes at your hoop. Get a stop any way you can. <strong>8 scorers</strong> · 3 stops beats each one.',
    route:[['Stance','Hold Shift','Wall off the drive'],['Contest','Space + K','Hands up on jumpers'],
      ['Steal','Tap L','When the ball sits still'],['Finish it','Box out','Grab the rebound']],
    stat:p=>[Math.round((p.steal+p.block)/2),'DEF'],best:p=>p.steal+p.block,badge:'TOP DEFENDER',
    note:'Steal reaches further. Block bothers shots and stops dunks.',
    lineup(frame){doubles=false;lineup=[frame,roster.find(p=>p.frame!==frame).frame]},
    begin(d){
      d.pool=roster.filter(p=>p.frame!==d.frame).sort((a,b)=>overall(a)-overall(b)).slice(-8)
      Object.assign(d,{lives:3,stops:0,streak:0,bestStreak:0,steals:0,blocks:0,boards:0,index:0,allowed:0,swap:true})
      this.possession(d)
    },
    possession(d){
      if(d.swap){
        // Bring on the next scorer with a fresh record for both players.
        d.swap=false
        lineup=[d.frame,d.pool[d.index].frame]
        init()
        human.uses=cpu.uses=0
        d.attackerStops=0
      }
      roundLevel=Math.min(6,1+d.index)
      setup(1)
      d.shot=12;d.blocked=false;d.loose=0
      d.blocksBefore=human.blocks;d.stealsBefore=human.steals;d.boardsBefore=cpu.rebounds
      announce(cpu.name.toUpperCase()+'  ·  '+cpu.trait.toUpperCase(),cpu.color,.9)
    },
    stop(d,how){
      const base=how==='STEAL'||how==='BLOCK'?3:2,gain=base*drillMult(d.streak)
      d.score+=gain;d.stops++;d.attackerStops++
      d.bestStreak=Math.max(d.bestStreak,++d.streak)
      if(how==='STEAL')d.steals++
      if(how==='REBOUND')d.boards++
      announce(how+'!  +'+gain,'#a3ffad',.95)
      beep(460,.13,830,.05)
      if(d.attackerStops===lockStopsEach){
        if(++d.index===d.pool.length)d.over=d.cleared=true
        else{d.swap=true;d.lives=Math.min(3,d.lives+1)}
      }
      drillPause(d,1.05)
    },
    basket(d,p,n){
      if(p.team!==1)return
      d.lives--;d.streak=0;d.allowed+=n
      if(!d.lives)d.over=true
      announce(p.name.toUpperCase()+' SCORES  ·  −1 LIFE','#ff8e82',1)
      beep(155,.27,80)
      drillPause(d,1.15)
    },
    tick(d,dt){
      drillSim(dt)
      if(d.pause)return
      if(human.blocks>d.blocksBefore){d.blocksBefore=human.blocks;d.blocks++;d.blocked=true}
      if(cpu.rebounds>d.boardsBefore){d.boardsBefore=cpu.rebounds;d.shot=6;d.blocked=false}
      if(owner===cpu)d.shot-=dt
      // Nobody can sit on a dead ball. A long scramble goes to the defense.
      d.loose=owner||ball?.live?0:d.loose+dt
      if(owner===human||d.loose>4)this.stop(d,human.steals>d.stealsBefore?'STEAL':d.blocked?'BLOCK':'REBOUND')
      else if(d.shot<=0&&owner===cpu&&grounded(cpu)&&!cpu.slam&&cpu.release===null)this.stop(d,'SHOT CLOCK')
    },
    hud(d){
      drillBar(d,'SCORER '+(d.index+1)+' / '+d.pool.length,quickLevels[roundLevel].toUpperCase()+'  ·  '+cpu.trait.toUpperCase(),cpu.name.toUpperCase())
      word('3PT '+cpu.three+'   DNK '+Math.round(cpu.dunk/1.9)+'   DRB '+cpu.dribble,337,96,17,'#c9c7e6',0,'left')
      word('STREAK',760,27,20,'#adaecb')
      word('×'+drillMult(d.streak),760,65,34,'#adffd8')
      drillLives(d,3)
      const urgent=d.shot<=4
      word('SHOT CLOCK  '+Math.max(0,Math.ceil(d.shot)),1285,74,22,urgent?'#ff6147':this.accent)
      for(let i=0;i<lockStopsEach;i++)oval(mid-34+i*34,112,8,8,i<d.attackerStops?'#a3ffad':'#403f5b',i===d.attackerStops?white:null,2)
    },
    hint(d){
      if(d.over)return d.cleared?'EVERY SCORER LOCKED UP':'RUN OVER'
      if(d.pause)return d.swap?'NEXT SCORER   /   +1 LIFE':'GET SET'
      if(!owner)return 'HOLD SHIFT NEXT TO HIM TO BOX OUT   /   SPACE  GRAB THE REBOUND'
      if(!grounded(cpu)||cpu.slam)return distance(cpu)<270?'SPACE  JUMP TO BLOCK AT THE RIM':'SPACE + K  JUMP WITH HANDS UP TO CONTEST'
      if(gap(human,cpu)<140&&cpu.hold>.35&&!cpu.move)return 'L  STEAL WHILE THE BALL SITS STILL   /   NOT DURING A MOVE'
      return 'HOLD SHIFT  DEFENSIVE STANCE   /   STAY BETWEEN HIM AND YOUR HOOP   /   K  HANDS UP'
    },
    result(d){return d.score+' points'},
    title(d){return d.cleared?'Locked down!':'Run over'},
    detail(d){return 'Scorer '+Math.min(d.pool.length,d.index+1)+' / '+d.pool.length},
    summary(d){
      return [['Stops',d.stops],['Steals',d.steals],['Blocks',d.blocks],['Best streak',d.bestStreak],['Personal best',drillBest.lock]]
    }
  },

  lob:{
    name:'Lob City',accent:'#ff8fd0',unit:'points',trains:'Passing',
    blurb:'Run the called play with your teammate. Only assisted baskets count. <strong>'+lobWaves+' plays</strong> · A turnover costs a life.',
    route:lobGoals.map(g=>[g.key==='any'?'Warm-up':g.key==='three'?'Kick out':g.key==='oop'?'Above the rim':'Two-man game',
      g.name,g.key==='any'?'K to pass':g.key==='three'?'K then L':g.key==='oop'?'W + K then L':'E then K']),
    stat:p=>[overall(p),'OVR'],best:()=>0,badge:'',note:'Your teammate is the second player from your squad.',
    lineup(frame){
      const partner=doubles&&lineup[2]!=null&&lineup[2]!==frame?lineup[2]:roster.find(p=>p.frame!==frame).frame
      doubles=true
      lineup=[frame,0,partner,0]
    },
    begin(d){
      d.partner=lineup[2]
      d.pool=roster.filter(p=>p.frame!==d.frame&&p.frame!==d.partner).sort((a,b)=>a.steal+a.block-b.steal-b.block)
      d.saved=offense[0]
      Object.assign(d,{lives:3,wave:0,plays:0,streak:0,bestStreak:0,assists:0,oops:0,threes:0,swap:true})
      this.possession(d)
    },
    possession(d){
      const cycle=Math.floor(d.wave/lobGoals.length)
      d.goal=lobGoals[d.wave%lobGoals.length]
      // The offense setting drives the teammate, exactly as it does in a match.
      offense[0]=d.goal.play
      if(d.swap){
        // Each set of four plays brings two tougher defenders.
        d.swap=false
        const at=Math.min(d.pool.length-2,cycle*3)
        lineup=[d.frame,d.pool[at].frame,d.partner,d.pool[at+1].frame]
        init()
        human.uses=cpu.uses=0
        d.lives=3
      }
      roundLevel=[1,3,5][Math.min(2,cycle)]
      setup(0)
      d.shot=14;d.screen=false
      d.stealsBefore=rivals(human).reduce((sum,p)=>sum+p.steals,0)
      announce('PLAY '+(d.wave+1)+'  ·  '+d.goal.name.toUpperCase(),this.accent,1.1)
    },
    // A miss only costs time. Giving the ball away costs a life.
    retry(d){
      announce('NO BASKET  ·  RUN IT AGAIN','#ffde72',.9)
      drillPause(d,.9)
    },
    turnover(d,reason){
      d.lives--;d.streak=0
      if(!d.lives)d.over=true
      announce(reason+'  ·  −1 LIFE','#ff8e82',1)
      beep(155,.27,80)
      drillPause(d,1.1)
    },
    basket(d,p,n,{oop,assisted}){
      if(p.team!==0)return
      const g=d.goal.key
      const met=assisted&&(g==='any'||g==='three'&&n>=3||g==='oop'&&oop||g==='screen'&&d.screen)
      if(!assisted)announce('NO ASSIST  ·  PASS FIRST','#ffde72',1)
      else{
        d.assists++
        if(oop)d.oops++
        if(n>=3)d.threes++
        const mult=drillMult(d.streak),gain=n*mult+(met?5*mult:0)
        d.score+=gain
        if(met){
          d.plays++;d.wave++
          d.bestStreak=Math.max(d.bestStreak,++d.streak)
          if(d.wave===lobWaves)d.over=d.cleared=true
          else if(d.wave%lobGoals.length===0)d.swap=true
          announce('PLAY COMPLETE!  +'+gain,'#a3ffad',1)
          beep(494,.25,740,.043)
        }else announce('ASSIST  +'+gain+'  ·  NOW  '+d.goal.name.toUpperCase(),'#ffde72',1)
      }
      drillPause(d,1.05)
    },
    tick(d,dt){
      drillSim(dt)
      if(d.pause)return
      if(players.some(p=>p.team===0&&(p.settingPick||p.rolling)))d.screen=true
      if(owner?.team===0)d.shot-=dt
      if(owner?.team===1){
        if(rivals(human).reduce((sum,p)=>sum+p.steals,0)>d.stealsBefore)this.turnover(d,'STOLEN')
        else this.retry(d)
      }else if(d.shot<=0&&owner&&grounded(owner)&&!owner.slam&&owner.release===null)this.turnover(d,'SHOT CLOCK')
    },
    hud(d){
      drillBar(d,'PLAY '+Math.min(lobWaves,d.wave+1)+' / '+lobWaves,'RUN THE PLAY',d.goal.name.toUpperCase())
      word('STREAK',820,27,20,'#adaecb')
      word('×'+drillMult(d.streak),820,65,34,'#adffd8')
      drillLives(d,3)
      word('SHOT CLOCK  '+Math.max(0,Math.ceil(d.shot)),1285,74,22,d.shot<=4?'#ff6147':this.accent)
      const span=(width-68)/lobWaves
      for(let i=0;i<lobWaves;i++){
        const x=34+i*span,done=i<d.wave
        path(done?this.accent:i===d.wave?'#8a86b3':'#403f5b',0,x+4,107,x+span-7,107,x+span-11,117,x,117)
      }
    },
    hint(d){
      if(d.over)return d.cleared?'ALL '+lobWaves+' PLAYS COMPLETE':'RUN OVER'
      if(d.pause)return d.swap?'NEW DEFENDERS   /   LIVES REFILLED':'NEXT PLAY'
      return d.goal.hint
    },
    exit(d){offense[0]=d.saved;pickTactics(0,'attack')},
    result(d){return d.score+' points'},
    title(d){return d.cleared?'Play of the day!':'Run over'},
    detail(d){return 'Play '+Math.min(lobWaves,d.wave+1)+' / '+lobWaves},
    summary(d){
      return [['Plays run',d.plays+'/'+lobWaves],['Assisted baskets',d.assists],['Alley-oops',d.oops],
        ['Best streak',d.bestStreak],['Personal best',drillBest.lob]]
    }
  }
}
for(const kind in drills){
  drillBest[kind]=0
  try{drillBest[kind]=Math.max(0,Number(localStorage.getItem(drillBestKey(kind)))||0)}catch{}
}

// One step of the real match rules for whoever is on the floor.
function drillSim(dt){
  const directions=players.map(p=>controlled(p)?userIntent(p):drill.pause?0:ai(p,dt))
  boxOut(dt)
  if(owner&&doubles)resolveScreen(owner)
  players.forEach((p,i)=>animatePlayer(p,directions[i],dt))
  if(!drill.pause)for(const p of players)if(p.reach)resolveSwipe(p)
  if(ball)flight(dt)
}
const drillRelease=p=>!drill.spec.release||drill.spec.release(drill,p)
function drillBasket(p,n,info){
  drill.spec.basket(drill,p,n,info)
}
function tickDrill(dt){
  const d=drill
  if(d.phase==='complete')return
  elapsed+=dt
  if(banner)banner.age+=dt
  for(const a of particles){a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=920*dt}
  clock=60
  if(d.pause){
    // A short beat to play out the landing, the net or the rim bounce.
    d.pause=Math.max(0,d.pause-dt)
    resetTime=d.pause
    if(d.spec.jumpers)d.time=Math.max(0,d.time-dt)
    drillSim(dt)
    if(d.pause)return
    particles=[]
    if(d.over){endDrill();return}
    d.spec.possession(d)
    return
  }
  d.spec.tick(d,dt)
}
function startDrill(kind,frame=lineup[0]){
  enableAudio()
  if(!courtReady())return waitForCourt(()=>startDrill(kind,frame))
  const previous=drill?.previous??{doubles,lineup:[...lineup]}
  if(drill)drill.spec.exit?.(drill)
  const spec=drills[kind]
  cup=null;practice=false;challenge=null;drill=null
  doubles=previous.doubles;lineup=[...previous.lineup]
  spec.lineup(frame)
  if(doubles){
    // Placeholders until the mode picks its own defenders.
    const used=[lineup[0],lineup[2]],free=roster.map(p=>p.frame).filter(id=>!used.includes(id))
    lineup[1]=free[0];lineup[3]=free[1]
  }
  init()
  human.uses=cpu.uses=0
  drill={kind,spec,previous,frame,score:0,pause:0,over:false,phase:'live'}
  spec.begin(drill)
  updateModes()
  show('play');draw()
}
function exitDrill(){
  if(!drill)return
  const {previous}=drill
  drill.spec.exit?.(drill)
  drill=null;resetTime=0
  lineup=previous.lineup;doubles=previous.doubles
  updateModes()
}
function endDrill(){
  const d=drill
  d.phase='complete'
  d.newBest=d.score>drillBest[d.kind]
  if(d.newBest){
    drillBest[d.kind]=d.score
    try{localStorage.setItem(drillBestKey(d.kind),String(d.score))}catch{}
  }
  show('end')
  beep(d.newBest?659:330,.3,d.newBest?988:220)
}
function drillControl(action){
  if(drill.phase!=='live'||action==='KeyZ')return
  if(!doubles&&['KeyK','KeyJ','KeyE'].includes(action)&&owner===human)return
  control(action)
}

function drillBar(d,big,label,goal){
  const {accent,name}=d.spec
  rect(0,0,width,132,'#0b0b20f9')
  path('#211e3c',0,0,0,310,0,271,94,0,94)
  path(accent,0,298,0,307,0,268,94,259,94)
  word(name.toUpperCase(),35,25,21,accent,0,'left',true)
  word(big,33,65,big.length>9?34:43,white,0,'left',true)
  word(label,337,27,20,accent,0,'left')
  word(goal,335,64,goal.length>16?28:36,white,0,'left',true)
  path('#484566',2,937,19,937,83)
  word('POINTS',1018,26,20,'#d6d7e8')
  word(d.score,1018,65,41,'#ffe074')
  path('#484566',2,1103,19,1103,83)
}
function drillLives(d,total){
  for(let j=0;j<total;j++)rushHeart(1140+j*33,36,j<d.lives?'#ff716e':'#523248')
  word(d.lives===1?'1 LIFE':d.lives+' LIVES',1443,38,26,white,0,'right')
}
function drawDrill(){
  const d=drill
  drawMatch(true)
  d.spec.hud(d)
  rect(0,698,width,42,'#100e24ef')
  const hint=keyText(d.spec.hint(d))
  word(hint,mid,720,Math.min(21,1900/hint.length),white,0,'center',true)
}
function renderDrillBreak(end){
  const d=drill,spec=d.spec
  for(const selector of ['#ceremony','#honors','#roundBadges','#matchBox','#matchMvp','#cupLeaderboard','#editTeams'])$(selector).hidden=true
  $('#break').classList.remove('victory','champion')
  $('#break').classList.toggle('finished',end)
  $('#break').classList.add('rushResult')
  $('#matchType').textContent=spec.name+' · '+spec.detail(d)
  $('#break h2').textContent=end?spec.title(d):'Paused'
  $('#result').textContent=spec.result(d)
  $('#outcome').hidden=true
  $('#challengeSummary').hidden=!end
  $('#challengeSummary').innerHTML='<div class="rushStats">'+spec.summary(d)
    .map(([name,value])=>'<div><small>'+name+'</small><strong>'+value+'</strong></div>').join('')+'</div>'+
    (d.newBest?'<p>NEW PERSONAL BEST!</p>':'')
  $('#resume').textContent=end?'Play again':'Resume'
}

// The same player picker as Dribble Rush, with the rating that matters for each mode.
function openDrill(kind,selected=lineup[0]){
  const spec=drills[kind]
  dialog(spec.name,'<div class="rushIntro"><p>'+spec.blurb+' No supers.</p><span class="drillTrains">Trains <b>'+spec.trains+'</b></span></div>'+
    '<div class="rushRoute">'+spec.route.map(([small,title,note])=>'<div style="--accent:'+spec.accent+'"><small>'+small+
      '</small><b>'+title+'</b><span>'+keyText(note)+'</span></div>').join('')+'</div>'+
    '<div class="rushPick"><div class="rushPoster"><div id="rushAvatar"></div><div id="rushChoice"></div></div>'+
    '<div class="rushBench"><div class="row"><h3>Choose your player</h3><span>Best <b>'+drillBest[kind]+'</b></span></div>'+
    '<div id="rushRoster"></div><div class="rushFooter"><p>'+spec.note+'</p>'+
    '<button id="rushStart" class="gold">Start ▶</button></div></div></div>')
  function select(p){
    selected=p.frame
    for(const other of $('#rushRoster').children)other.setAttribute('aria-pressed',+other.dataset.frame===selected)
    $('.rushPoster').style.setProperty('--tint',p.color)
    const card=document.createElement('div')
    card.className='rushPhoto';card.dataset.crop=cardCrop(p)
    card.innerHTML='<div class="faceArt"></div>'
    loadCard(card,selected,true)
    $('#rushAvatar').replaceChildren(card)
    $('#rushChoice').innerHTML='<h3>'+p.name+'</h3><span>'+p.three+' 3PT</span><span>'+p.steal+' STL</span><span>'+p.block+' BLK</span>'
  }
  const top=Math.max(...roster.map(spec.best))
  for(const p of roster){
    const b=document.createElement('button')
    if(spec.badge&&spec.best(p)===top){b.className='topStat';b.dataset.badge=spec.badge}
    b.dataset.frame=p.frame;b.style.setProperty('--tint',p.color)
    b.append(portrait(p,false))
    const label=document.createElement('span')
    const [value,name]=spec.stat(p)
    label.innerHTML=p.name+'<small>'+value+' '+name+'</small>'
    b.append(label)
    b.onclick=()=>select(p)
    $('#rushRoster').append(b)
  }
  select(roster[selected])
  $('#rushStart').onclick=()=>{info.close();startDrill(kind,selected)}
}
