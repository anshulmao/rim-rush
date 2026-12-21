'use strict'
const $=s=>document.querySelector(s)
const info=$('#info')
const slotNames=['You','Opponent 1','Teammate','Opponent 2']
let cupDraft=false,focusId=0
const visibleSlots=()=>cupDraft?(doubles?[0,2]:[0]):doubles?[0,2,1,3]:[0,1]
let activeSlot=0,returnMode='home',savedSetup
function show(state){
  mode=state
  resetKeys()
  for(const screen of ['home','lineup','draw','break']){
    $('#'+screen).hidden=screen==='break'?!['pause','end'].includes(mode):screen!==state
  }
  $('#where').textContent=mode==='home'?'Rim Rush':cup&&mode!=='draw'?'Cup  ·  '+cup.rounds[cup.index].name:
    practice&&mode!=='lineup'?'Practice court':'Rim Rush'
  $('#pause').hidden=mode!=='play'
  if(mode==='lineup')renderTeams()
  if(mode==='draw')renderCup()
  if(mode==='pause'||mode==='end'){
    const end=mode==='end'
    const won=human.score>cpu.score,champion=end&&cup&&won&&cup.index===3
    const title=champion?'Champions!':cup&&!won?'Eliminated':human.score===cpu.score?'Draw':won?'You win!':'CPU wins'
    $('#break h2').textContent=end?title:'Paused'
    $('#matchType').textContent=(doubles?'2v2':'1v1')+' · '+(practice?'Practice':cup?'Cup · '+cup.rounds[cup.index].name:'Quick Match · '+quickLevels[roundLevel])
    $('#result').textContent=human.score+'  –  '+cpu.score
    $('#medal').toggleAttribute('hidden',!champion)
    $('#editTeams').hidden=!!cup
    $('#outcome').hidden=!cup||!end
    if(cup&&end)$('#outcome').textContent=champion?'Four straight wins · Rooftop Cup winners':won?'Up next · '+stages[cup.index+1]:'Wins · '+cup.index+' / 4'
    $('#resume').textContent=!end?'Resume':!cup?'Rematch':won&&!champion?'Continue':'New cup'
  }
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur()
}
function begin(training=false){
  if(window.AudioContext){
    audio??=new AudioContext()
    audio.resume().catch(()=>{})
  }
  practice=training
  init()
  if(!practice)toss()
  else announce('PRACTICE  →',colors[0])
  show('play');draw();beep(360,.18,780)
}
function finishMatch(){
  if(cup)cup.rounds[cup.index].result=human.score+'–'+cpu.score
  show('end')
  beep(human.score>cpu.score?530:190,.6,human.score>cpu.score?1040:80)
}
function mainMenu(){cup=null;practice=false;cupDraft=false;show('home')}
function chooseTeams(forCup=false){
  savedSetup={lineup:[...lineup],doubles}
  returnMode=mode
  activeSlot=0;focusId=lineup[0]
  cupDraft=forCup
  show('lineup')
}
const stages=['First round','Quarterfinal','Semifinal','Final']
const stageLevels=['Rookie','Pro','All-Star','Legend']
const quickLevels=['Classic',...stageLevels]
function buildCup(){
  const team=doubles?[lineup[0],lineup[2]]:[lineup[0]]
  // Rank balanced groups, randomizing close seeds. No repeat opponents.
  const pool=roster.filter(p=>!team.includes(p.frame)).map(p=>({
    id:p.frame,seed:rating(p).reduce((a,v)=>a+v,0)+Math.random()*24
  })).sort((a,b)=>a.seed-b.seed)
  const rounds=stages.map((name,i)=>{
    const ids=doubles?pool.slice(i*2,i*2+2).map(p=>p.id):
      [pool[Math.floor(i*(pool.length-1)/3)].id]
    return {name,level:stageLevels[i],ids,seconds:gameLength+(i===3?30:0)}
  })
  cup={team,rounds,index:0}
  show('draw')
}
function renderCup(){
  $('#drawBack').textContent=cup.index===0?'‹  Back':'Main menu'
  $('#drawSize').textContent=doubles?'2v2':'1v1'
  $('#cupPlayers').textContent=cup.team.map(id=>roster[id].name).join(' + ')
  $('#cupTeam').replaceChildren(...cup.team.map(id=>portrait(roster[id],false)))
  $('#rounds').replaceChildren()
  cup.rounds.forEach((round,i)=>{
    const row=document.createElement('div')
    row.className='round'+(i===cup.index?' current':round.result?' won':'')
    row.innerHTML='<strong>0'+(i+1)+'</strong><div class="stageTitle">'+round.name+
      '<small>'+round.level+' · '+formatClock(round.seconds)+'</small></div>'
    const portraits=document.createElement('div')
    portraits.append(...round.ids.map(id=>portrait(roster[id],true)))
    row.append(portraits)
    const names=document.createElement('span')
    names.textContent=round.ids.map(id=>roster[id].name).join(' + ')
    row.append(names)
    const state=document.createElement('b')
    state.textContent=round.result?'✓ '+round.result:(i===cup.index?'Next':'—')
    row.append(state)
    $('#rounds').append(row)
  })
  $('#upNext').textContent=cup.index===3?'Legend final  ·  30 extra seconds':'Round '+(cup.index+1)+' of 4  ·  Single elimination'
  $('#playRound').textContent=cup.index===3?'Play final  ▶':'Play round  ▶'
}

