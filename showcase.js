'use strict'

// Each step contains the key chord to highlight and its time in the replay.
function showcaseLessons(p,skills){
  const peak=.25+p.jump/gravity
  if(skills)return [
    ['dash','Sprint','Double-tap a direction to break through a planted defender.',['D',.25],['D',.42]],
    ['cross','Crossover','Sprint right and snap back left with a low dribble.',['D',.25],['D',.42],['A',.62]],
    ['step','Step-through','Cross back, sell the fake and step into the gap.',['D',.25],['D',.42],['A',.62],['S',.85],['D',1.1]],
    ['hesi','Hesitation','Hold Shift and fake to draw a jump. Attack as the defender rises.',['Shift+S',.35],['D',.73]],
    ['spin','Spin','Hold W and tap the direction you want to exit.',['W+D',.35]],
    ['fade','Fadeaway','Jump away from the basket and shoot at the peak. Reverse direction for the left hoop.',['A+Space',.25],['L',peak]],
    ['burst','Protected burst','Shield your dribble, then double-tap to sprint. You can also sprint without shielding.',['Shift+D',.2],['D',.72],['D',.9]],
    ['lob','Alley-oop','Lob to a teammate near the rim and tap shoot while the ball is in the air.',['W+K',.28],['L',.62]]
  ]
  return [
    ['shoot','Jump shot','Jump first. Release near the top for better odds. Landing with the ball shoots automatically.',['Space',.25],['L',peak]],
    ['move','Move','Run left or right. Double-tap either direction to sprint.',['A',.2],['D',.94]],
    ['steal','Steal','Time a swipe on an exposed dribble. Every attempt starts a 0.84-second cooldown.',['L',.62]],
    ['protect','Protect','Hold while dribbling to shield the ball at half speed. Skilled defenders can still reach it.',['Shift+D',.28]],
    ['pass','Pass','In 2v2, pass or call for the ball. Tap shoot during a pass to order a shot.',['K',.35]],
    ['dunk','Dunk','Jump close to the rim and shoot in the air. Get past the rim defender first.',['Space',.25],['L',.49]],
    ['guard','Defensive stance','Hold to stop a drive. Opponents can beat your stance with a sprint or skill move.',['Shift',.36]],
    ['hands','Hands up','Stay close and raise your hands to make the shot harder. Swipe to intercept passes.',['K',.33]],
    ['contest','Jump contest','Jump with hands up to disrupt the release.',['Space+K',.46]],
    ['block','Block','Jump into the path of a shot or dunk, then swipe. The ball stays loose after a block.',['Space',.46],['L',.68]],
    ['box','Box out','During a rebound, hold your stance and move into a grounded rival to push them away.',['Shift+D',.36]],
    ['fake','Pump fake','Fake a shot to draw a defender out of position.',['S',.43]],
    ['jump','Second jump','Jump at tip-off or jump again after landing. Higher Jump shortens the wait before leap two.',['Space',.2],['Space',.2+2*p.jump/gravity+secondJumpDelay(p)]],
    ['screen','Call a screen','Call a pick on any 2v2 play. Drive past it or pass to the screener. Hold Shift to screen off the ball.',['E',.2],['D',.86]],
    ['switch','Switch teammate','Enable switching in Settings → Controls. Tap again to switch back in 2v2.',['Tab',.73]],
    ['super',powers[p.power].name,powers[p.power].when+' Spend 10 charge, twice per team. Disabled in Dribble Rush.',['Z',.42]]
  ]
}
const demoTips={
  shoot:'Tap L for a quick shot. Release outside the arc for three. A shot can hit the rim and still fall in.',
  move:'Hold a direction to keep moving. The highlighted keys show one direction at a time.',
  steal:'Wait for the ball to bounce in front. A missed swipe leaves you free to move. Watch the gold cooldown bar refill.',
  protect:'Try this when a defender reaches in. Release Shift to pick up speed again.',
  pass:'Hold W to lob over a defender. To intercept, get close to the receiver and tap L just before the catch.',
  dunk:'Drive into the paint first. Players with a higher Dunk rating can take off farther away.',
  guard:'Get between the ball and the basket before planting your feet.',
  hands:'You can keep both hands up without jumping. To steal a pass, tap L near the receiver as it arrives.',
  contest:'Jump as the shooter rises. You can affect their shot without touching the ball.',
  block:'Jump in front of the shooter and swipe as the ball rises. Taking off under the rim rules out a block.',
  box:'Get inside position, then push away from the hoop to make space for the rebound.',
  fake:'If the defender jumps, drive past them or take a clean shot as they land.',
  jump:'Tap again on landing to queue your second jump. After two quick jumps, take a breather.',
  screen:'Choose Pick and roll to send the screener to the rim or Pick and pop to send them out for three. Press E for either.',
  switch:'Watch the blue ring move to your teammate. Switching control leaves the ball where it is.',
  dash:'Tap twice just before contact. Going too early can leave you exposed as the burst ends.',
  cross:'Watch the dribble change sides. Reverse the keys to start left and finish right.',
  step:'Keep the taps close together. The last D takes you past the opponent as they react to the fake.',
  hesi:'The defender is more likely to jump than with a regular fake. Look for the opening before you drive.',
  spin:'Start the turn just before contact. Use W + A to spin left.',
  fade:'Keep moving away from the basket as you release. Aiming for the peak still matters.',
  burst:'Stay protected until the defender reaches. Spend your burst to escape.',
  lob:'Call for the finish while the lob is in flight. Your teammate needs to be in dunk range.'
}
function demoKeys(steps){
  return steps.map(([chord])=>'<span>'+chord.split('+').map(key=>
    '<kbd>'+keyText(key)+'</kbd>').join('+')+'</span>').join('<i>›</i>')
}