function launch(){
  if(cupDraft)buildCup()
  else begin()
}
function resume(){
  if(mode==='pause'){togglePause();return}
  if(!cup){begin();return}
  if(human.score>cpu.score&&cup.index<3){
    cup.index++
    show('draw')
  }else{
    mainMenu()
    chooseTeams(true)
  }
}
function leaveDraw(){
  if(cup.index>0){mainMenu();return}
  cup=null
  show('lineup')
}

function updateModes(){
  for(const b of document.querySelectorAll('[data-mode]')){
    b.setAttribute('aria-pressed',String(Number(b.dataset.mode)===(doubles?2:1)))
  }
}
function setSize(two){
  doubles=two
  updateModes()
  if(mode==='lineup'){
    if(!doubles&&activeSlot>1){activeSlot=0;focusId=lineup[0]}
    renderTeams()
  }
}
function rating(p){
  return [p.three,Math.round(p.dunk/1.9),Math.round(p.speed/4.5),Math.round(p.jump/9.4),p.block,p.steal]
}
const metricNames=['3PT','Dunk','Speed','Jump','Block','Steal']
const metrics=[
  ['three','3PT','Accuracy beyond the arc'],
  ['dunk','Dunk','Takeoff range and finishing'],
  ['dash','Speed','Movement across the court'],
  ['full','Jump','Height on shots and rebounds'],
  ['shield','Block','Shot pressure and dunk blocks'],
  ['steal','Steal','Reach on a dribble swipe']
]
function scout(p){
  $('#profile').style.setProperty('--tint',p.color)
  $('#scout').innerHTML=rating(p).map((v,i)=>{
    const [symbol,label,help]=metrics[i]
    return '<div class="rating">'+icon(symbol)+'<strong>'+label+'</strong><b>'+v+'</b>'+
      '<div class="track"><div style="width:'+v+'%"></div></div><span>'+help+'</span></div>'
  }).join('')
  const s=powers[p.power]
  $('#signature').innerHTML=icon(s.icon)+'<div><h3>'+s.name+'<small> Z &nbsp; / &nbsp; '+s.role+'</small></h3><p>'+s.desc+'</p></div>'
}
function portrait(p,mirror){
  const pic=document.createElement('canvas')
  pic.width=pic.height=300
  const ctx=pic.getContext('2d')
  if(mirror){ctx.translate(300,0);ctx.scale(-1,1)}
  head(p,150,150,296,ctx)
  return pic
}