function playbookTabs(){
  return '<div id="playbookTabs" class="settingsTabs" role="group" aria-label="Playbook sections">'+
    '<button data-library="controls">'+icon('controls')+'How to play</button>'+
    '<button data-library="skills">'+icon('dash')+'Skill moves</button>'+
    '<button data-library="stats" id="stats">'+icon('ball')+'Player stats</button>'+
    '<button data-library="medals" aria-controls="medalCase">'+icon('trophy')+'Medals</button></div>'
}
function bindPlaybook(active,show=openShowcase){
  for(const b of info.querySelectorAll('[data-library]')){
    const key=b.dataset.library
    b.setAttribute('aria-pressed',key===active)
    b.onclick=()=>{
      if(b.getAttribute('aria-pressed')==='true')return
      if(key==='stats'||key==='medals')showStats(key==='medals')
      else show(key)
      info.querySelector('[data-library="'+key+'"]').focus({preventScroll:true})
    }
  }
}
function openShowcase(tab){
  let frame=mode==='lineup'?focusId:['play','pause','end'].includes(mode)?viewer().frame:lineup[localTeam]
  let lesson,steps,keys,started=0,pausedAt=null
  dialog('Playbook',playbookTabs()+'<div id="showcase">'+
    '<section class="demoBox"><div class="row demoRoster"><button id="demoPrev" aria-label="Previous model">‹</button>'+
    '<b id="demoName"></b><button id="demoNext" aria-label="Next model">›</button></div>'+
    '<canvas width="720" height="540" aria-label="Animated control demonstration"></canvas>'+
    '<div class="demoSeek"><div></div></div>'+
    '<div class="row demoDetail"><h3></h3><button id="demoPause">Pause</button></div>'+
    '<div class="demoKeys" id="demoSequence"></div>'+
    '<p id="demoTip"></p></section>'+
    '<section class="demoLibrary">'+
    '<div id="demoList" role="group" aria-label="Choose an action"></div></section></div>'+
    '<p id="demoFoot"></p>')
  const panel=$('#showcase'),stage=panel.querySelector('canvas'),ctx=stage.getContext('2d')
  const list=$('#demoList'),pause=$('#demoPause'),bar=$('.demoSeek div')
  const tabs=info.querySelectorAll('[data-library]')
  const length=()=>lesson==='jump'?2.95:2.18
  function play(row,btn,manual){
    const [id,title,,...sequence]=row
    lesson=id;steps=sequence
    for(const b of list.children)b.setAttribute('aria-pressed',b===btn)
    $('.demoDetail h3').textContent=title
    $('#demoSequence').innerHTML=demoKeys(steps)
    $('#demoTip').textContent=id==='super'?powers[roster[frame].power].desc:keyText(demoTips[id])
    stage.setAttribute('aria-label',roster[frame].name+' · '+title)
    $('#demoFoot').textContent=id==='super'?'Charge +1 for a two, assist, steal, fast break, block or defensive rebound. +2 for a dunk or three. +3 for a three after a move.':
      tab==='skills'?keyText('Higher Dribble gives more time between taps. Shift widens that window. Swap A and D to mirror a move.'):
      'Esc pauses the game. '+keyFor('KeyR')+' resets practice or restarts a Rush run. Change your keys in Settings → Controls.'
    keys=Array.from($('#demoSequence').children).filter(el=>el.tagName==='SPAN')
    started=performance.now()
    pausedAt=reduceMotion&&!manual?steps.at(-1)[1]+.1:null
    pause.textContent=pausedAt===null?'Pause':'Play'
    paint(started)
  }
  function selectLibrary(name,keep=false){
    tab=name
    for(const b of tabs)b.setAttribute('aria-pressed',b.dataset.library===tab)
    const p=roster[frame],skills=tab==='skills',rows=showcaseLessons(p,skills)
    const active=keep?rows.find(row=>row[0]===lesson):rows[0]
    $('#demoName').textContent=p.name+'  ·  #'+p.number
    $('#demoName').style.color=p.color
    const top=keep?list.scrollTop:0
    list.replaceChildren()
    for(const row of rows){
      const [id,title,tip,...sequence]=row
      const button=document.createElement('button')
      button.dataset.demo=id
      button.innerHTML='<span class="row"><b>'+title+'</b><span class="demoKeys">'+demoKeys(sequence)+'</span></span><small>'+keyText(tip)+'</small>'
      button.onclick=()=>play(row,button,true)
      list.append(button)
    }
    list.scrollTop=top
    play(active,list.children[rows.indexOf(active)],false)
  }
  function paint(now){
    const t=pausedAt??Math.max(0,(now-started)*.00065)%length()
    paintShowcase(ctx,roster[frame],lesson,t)
    bar.style.transform='scaleX('+t/length()+')'
    steps.forEach((step,i)=>{
      const age=t-step[1]
      keys[i].classList.toggle('lit',age>=0&&age<Math.min(.36,(steps[i+1]?.[1]??Infinity)-step[1]))
    })
  }
  function loop(now){
    if(!info.open||!panel.isConnected)return
    if(pausedAt===null)paint(now)
    requestAnimationFrame(loop)
  }
  pause.onclick=()=>{
    const now=performance.now()
    if(pausedAt===null)pausedAt=(now-started)*.00065%length()
    else{started=now-pausedAt/.00065;pausedAt=null}
    pause.textContent=pausedAt===null?'Pause':'Play'
  }
  bindPlaybook(tab,selectLibrary)
  for(const [button,dir] of [[$('#demoPrev'),-1],[$('#demoNext'),1]])button.onclick=()=>{
    frame=(frame+dir+roster.length)%roster.length
    selectLibrary(tab,true)
  }
  selectLibrary(tab)
  if(!hasArt(spriteSheet))spriteSheet.addEventListener('load',()=>{
    if(info.open&&panel.isConnected)paint(performance.now())
  },{once:true})
  requestAnimationFrame(loop)
}