const artPairs=['storm','rush','orbit','ice','crown']
const roleName=slot=>slot===1&&!doubles?'Opponent':slotNames[slot]
const wrap=i=>(i+roster.length)%roster.length
const deck=$('#bench')
function buildDeck(){
  for(const p of roster){
    const b=document.createElement('button')
    b.className='collectible'
    b.dataset.player=p.frame
    b.style.setProperty('--tint',p.color)
    const pair=artPairs[Math.floor(p.frame/2)]
    if(pair)b.style.setProperty('--art','url("cards-'+pair+'.png")')
    b.style.setProperty('--crop',p.frame%2?'right':'left')
    b.innerHTML='<span class="faceArt"></span><span class="foil"></span><span class="serial">#'+
      p.number+'</span><span class="cardName">'+p.name+'<small>'+p.trait+'</small></span>'
    if(!pair)b.firstElementChild.append(portrait(p,false))
    b.onclick=()=>p.frame===focusId?draft(p.frame):browse(p.frame)
    deck.append(b)
    const pip=document.createElement('button')
    pip.setAttribute('aria-label','View '+p.name)
    pip.title=p.name+' · '+p.trait
    pip.onclick=()=>browse(p.frame)
    $('#pips').append(pip)
  }
}
function browse(id){
  focusId=wrap(id)
  const p=roster[focusId]
  for(const b of deck.children){
    const n=Number(b.dataset.player)
    let offset=wrap(n-focusId)
    if(offset>roster.length/2)offset-=roster.length
    const level=Math.abs(offset),primary=!level
    b.style.setProperty('--offset',clamp(offset,-2,2))
    b.dataset.distance=Math.min(2,level)
    b.dataset.position=offset<0?'left':offset>0?'right':'center'
    b.tabIndex=level<2?0:-1
    b.setAttribute('aria-hidden',level>1)
    b.setAttribute('aria-label',(primary?'Pick ':'View ')+roster[n].name)
    $('#pips').children[n].setAttribute('aria-pressed',primary)
  }
  const other=lineup.indexOf(focusId)
  const swap=visibleSlots().includes(other)&&other!==activeSlot
  $('#assign').textContent=(swap?'Swap in ':other===activeSlot?'Confirm ':'Pick ')+p.name
  $('#assign').title=swap?'Swap with '+roleName(other):'Select for '+roleName(activeSlot)
  $('#selectTitle').textContent=roleName(activeSlot)
  $('#rosterReadout').textContent=roleName(activeSlot)+' · '+p.name+' · '+p.trait+
    ' · '+powers[p.power].name+' · '+(focusId+1)+' of '+roster.length
  $('#lineup').style.setProperty('--glow',p.color)
  scout(p)
}
function renderTeams(){
  const slots=$('#slots')
  $('#lineup h2').textContent=cupDraft?'Pick your squad':'Choose teams'
  $('#lineupDrill').hidden=cupDraft
  $('#tipOff').textContent=cupDraft?'View draw  ▶':'Play match  ▶'
  slots.replaceChildren()
  for(const slot of visibleSlots()){
    if(slot===1){
      const vs=document.createElement('em')
      vs.textContent='VS';slots.append(vs)
    }
    const p=roster[lineup[slot]]
    const b=document.createElement('button')
    b.dataset.slot=slot
    b.style.setProperty('--tint',colors[slot%2])
    b.setAttribute('aria-pressed',slot===activeSlot)
    b.append(portrait(p,slot%2))
    const labels=document.createElement('span')
    labels.innerHTML='<small>'+roleName(slot)+'</small><b>'+p.name+'</b>'
    b.append(labels)
    b.onclick=()=>{activeSlot=slot;focusId=p.frame;renderTeams()}
    slots.append(b)
  }
  if(cupDraft){
    const details=document.createElement('div')
    details.className='cupDetails'
    details.innerHTML='<svg viewBox="0 0 24 24"><use href="#goblet"/></svg><div>Rooftop Cup<small>4 rounds · '+formatClock(gameLength)+' games · '+formatClock(gameLength+30)+' final</small></div>'
    slots.append(details)
  }
  if(!deck.children.length)buildDeck()
  browse(focusId)
}
$('#assign').onclick=()=>draft(focusId)
$('#previous').onclick=()=>browse(focusId-1)
$('#next').onclick=()=>browse(focusId+1)
let swipe=null,lastWheel=-Infinity
deck.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  swipe={id:e.pointerId,x:e.clientX,dx:0}
}
deck.onpointermove=e=>{
  if(!swipe||e.pointerId!==swipe.id)return
  swipe.dx=e.clientX-swipe.x
  if(Math.abs(swipe.dx)>7){
    if(e.isTrusted)deck.setPointerCapture(e.pointerId)
    deck.style.setProperty('--drag',clamp(swipe.dx,-110,110)+'px')
  }
}
function endSwipe(e){
  if(!swipe||swipe.id!==e.pointerId)return
  deck.style.removeProperty('--drag')
  if(e.type==='pointerup'&&Math.abs(swipe.dx)>Math.max(20,deck.clientWidth*.06)){
    browse(focusId-Math.sign(swipe.dx))
  }
  swipe=null
}
deck.onpointerup=deck.onpointercancel=endSwipe
deck.addEventListener('wheel',e=>{
  const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
  if(e.ctrlKey||Math.abs(delta)<3)return
  e.preventDefault()
  if(e.timeStamp-lastWheel<240)return
  lastWheel=e.timeStamp
  browse(focusId+Math.sign(delta))
},{passive:false})
function draft(id){
  const old=lineup.indexOf(id)
  if(old>=0)lineup[old]=lineup[activeSlot]
  lineup[activeSlot]=id
  const order=visibleSlots()
  activeSlot=order[(order.indexOf(activeSlot)+1)%order.length]
  focusId=lineup[activeSlot]
  renderTeams()
  beep(410,.08,610)
}
function cancelDraft(){
  lineup=savedSetup.lineup
  setSize(savedSetup.doubles)
  show(returnMode)
}
function togglePause(){
  if(mode==='play')show('pause')
  else if(mode==='pause')show('play')
}
$('#go').onclick=()=>begin()
$('#tipOff').onclick=launch
$('#tournament').onclick=()=>chooseTeams(true)
$('#teams').onclick=$('#editTeams').onclick=()=>chooseTeams(false)
$('#drawBack').onclick=leaveDraw
$('#playRound').onclick=()=>begin()
$('#practice').onclick=$('#lineupDrill').onclick=()=>begin(true)
$('#pause').onclick=togglePause
$('#resume').onclick=resume
$('#back').onclick=cancelDraft
$('#quit').onclick=mainMenu
$('#shuffle').onclick=()=>{
  const options=roster.map(p=>p.frame)
  lineup=lineup.map(()=>options.splice(Math.floor(Math.random()*options.length),1)[0])
  focusId=lineup[activeSlot]
  renderTeams()
}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>setSize(b.dataset.mode==='2')
$('#sound').onclick=()=>{
  muted=!muted
  $('#waves').style.opacity=muted?0:1
  $('#sound').style.opacity=muted?.58:1
  $('#sound').setAttribute('aria-label',muted?'Enable sound':'Mute')
}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('main').requestFullscreen()
function dialog(title,body){
  if(mode==='play')show('pause')
  $('#info h2').textContent=title
  $('#sheet').innerHTML=body
  info.showModal()
}
function closeDialog(){
  info.close()
  if(mode==='halftime'){
    secondHalf()
    show('play')
    draw()
  }
}
$('#closeInfo').onclick=closeDialog
info.addEventListener('cancel',e=>{e.preventDefault();closeDialog()})
info.addEventListener('click',e=>{
  if(e.target!==info)return
  const r=info.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()
})
function table(head,rows,cls=''){
  const th=head.map(v=>'<th>'+v+'</th>').join('')
  const tr=rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')
  return '<table class="'+cls+'"><thead><tr>'+th+'</tr></thead><tbody>'+tr+'</tbody></table>'
}
function courtChoices(){
  return '<div class="courts" role="group" aria-label="Court">'+
    venues.map((v,i)=>'<button data-venue="'+i+'" aria-pressed="'+(venue===i)+'" style="--tint:'+v.accent+'">'+
      '<img alt="" src="'+v.file+'"><span>'+v.name+'</span></button>').join('')+'</div>'
}
function bindCourts(close=false){
  for(const choice of info.querySelectorAll('[data-venue]'))choice.onclick=()=>{
    venue=Number(choice.dataset.venue)
    const v=venues[venue]
    $('#venue span').textContent=v.name
    document.documentElement.style.setProperty('--scene','url("'+v.file+'")')
    canvas.setAttribute('aria-label',v.name+' basketball court. Attack right in the first half and left in the second.')
    for(const b of choice.parentElement.children)b.setAttribute('aria-pressed',b===choice)
    if(mode==='pause'||mode==='end')draw()
    if(close)info.close()
    beep(270,.12,530)
  }
}
$('#venue').onclick=()=>{
  dialog('Choose court',courtChoices())
  bindCourts(true)
  info.querySelector('[data-venue][aria-pressed=true]').focus()
}
const attackOptions=[
  ['auto','Auto','Find space and react to your drive.'],
  ['three','3PT line','Stay outside the arc for a catch-and-shoot three.'],
  ['cut','Cut to rim','Cut to the hoop. Lob with W + K and tap L during the pass.'],
  ['screen','Screen','Set a screen on the defender, then roll to the basket.'],
  ['random','Random','Choose a three, cut or screen each possession.']
]
const guardOptions=[
  ['back','Stay back','Protect the paint and give up more outside shots.'],
  ['half','Half-court press','Pick up the ball handler at midcourt.'],
  ['full','Full-court press','Challenge the ball handler from the baseline. Watch for cuts.'],
  ['random','Random','Choose a defensive formation each possession.']
]
function tacticRows(playerOnly=false){
  const teams=playerOnly?['Your teammate']:['Your teammate','Opponents']
  const rows=(options,selection,key)=>teams.map((title,team)=>
    '<div class="strategy"><strong>'+title+'</strong><div class="choices" role="group" aria-label="'+title+' '+(key==='play'?'offense':'defense')+'">'+
    options.map(([id,label,desc])=>'<button title="'+desc+'" data-team="'+team+'" data-'+key+'="'+id+'" aria-pressed="'+(selection[team]===id)+'">'+icon(id)+'<span>'+label+'</span></button>').join('')+
    '</div></div>').join('')
  return '<h3>Offense · 2v2</h3>'+rows(attackOptions,offense,'play')+
    '<h3>Defense</h3>'+rows(guardOptions,defense,'plan')+
    '<p id="planDetail" aria-live="polite">'+(playerOnly?'Adjust your teammate’s tactics before the second half.':'Choose a tactic to see how it works. Your teammate plays in 2v2.')+'</p>'
}
function bindTactics(){
  for(const b of info.querySelectorAll('[data-team]'))b.onclick=()=>{
    const {team,play,plan}=b.dataset
    const choices=play?attackOptions:guardOptions
    const selected=play?offense:defense
    selected[team]=play||plan
    pickTactics(+team,play?'attack':'defense')
    for(const other of b.parentElement.children)other.setAttribute('aria-pressed',other===b)
    $('#planDetail').textContent=choices.find(([id])=>id===selected[team])[2]
    for(const p of players){
      p.think=0;p.mark=null
      if(p.team===+team&&play){p.settingPick=p.rolling=false;p.route=null;p.routeTime=0}
    }
  }
}
onHalftime=()=>{
  show('halftime')
  dialog('Halftime','<div id="durations"><div class="halfScore"><b>'+human.score+' – '+cpu.score+
    '</b> ← Attack left · '+(secondBall===0?'Your ball':'CPU ball')+'</div>'+tacticRows(true)+
    '<button id="done">Start second half ▶</button></div>')
  bindTactics()
  $('#done').onclick=closeDialog
  $('#done').focus()
}
$('#settings').onclick=()=>{
  const notice=mode==='draw'&&cup.index===0||(mode==='lineup'&&cupDraft)?'This applies to the upcoming cup.':
    cup?'Changes apply after this cup.':'Changes apply to your next match.'
  dialog('Settings','<div id="durations"><div class="settingsTabs" role="group" aria-label="Settings section">'+
    '<button id="matchTab" aria-pressed="true" aria-controls="matchPanel">'+icon('auto')+'Match</button>'+
    '<button id="tacticTab" aria-pressed="false" aria-controls="tacticPanel">'+icon('screen')+'Tactics</button></div>'+
    '<section id="matchPanel"><h3>Game length</h3><div class="choices">'+
    [30,60,90,120,180,300].map(t=>'<button data-time="'+t+'">'+formatClock(t)+'</button>').join('')+
    '</div><p id="lengthDetail" aria-live="polite"></p><p>'+notice+'</p>'+
    '<h3 id="aiTitle">Quick Match difficulty</h3><div class="choices" role="group" aria-labelledby="aiTitle">'+
    quickLevels.map((name,i)=>'<button data-level="'+i+'">'+name+'</button>').join('')+
    '</div><p id="aiDetail" aria-live="polite"></p><h3>Court</h3>'+courtChoices()+'</section>'+
    '<section id="tacticPanel" hidden>'+tacticRows()+'</section><button id="done">Done</button></div>')
  const sections=[$('#matchTab'),$('#tacticTab')]
  for(const tab of sections)tab.onclick=()=>{
    for(const b of sections){
      b.setAttribute('aria-pressed',tab===b)
      document.getElementById(b.getAttribute('aria-controls')).hidden=tab!==b
    }
  }
  bindTactics()
  bindCourts()
  function selectLevel(level){
    quickLevel=level
    for(const b of info.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',Number(b.dataset.level)===level)
    const description=level?'Rooftop Cup '+stages[level-1].toLowerCase()+' AI':'Original Quick Match AI'
    $('#aiDetail').textContent=description+' · Applies to your next Quick Match or rematch.'
  }
  for(const b of info.querySelectorAll('[data-level]'))b.onclick=()=>selectLevel(Number(b.dataset.level))
  selectLevel(quickLevel)
  function selectLength(seconds){
    gameLength=seconds
    for(const b of info.querySelectorAll('[data-time]'))b.setAttribute('aria-pressed',Number(b.dataset.time)===seconds)
    $('#lengthDetail').textContent='Two '+formatClock(seconds/2)+' halves · Switch baskets at halftime · Cup final '+formatClock(seconds+30)
    if(mode==='lineup'&&cupDraft)renderTeams()
    if(mode==='draw'&&cup.index===0){
      cup.rounds.forEach((r,i)=>r.seconds=seconds+(i===3?30:0))
      renderCup()
    }
  }
  for(const b of info.querySelectorAll('[data-time]'))b.onclick=()=>selectLength(Number(b.dataset.time))
  selectLength(gameLength)
  $('#done').onclick=()=>info.close()
}
$('#stats').onclick=()=>{
  const ratings=table(['Player',...metricNames,'Super'],roster.map(p=>[
    '<strong style="color:'+p.color+'">'+p.name+'</strong>',...rating(p),powers[p.power].name
  ]))
  const live=['play','pause','end'].includes(mode)
  const box=live?table(['Player','Points','Assists','Steals','Blocks','Rebounds'],players.map(
    p=>[p.name,p.points,p.assists,p.steals,p.blocks,p.rebounds]))+'<h3>Ratings</h3>':''
  dialog('Player stats',box+ratings+'<p>Ratings out of 100. Earn 10 charge per super. Each team can use two per game.</p>')
}
$('#guide').onclick=()=>dialog('How to play',table([],[
  ['A / D  or  ← / →','Move. Double-tap either direction to sprint through a defender.'],
  ['Space  or  ↑','Jump at tip-off. A jump with the ball triggers a shot on landing. Switch baskets at halftime.'],
  ['L · Attack','Shoot near the peak. Tap L during or after a pass to tell your teammate to shoot.'],
  ['K · Attack','Pass or call for a return pass in 2v2. Use W + K to lob over traffic. Near the rim, tap L during the lob for an alley-oop.'],
  ['K · Defense','Hold for hands up. Space + K contests a shot in the air. Cover a receiver tightly to intercept.'],
  ['L · Defense','Strip a dribbler to stun them for half a second. Swipe near a receiver to intercept. Jump and tap L to block.'],
  ['Shift','Stop drives. During a rebound, hold Shift and move into a grounded opponent with A or D to push them away.'],
  ['S  or  ↓','Pump fake on offense. Try D D A S D for a step-through.'],
  ['Z','Spend 10 charge for a super. Use the ball handler on offense or an eligible defender. Two per team each game.'],
  ['Esc','Pause or resume. In practice, press R to reset the play.']
],'rules')+'<p><strong>Charge</strong> &nbsp; +1 for a two, +2 for a dunk or three, +3 for a three after a move. Add 1 for an assist, steal, steal leading to a basket, block or defensive rebound.</p>')
$('#moves').onclick=()=>dialog('Skill moves',table([],[
  ['D D  or  A A','Sprint. Double-tap to burst past a set defender.'],
  ['D D A','Crossover. Sprint right, then snap back left with a low dribble.'],
  ['D D A S D','Step-through. Cross back, sell the fake with S, then push right through the opening.'],
  ['W + D  or  W + A','Spin. Hold W and tap the direction you want to exit.'],
  ['Space + A, then L','Fadeaway. Jump away from the hoop and shoot at the peak. Use D after halftime.'],
  ['W + K','Lob or call for a lob. When your teammate is near the rim, press L during the lob to finish an alley-oop.']
],'rules')+'<p>Chain taps less than 0.38 seconds apart while dribbling. Swap A and D to mirror a crossover or step-through. Try them on the practice court.</p>')

const playKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown',
  'KeyK','KeyL','KeyJ','KeyX','KeyZ','Space','ShiftLeft','ShiftRight','KeyR'])