// A replay uses disposable actors. Neither a click nor a loop advances a real
// player, changes possession, spends a super or injects any match inputs.
function showcaseActor(profile,x,team=0){
  const dir=team?-1:1
  return {...profile,x,y:floor,dir,side:dir,target:580,slot:team,team,v:0,vx:0,
    stride:0,run:0,bounce:0,plant:0,raised:0,coverPose:0,posture:0,reach:0,
    stunned:0,evaded:0,landing:0,passPose:0,catchPose:0,throwing:0,fade:0,fake:0,
    guard:0,contestTime:0,swipeDir:dir}
}
function showcaseFrame(profile,id,t){
  const p=showcaseActor(profile,360)
  const other=roster[(profile.frame+1)%roster.length]
  const q=showcaseActor(other,484,1),ally=showcaseActor(roster[(profile.frame+2)%roster.length],525)
  const s={owner:p,ball:null,elapsed:t,tip:0,actors:[p],focus:p,zoom:1.43,rim:false}
  const progress=(start,duration)=>clamp((t-start)/duration,0,1)
  const ease=(start,duration)=>{
    const k=progress(start,duration)
    return k*k*(3-2*k)
  }
  function run(a,x,dx,start,duration){
    const k=progress(start,duration)
    a.x=x+dx*k;a.stride=(a.x-x)*.038*a.dir
    a.run=k>0&&k<1?dx/duration:0
  }
  function leap(a,start){
    const age=t-start
    if(age<0)return
    const duration=2*a.jump/gravity
    a.y=floor+Math.min(0,-a.jump*age+.5*gravity*age*age)
    a.v=age<duration?-a.jump+gravity*age:0
    if(age>=duration)a.landing=Math.max(0,.15+duration-age)
  }
  function move(name,start,dir=1){
    const spec=moves[name]
    const k=progress(start,spec.duration)
    p.x+=dir*spec.speed*spec.duration*(.7*k+.48*(1-Math.cos(Math.PI*k))/Math.PI)
    if(k>0&&k<1){
      p.move={...spec,name,dir,t:k*spec.duration}
      p.run=dir*spec.speed;p.stride=k*8*dir
    }
  }
  function loose(x,y,extras={}){
    s.owner=null;s.ball={x,y,p,trail:[],...extras}
  }
  function shot(a,start,x,y,special=false){
    if(t<start)return
    const age=t-start,k=progress(start,.69)
    a.throwing=Math.max(0,.3-age)
    if(k<1)loose(mix(x,580,k),mix(y,rim,k)-4*k*(1-k)*78,{p:a,special})
    else loose(580,Math.min(floor-21,rim+220*(age-.69)+280*(age-.69)**2),{p:a,swish:true,age:age-.69})
  }
  function slam(a,start,x,special=false){
    s.rim=true;s.zoom=1
    const duration=special?.68:.39,k=progress(start,duration)
    a.x=mix(x,525,k)
    if(t<start)return
    if(k<1){
      a.slam={t:t-start,duration,special}
      a.y=mix(floor-122,rim+151,k)-Math.sin(k*Math.PI)*(special?134:65)
    }else{
      const age=t-start-duration
      a.y=Math.min(floor,rim+151+gravity*age*age*.5)
      a.throwing=Math.max(0,.3-age)
      loose(580,Math.min(floor-21,rim+220*age+280*age*age),{p:a,swish:true,age})
    }
  }
  function strip(start){
    const age=t-start
    if(age>=0)p.reach=Math.max(0,swipeTime-age)
    if(age>=.1){
      s.owner=p;p.recover=Math.max(0,.48-age)
      q.stunned=Math.max(0,.6-age)
      q.x+=42*ease(start+.1,.29)
    }
  }
  function opponent(){
    s.actors.unshift(q);s.owner=q
    p.x=294;q.x=419
  }
  function passDemo(lob){
    s.zoom=1;s.actors.unshift(ally)
    p.x=154;ally.x=491
    const start=lob?.28:.35,duration=lob?.65:.39
    const k=progress(start,duration)
    if(t<start)return
    p.passPose=Math.max(0,.26-t+start)
    if(lob)leap(ally,.72)
    if(k<1)loose(mix(p.x+45,ally.x,k),mix(floor-(lob?142:92),ally.y-(lob?146:105),k)-4*k*(1-k)*(lob?185:23))
    else{
      s.owner=ally;ally.catchPose=Math.max(0,.2+start+duration-t)
      if(lob)slam(ally,start+duration,491)
    }
  }
  if(id==='super'){
    const key=p.power
    if(t>=.42)p.burst={at:.42,x:360,y:floor}
    if(key==='Meteor'||key==='Solar'){
      slam(p,.42,150,key)
      if(t<.42)p.y=floor-122*ease(.32,.1)
    }else if(key==='Flash'){
      opponent();p.x=166+128*ease(.42,.12);strip(.5)
    }else if(key==='Quake'){
      s.rim=true;s.zoom=1;p.x=450;p.target=width-580;s.owner=null
      if(t>=.42)p.shield=4
      const k=progress(.17,.88),v=progress(1.05,.78)
      loose(64+516*k-346*v,440-136*k-4*k*(1-k)*153+255*v*v)
    }else if(key==='Ghost'){
      s.zoom=1.05;s.actors.unshift(q)
      const k=progress(.42,.43)
      q.x=339;q.evaded=t>=.42?Math.max(0,1.13-t):0
      run(p,154,352,.42,.43)
      if(t>=.42){
        p.burst.x=p.burst.from=154;p.burst.y=floor-80
        if(k<1)p.move={name:'ghost',dir:1,duration:.43,t:.43*k}
      }
    }else if(key==='Blizzard'){
      s.actors.unshift(q);run(p,234,220,.54,.84)
      if(t>=.42){p.protected=2;q.chilled=2}
    }else if(key==='Thunder'){
      s.zoom=1;s.rim=true;p.x=422
      if(t<.42)loose(548-200*t,rim-100*t+gravity*t*t*.5)
      else slam(p,.42,422,key)
    }else if(key==='Tempest'){
      s.owner=null;p.x=320
      if(t<.42)loose(626-375*t,448+130*t)
      else{s.owner=p;p.burst.from=469;p.burst.y=503;p.catchPose=Math.max(0,.64-t)}
    }else{
      s.zoom=1;s.rim=true
      p.x=key==='Flare'?320-210*ease(.42,.36):key==='Eclipse'?118+305*ease(.42,.52):148
      const release=key==='Flare'?.78:key==='Eclipse'?.94:.42
      if(t>=.42&&t<release)p.launch={from:320}
      p.y=floor-(key==='Lightning'?0:188)*ease(.42,release-.42||.1)*(1-ease(release,.49))
      shot(p,release,p.x+57,key==='Lightning'?floor-148:floor-336,key)
    }
  }else if(id==='shoot'||id==='fade'||id==='dunk'){
    s.rim=true;s.zoom=1
    const peak=.25+p.jump/gravity
    leap(p,.25)
    if(id==='dunk')slam(p,.49,428)
    else{
      p.x=id==='fade'?337-174*progress(.25,peak-.25):172
      if(id==='fade'&&t>=peak)p.fade=Math.max(0,.39-t+peak)
      shot(p,peak,p.x+56,floor-p.jump**2/(2*gravity)-148)
    }
  }else if(id==='jump'){
    s.zoom=1;s.owner=null
    const second=.2+2*p.jump/gravity+secondJumpDelay(p)
    leap(p,t<second?.2:second)
  }else if(id==='move'){
    if(t<.94)run(p,465,-208,.2,.66)
    else run(p,257,208,.94,.66)
  }else if(id==='fake'||id==='hesi'){
    const start=id==='fake'?.43:.35
    if(t>=start){p.fake=Math.max(0,.36-t+start);p.hesi=id==='hesi'}
    if(id==='hesi'){
      s.actors.unshift(q);q.x=354;s.zoom=1
      run(p,211,300,.73,.7);leap(q,.47)
      q.raised=clamp((floor-q.y)/72,0,1)
    }
  }else if(['steal','guard','hands','box','contest','block'].includes(id)){
    opponent()
    if(id==='steal'){
      run(q,540,-133,.12,.53)
      strip(.62)
    }else if(id==='box'){
      s.zoom=1
      p.plant=ease(.36,.15)
      run(p,226,166,.51,.9);p.dir=-1
      q.x=p.x+115
      loose(130+98*t,Math.min(floor-21,254+330*t*t))
    }else if(id==='contest'||id==='block'){
      s.zoom=1
      leap(q,.31);leap(p,.46)
      const block=id==='block'
      p.raised=ease(block?.68:.46,.11)*(1-ease(1.21,.18))
      p.contestTime=p.raised
      if(block&&t>=.68)p.guard=Math.max(0,1.05-t)
      if(t>=.73){
        const age=t-.73
        q.throwing=Math.max(0,.3-age)
        if(block)loose(360+175*age,Math.min(floor-21,344-130*age+620*age*age),{blocked:true})
        else loose(360-320*age,322-425*age+390*age*age)
      }
    }else{
      run(q,541,-144,.23,.53)
      if(id==='guard')p.plant=ease(.36,.13)
      else{p.raised=ease(.33,.14);if(t>=.78)q.fake=Math.max(0,1.14-t)}
    }
  }else if(id==='lob'||id==='pass'){
    s.rim=id==='lob';passDemo(id==='lob')
  }else if(id==='switch'){
    s.actors.unshift(ally);p.x=242;ally.x=471
    if(t>=.73)s.focus=ally
  }else if(id==='screen'){
    const pop=offense[localTeam]==='pop'
    s.zoom=1;s.rim=true;s.actors.unshift(q,ally)
    run(ally,585,-221,.22,.62)
    ally.plant=ease(.81,.12)*(1-ease(1.31,.12))
    if(t>1.35)run(ally,364,pop?-225:215,1.35,.64)
    q.x=276;q.plant=1-ease(.94,.14)
    q.evaded=t>.94?Math.max(0,1.64-t):0
    run(p,129,pop?414:308,.86,.92)
  }else if(id==='protect'||id==='burst'){
    const burst=id==='burst'
    run(p,burst?147:227,burst?125:254,burst?.2:.28,burst?.7:1.26)
    p.coverPose=ease(burst?.2:.28,.13)*(burst?1-ease(.9,.1):1)
    if(burst){s.zoom=1.14;move('dash',.9)}
  }else{
    p.x=213
    if(id==='spin')move('spin',.35)
    else{
      move('dash',.42)
      if(id!=='dash')move('cross',.62,-1)
      if(id==='step'){
        if(t>=.85&&t<1.1)p.fake=1.21-t
        move('step',1.1)
      }
    }
  }
  for(const a of s.actors)a.bounce=t*10+Math.abs(a.x)*.01
  return s
}

function paintShowcase(ctx,profile,id,t){
  const s=showcaseFrame(profile,id,t),previous=c
  c=ctx
  c.save()
  try{
    c.lineJoin=c.lineCap='round'
    rect(0,0,720,540,gradient(0,540,'#161833','#2a3262','#10122a'))
    for(let i=0;i<15;i++)rect(i*52,0,1,540,'#99dcff16')
    for(let j=0;j<9;j++)rect(0,j*52,720,1,'#99dcff16')
    for(const side of [-1,1]){
      path(profile.color+'16',0,360+side*330,0,360+side*250,0,360+side*14,445,360+side*195,445)
    }
    rect(0,420,720,8,profile.color)
    rect(0,428,720,112,gradient(428,540,'#725172','#402d5a','#252140'))
    path('#fff6',3,0,448,720,448)
    oval(360,493,273,37,null,'#fff4',4)
    c.translate(360,491);c.scale(s.zoom,s.zoom);c.translate(-360,-floor)
    if(s.rim){
      c.save();c.translate(580+hoop,0);c.scale(-1,1)
      path(ink,21,25,floor,25,rim+64,87,rim-72)
      path('#606491',11,25,floor,25,rim+64,87,rim-72)
      hoopArt();net(-1,false,s);c.restore()
    }
    let holder
    for(const a of s.actors){
      oval(a.x,floor,54,10,'#08092194')
      if(a===s.focus)oval(a.x,floor,61,13,null,colors[0],3)
      powerEffects(a,s)
      const state=pose(a,s)
      if(s.owner===a)holder=state
      player(a,state,s)
    }
    for(const a of s.actors)if(a.reach)drawSwipe(a,pose(a,s))
    basketball(holder,s)
    if(s.rim){
      c.save();c.translate(580,rim);c.scale(-1,1);net(-1,true,s);c.restore()
    }
  }finally{
    c.restore()
    c=previous
  }
}