window.addEventListener('keydown',e=>{
  if(info.open||e.ctrlKey||e.metaKey||e.altKey)return
  const code=e.code
  if(code==='Escape'){
    if(e.repeat)return
    if(mode==='lineup')cancelDraft()
    else if(mode==='draw')leaveDraw()
    else if(mode==='end')mainMenu()
    else togglePause()
    return
  }
  if(mode!=='play'){
    if(e.repeat)return
    if(mode==='lineup'&&code==='Space'&&e.target instanceof HTMLButtonElement&&
      e.target.matches(':focus-visible')&&!e.target.closest('#carousel'))return
    if(mode==='lineup'&&['ArrowLeft','ArrowRight','Space'].includes(code)){
      e.preventDefault()
      if(code==='Space')draft(focusId)
      else browse(focusId+(code==='ArrowLeft'?-1:1))
      return
    }
    if(code==='Enter'&&!(e.target instanceof HTMLButtonElement)){
      if(mode==='lineup')launch()
      else if(mode==='home'||mode==='draw')begin()
      else $('#resume').click()
    }
    if(mode==='lineup'&&/^Digit[0-9]$/.test(code))draft((Number(code.at(-1))||10)-1)
    return
  }
  if(!playKeys.has(code))return
  e.preventDefault()
  if(e.repeat)return
  if(code==='KeyR'&&practice){
    init();announce('READY!',colors[0]);return
  }
  control(code)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{if(mode==='play')show('pause')})
let last=0,lag=0
function loop(now){
  if(mode==='play'){
    lag+=Math.min(.1,(now-last)/1000)
    while(lag>=step){tick(step);lag-=step}
    draw()
  }else lag=0
  last=now
  requestAnimationFrame(loop)
}
for(const sheet of sheets)sheet.onload=()=>{if(mode==='lineup')renderTeams()}
updateModes()
show('home')
requestAnimationFrame(loop)
