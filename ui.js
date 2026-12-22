'use strict'
const $=s=>document.querySelector(s)
const info=$('#info')
const slotNames=['You','Opponent 1','Teammate','Opponent 2']
let cupDraft=false,focusId=0,flipped=false
const visibleSlots=()=>cupDraft?(doubles?[0,2]:[0]):doubles?[0,2,1,3]:[0,1]
const mySlots=()=>visibleSlots().filter(i=>!online||i%2===localTeam)
const localWon=()=>players[localTeam].score>players[1-localTeam].score
let activeSlot=0,returnMode='home',savedSetup
function show(state){
  mode=state
  $('main').classList.toggle('rushMode',!!challenge)
  updateSwitchHint()
  physicalKeys.clear()
  resetKeys()
  for(const screen of ['home','lineup','draw','break']){
    $('#'+screen).hidden=screen==='break'?!['pause','end'].includes(mode):screen!==state
  }
  $('#where').textContent=challenge?'Dribble Rush':online?'Friend match':mode==='home'?'Rim Rush':cup&&mode!=='draw'?'Cup  ·  '+cup.rounds[cup.index].name:
    practice&&mode!=='lineup'?'Practice court':'Rim Rush'
  $('#pause').hidden=mode!=='play'
  if(mode==='lineup')renderTeams()
  if(mode==='draw')renderCup()
  if(mode==='pause'||mode==='end'){
    const end=mode==='end'
    if(challenge){renderChallengeBreak(end);return}
    $('#break').classList.remove('rushResult')
    $('#challengeSummary').hidden=true
    const won=localWon(),champion=end&&cup&&won&&cup.index===3
    const terminalCup=end&&!!cup&&(!won||cup.index===3)
    const title=champion?'Champions!':cup&&!won?(cup.index===3?'Runner-up':'Eliminated'):human.score===cpu.score?'Draw':won?'You win!':online?'Friend wins':'CPU wins'
    $('#break h2').textContent=end?title:'Paused'
    $('#matchType').textContent=(doubles?'2v2':'1v1')+' · '+(online?'Friend match':practice?'Practice':cup?'Cup · '+cup.rounds[cup.index].name:'Quick Match · '+quickLevels[roundLevel])
    $('#result').textContent=players[localTeam].score+'  –  '+players[1-localTeam].score
    $('#rivalLabel').textContent=online?'Friend':'CPU'
    $('#break').style.setProperty('--local-team',colors[localTeam])
    $('#break').style.setProperty('--rival-team',colors[1-localTeam])
    const ceremony=end&&(terminalCup||won&&!cup)
    const trophy=ceremony&&(!cup||cup.index===3)
    $('#break').classList.toggle('finished',end)
    $('#break').classList.toggle('victory',ceremony)
    $('#break').classList.toggle('champion',!!champion)
    $('#ceremony').hidden=!ceremony
    $('#honors').hidden=!(ceremony&&trophy&&won)
    $('#roundBadges').hidden=!end||ceremony
    $('#matchBox').hidden=!end
    $('#matchMvp').hidden=!end
    $('#cupLeaderboard').hidden=!(end&&cup)
    if(end){
      $('#matchBox').innerHTML=matchBoxScore()
      renderMatchMvp(terminalCup)
      if(ceremony)startVictory(champion,won?localTeam:1-localTeam,trophy,won)
      else renderMatchHighlights()
    }
    $('#editTeams').hidden=!!cup||online
    $('#outcome').hidden=!cup||!end
    if(cup&&end)$('#outcome').textContent=champion?'Four straight wins · Rooftop Cup winners':won?'Up next · '+stages[cup.index+1]:
      cup.index===3?'CPU wins the Rooftop Cup':'Round winners · '+players.filter(p=>p.team===1).map(p=>p.name).join(' + ')
    $('#resume').textContent=!end?'Resume':!cup?'Rematch':won&&!champion?'Continue':'New cup'
  }
  if(online)roomUI()
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur()
}
function enableAudio(){
  if(window.AudioContext){
    audio??=new AudioContext()
    audio.resume().catch(()=>{})
  }
}
// A quick click on a cold connection should never start the clock behind missing art.
function waitForCourt(start){
  dialog('Loading court','<div id="prepare" role="status"><p>Getting '+venues[venue].name+' ready…</p><div class="track"></div></div>')
  const panel=$('#prepare')
  const current=()=>info.open&&panel.isConnected
  prepareArt(venue).then(()=>{
    if(!current())return
    info.close()
    start()
  },()=>{
    if(!current())return
    panel.innerHTML='<p>Couldn’t load the players or court. Check the connection and try again.</p><button>Retry</button>'
    panel.querySelector('button').onclick=()=>{info.close();waitForCourt(start)}
  })
}
function begin(training=false){
  enableAudio()
  if(!courtReady())return waitForCourt(()=>begin(training))
  practice=training
  init()
  if(!practice)toss()
  else announce('PRACTICE  →',colors[0])
  show('play');draw();beep(360,.18,780)
}
function finishMatch(){
  if(cup)storeCupRound()
  show('end')
  if(online)syncPhase()
  if(localWon()&&!$('#ceremony').hidden)victoryChime()
  else if(localWon())beep(530,.3,880,.05)
  else beep(190,.6,80)
}
function mainMenu(){
  if(online)leaveRoom()
  exitChallenge()
  cup=null;practice=false;cupDraft=false;show('home')
}
function chooseTeams(forCup=false){
  savedSetup={lineup:[...lineup],doubles}
  returnMode=mode
  activeSlot=localTeam;focusId=lineup[activeSlot];flipped=false
  cupDraft=forCup
  show('lineup')
}
const stages=['First round','Quarterfinal','Semifinal','Final']
const stageLevels=cupLevels.map(i=>quickLevels[i])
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
  $('#drawLeaderboard').hidden=!cup.rounds.some(r=>r.stats)
  $('#playRound').textContent=cup.index===3?'Play final  ▶':'Play round  ▶'
}

function launch(){
  if(online){readyForMatch();return}
  applyPick(focusId)
  if(cupDraft)buildCup()
  else begin()
}
function resume(){
  if(mode==='pause'){togglePause();return}
  if(challenge){startChallenge(challenge.frame);return}
  if(online){readyForMatch();return}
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
  updateSwitchHint()
  for(const b of document.querySelectorAll('[data-mode]')){
    b.setAttribute('aria-pressed',String(Number(b.dataset.mode)===(doubles?2:1)))
  }
}
function setSize(two){
  if(online)return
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
  ['full','Jump','Height'],
  ['shield','Block','Shot pressure and dunk blocks'],
  ['steal','Steal','Reach and beating a protected dribble']
]
function scout(p){
  $('#profile').style.setProperty('--tint',p.color)
  $('#scout').innerHTML=rating(p).map((v,i)=>{
    const [symbol,label,help]=metrics[i]
    return '<div class="rating">'+icon(symbol)+'<strong>'+label+'</strong><b>'+v+'</b>'+
      '<div class="track"><div style="width:'+v+'%"></div></div><span>'+help+
      (label==='Jump'?' · '+secondJumpDelay(p).toFixed(2)+'s to jump again':'')+'</span></div>'
  }).join('')
  const s=powers[p.power]
  $('#signature').innerHTML=icon(s.icon)+'<div><h3>'+s.name+'<small> '+keyFor('KeyZ')+' &nbsp; / &nbsp; '+s.role+'</small></h3><p>'+s.desc+'</p></div>'
}
function portrait(p,mirror){
  const pic=document.createElement('canvas')
  pic.width=pic.height=300
  const ctx=pic.getContext('2d')
  if(mirror){ctx.translate(300,0);ctx.scale(-1,1)}
  if(hasArt(spriteSheet))head(p,150,150,296,ctx)
  else{
    pic.className='portraitPreview'
    pic.style.backgroundPosition=(p.frame%5*25)+'% '+Math.floor(p.frame/5)*100+'%'
    if(mirror)pic.style.transform='scaleX(-1)'
    spriteSheet.addEventListener('load',()=>{
      head(p,150,150,296,ctx)
      pic.className='';pic.style.removeProperty('transform')
    },{once:true})
  }
  return pic
}

const artPairs=['storm','rush','orbit','ice','crown']
function roleName(slot){
  if(!online)return slot===1&&!doubles?'Opponent':slotNames[slot]
  if(slot%2===localTeam)return slot<2?'You':'Your teammate'
  return slot<2?'Friend':'Friend’s CPU'
}
const wrap=i=>(i+roster.length)%roster.length
const deck=$('#bench')
function loadCard(card,frame,primary){
  const pair=artPairs[Math.floor(frame/2)],front=card.querySelector('.faceArt')
  if(!front.children.length)front.append(portrait(roster[frame],false))
  if(!pair||front.querySelector('img'))return
  const img=new Image()
  img.alt=''
  img.decoding='async'
  img.fetchPriority=primary?'high':'low'
  img.hidden=true
  img.onload=async()=>{
    // Keep the portrait in place until the new card can actually be painted.
    try{await img.decode()}catch{
      if(!hasArt(img)){img.remove();return}
    }
    img.hidden=false
    front.querySelector('canvas')?.remove()
  }
  img.onerror=()=>img.remove()
  img.src='assets/cards-'+pair+'.webp'
  front.append(img)
}
function buildDeck(){
  for(const p of roster){
    const b=document.createElement('button')
    b.className='collectible'
    b.dataset.player=p.frame
    b.style.setProperty('--tint',p.color)
    b.dataset.crop=p.frame%2?'right':'left'
    const s=powers[p.power]
    b.innerHTML='<span class="cardSides"><span class="front"><span class="faceArt"></span><span class="foil"></span><span class="serial">#'+
      p.number+'</span><span class="cardName">'+p.name+'<small>'+p.trait+'</small></span></span>'+
      '<span class="cardBack"><span class="skillHead">'+icon(s.icon)+'<strong>'+p.name+' · '+s.role+'</strong></span>'+
      '<b>'+s.name+'</b><span>'+s.desc+'</span><strong>When to use it</strong><span>'+s.when+'</span>'+
      '<span class="cost"><kbd data-bind="KeyZ">'+keyFor('KeyZ')+'</kbd> 10 charge · 2 per team</span></span></span>'
    b.onclick=()=>p.frame===focusId?flipCard():browse(p.frame)
    deck.append(b)
    const pip=document.createElement('button')
    pip.setAttribute('aria-label','View '+p.name)
    pip.title=p.name+' · '+p.trait
    pip.onclick=()=>browse(p.frame)
    $('#pips').append(pip)
  }
}
function flipCard(){
  flipped=!flipped
  displayFlip()
}
function displayFlip(){
  const card=deck.children[focusId],p=roster[focusId]
  card.classList.toggle('flipped',flipped)
  card.setAttribute('aria-label',flipped?card.querySelector('.cardBack').textContent+' · Show portrait':'Show '+p.name+'’s super')
  $('#flipCard').innerHTML=icon('flip')+(flipped?'Show portrait':'Flip for super')
  $('#flipCard').setAttribute('aria-pressed',flipped)
}
function browse(id){
  if(wrap(id)!==focusId)flipped=false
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
    if(level<2)loadCard(b,n,primary)
    b.tabIndex=level<2?0:-1
    b.setAttribute('aria-hidden',level>1)
    b.classList.remove('flipped')
    b.setAttribute('aria-label','View '+roster[n].name)
    $('#pips').children[n].setAttribute('aria-pressed',primary)
  }
  displayFlip()
  const other=pickIndex(focusId)
  const swap=mySlots().includes(other)&&other!==activeSlot
  $('#assign').textContent=(swap?'Swap in ':'Select ')+p.name
  $('#assign').title=swap?'Swap with '+roleName(other):'Select for '+roleName(activeSlot)
  $('#selectTitle').textContent=roleName(activeSlot)
  $('#rosterReadout').textContent=roleName(activeSlot)+' · '+p.name+' · '+p.trait+
    ' · '+powers[p.power].name+' · '+(focusId+1)+' of '+roster.length
  $('#lineup').style.setProperty('--glow',p.color)
  scout(p)
}
function renderTeams(){
  const slots=$('#slots')
  $('#lineup .modes').hidden=online
  $('#browseHint').hidden=online
  $('#copyInvite').hidden=$('#roomStatus').hidden=!online
  $('#tipOff').disabled=$('#assign').disabled=$('#shuffle').disabled=false
  $('#lineup h2').textContent=online?'Friend match · '+(doubles?'2v2':'1v1'):cupDraft?'Pick your squad':'Choose teams'
  $('#lineupDrill').hidden=cupDraft||online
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
    b.disabled=online&&slot%2!==localTeam
    b.onclick=()=>{activeSlot=slot;focusId=p.frame;flipped=false;renderTeams()}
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
  if(online)roomUI()
}
$('#flipCard').onclick=flipCard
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
function pickIndex(id){
  return lineup.findIndex((selected,i)=>id===selected&&(!online||i%2===localTeam))
}
function applyPick(id){
  const old=pickIndex(id)
  if(old>=0)lineup[old]=lineup[activeSlot]
  lineup[activeSlot]=id
}
function draft(id){
  if(online&&room.ready[localTeam])return
  applyPick(id)
  if(online)sendTeam()
  const order=mySlots()
  flipped=false
  activeSlot=order[(order.indexOf(activeSlot)+1)%order.length]
  focusId=lineup[activeSlot]
  renderTeams()
  beep(410,.08,610)
}
function cancelDraft(){
  if(online){mainMenu();return}
  lineup=savedSetup.lineup
  setSize(savedSetup.doubles)
  show(returnMode)
}
function togglePause(){
  if(mode==='play'&&interval)return
  if(online){requestPause();return}
  if(mode==='play')show('pause')
  else if(mode==='pause'){
    if(!courtReady())return waitForCourt(()=>show('play'))
    show('play')
  }
}
$('#go').onclick=()=>begin()
$('#friend').onclick=()=>openRoom()
$('#copyInvite').onclick=copyInvitation
$('#tipOff').onclick=launch
$('#tournament').onclick=()=>chooseTeams(true)
$('#challenge').onclick=openChallenge
$('#drawLeaderboard').onclick=$('#cupLeaderboard').onclick=showCupLeaderboard
$('#teams').onclick=$('#editTeams').onclick=()=>chooseTeams(false)
$('#drawBack').onclick=leaveDraw
$('#playRound').onclick=()=>begin()
$('#practice').onclick=()=>begin(true)
$('#lineupDrill').onclick=()=>{applyPick(focusId);begin(true)}
$('#pause').onclick=togglePause
$('#resume').onclick=resume
$('#back').onclick=cancelDraft
$('#quit').onclick=mainMenu
$('#shuffle').onclick=()=>{
  const options=roster.map(p=>p.frame)
  for(const slot of online?mySlots():lineup.keys())lineup[slot]=options.splice(Math.floor(Math.random()*options.length),1)[0]
  if(online)sendTeam()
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
  if(mode==='play')togglePause()
  bindingEdit=null
  $('#info h2').textContent=title
  $('#sheet').innerHTML=body
  info.showModal()
}
function closeDialog(){
  if(mode==='halftime'&&online)return
  bindingEdit=null
  info.close()
  if(mode==='halftime'){
    secondHalf()
    show('play')
    draw()
  }
}
$('#closeInfo').onclick=closeDialog
info.addEventListener('close',()=>{bindingEdit=null})
info.addEventListener('cancel',e=>{e.preventDefault();closeDialog()})
info.addEventListener('click',e=>{
  if(e.target!==info)return
  const r=info.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()
})
function table(head,rows,cls=''){
  if(cls==='rules')rows=rows.map(row=>row.map(keyText))
  const th=head.map(v=>'<th>'+v+'</th>').join('')
  const tr=rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')
  return '<table class="'+cls+'"><thead><tr>'+th+'</tr></thead><tbody>'+tr+'</tbody></table>'
}
function courtChoices(){
  return '<div class="courts" role="group" aria-label="Court">'+
    venues.map((v,i)=>'<button data-venue="'+i+'" aria-pressed="'+(venue===i)+'" style="--tint:'+v.accent+'">'+
      '<i class="thumbnail" style="--thumbnail:'+courtPreview(i)+'"></i><span>'+v.name+'</span></button>').join('')+'</div>'
}
function setCourt(index){
  venue=index
  const v=venues[index]
  const picture=requestCourt(index)
  if(!hasArt(picture))picture.addEventListener('load',()=>{
    if(venue===index&&(mode==='pause'||mode==='end'))draw()
  },{once:true})
  $('#venue span').textContent=v.name
  applyScene(index)
  const side=localTeam?'left':'right'
  canvas.setAttribute('aria-label',v.name+' basketball court. Attack '+side+' first, then switch baskets.')
}
function bindCourts(close=false){
  for(const choice of info.querySelectorAll('[data-venue]'))choice.onclick=()=>{
    setCourt(Number(choice.dataset.venue))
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
  ['cut','Cut to rim','Lob with W + K and tap L in flight for an alley-oop.'],
  ['screen','Screen','Pick and roll. Tap E to call one on any play.'],
  ['random','Random','Choose a three, cut or screen each possession.']
]
const guardOptions=[
  ['back','Stay back','Protect the paint and give up more outside shots.'],
  ['half','Half-court press','Pick up the ball handler at midcourt.'],
  ['full','Full-court press','Pressure the ball all the way from the baseline.'],
  ['random','Random','Choose a defensive formation each possession.']
]
function tacticRows(playerOnly=false){
  const teams=playerOnly?[localTeam]:[0,1]
  function page(options,selection,key){
    const phase=key==='play'?'offense':'defense'
    const rows=teams.map(team=>{
      const title=team===localTeam?'Your teammate':'Opponents'
      return '<div class="strategy" role="group" aria-label="'+title+' '+phase+'"><strong>'+title+'</strong>'+
        options.map(([id,label,desc])=>'<button data-team="'+team+'" data-'+key+'="'+id+'" aria-pressed="'+
          (selection[team]===id)+'">'+icon(id)+'<span>'+label+'<small>'+keyText(desc)+'</small></span><i>✓</i></button>').join('')+
        '</div>'
    }).join('')
    return '<div class="tacticGrid" id="'+phase+'Grid"'+(key==='plan'?' hidden':'')+'>'+rows+
      (playerOnly?'<div class="playDiagram"></div>':'')+'</div>'
  }
  return '<div class="choices playTabs" role="group" aria-label="Tactics page">'+
    '<button data-page="offense" aria-pressed="true" aria-controls="offenseGrid">'+icon('three')+'Offense</button>'+
    '<button data-page="defense" aria-pressed="false" aria-controls="defenseGrid">'+icon('shield')+'Defense</button></div>'+
    page(attackOptions,offense,'play')+page(guardOptions,defense,'plan')
}
function drawPlan(grid){
  const diagram=grid.querySelector('.playDiagram')
  if(!diagram)return
  const active=grid.querySelector('[aria-pressed="true"]')
  const key=active.dataset.play||active.dataset.plan
  const paths={
    auto:[50,102,'Q104 94 132 51'],three:[145,102,'L113 140'],cut:[82,132,'Q155 142 188 90'],
    screen:[140,88,'L92 58L178 54'],back:[146,54,'Q99 60 60 79'],
    half:[82,108,'L111 90'],full:[104,53,'L201 53'],random:[88,118,'L128 63L181 78']
  }
  const defending=!!active.dataset.plan
  const [x,y,route]=paths[key]
  const mirrored=(mode==='halftime'||mode==='pause'&&half===2)!==!!localTeam
  diagram.innerHTML='<svg viewBox="0 0 240 170" aria-hidden="true"'+(mirrored?' style="transform:scaleX(-1)"':'')+'><defs><marker id="arrow-'+grid.id+
    '" markerWidth="4" markerHeight="4" refX="3" refY="2" orient="auto"><path d="M0 0L4 2L0 4Z" stroke="none" fill="#59eaff"/></marker></defs>'+
    '<g stroke="#ffffff38"><rect x="9" y="10" rx="6" width="222" height="150"/><circle cx="120" cy="85" r="20"/>'+
    '<path d="M120 10V160M9 59H53V111H9M231 59H187V111H231M9 23Q152 85 9 147M231 23Q88 85 231 147"/>'+
    '<circle cx="25" cy="85" r="5"/><circle cx="215" cy="85" r="5"/></g>'+
    '<g fill="#ff9d51" stroke="#190f2d"><circle cx="'+(defending?211:145)+'" cy="67" r="8"/>'+
    '<circle cx="'+(defending?146:175)+'" cy="111" r="8"/></g>'+
    '<path d="M'+x+' '+y+route+'" stroke="#59eaff" stroke-dasharray="6 4" stroke-width="4" marker-end="url(#arrow-'+grid.id+')"/>'+
    '<circle cx="65" cy="62" r="8" fill="#59eaff" stroke="#0d1531"/>'+
    '<circle cx="'+x+'" cy="'+y+'" r="8" fill="#59eaff" stroke="#0d1531"/>'+
    '</svg><b>'+active.querySelector('span').firstChild.textContent+'</b>'
}
function bindTactics(){
  for(const grid of info.querySelectorAll('.tacticGrid'))drawPlan(grid)
  for(const tab of info.querySelectorAll('[data-page]'))tab.onclick=()=>{
    for(const item of tab.parentElement.children){
      item.setAttribute('aria-pressed',item===tab)
      document.getElementById(item.getAttribute('aria-controls')).hidden=item!==tab
    }
  }
  for(const b of info.querySelectorAll('[data-team]'))b.onclick=()=>{
    const {team,play,plan}=b.dataset
    const selected=play?offense:defense
    selected[team]=play||plan
    pickTactics(+team,play?'attack':'defense')
    for(const other of b.parentElement.querySelectorAll('button'))other.setAttribute('aria-pressed',other===b)
    drawPlan(b.closest('.tacticGrid'))
    if(online)sendTeam()
    for(const p of players){
      p.think=0;p.mark=null
      if(p.team===+team&&play){clearScreen(p);p.route=null;p.routeTime=0}
    }
  }
}
onHalftime=()=>{
  show('halftime')
  const possession=secondBall===localTeam?'Your ball':online?'Friend ball':'CPU ball'
  dialog('Halftime','<div id="durations"><div class="halfScore"><b>'+players[localTeam].score+' – '+players[1-localTeam].score+
    '</b> '+(localTeam?'Attack right →':'← Attack left')+' · '+possession+'</div>'+tacticRows(true)+
    '<button id="done">'+(online?'Ready for second half':'Start second half ▶')+'</button></div>')
  bindTactics()
  $('#done').onclick=online?readyForHalf:closeDialog
  $('#done').focus({preventScroll:true})
  if(online)syncPhase()
}
const lengths=[30,60,90,120,180,300]
$('#settings').onclick=()=>{
  const notice=mode==='draw'&&cup.index===0||(mode==='lineup'&&cupDraft)?'This applies to the upcoming cup.':
    cup?'Changes apply after this cup.':'Changes apply to your next match.'
  dialog('Settings','<div id="durations"><div class="settingsTabs" role="group" aria-label="Settings section">'+
    '<button id="matchTab" aria-pressed="true" aria-controls="matchPanel">'+icon('auto')+'Match</button>'+
    '<button id="tacticTab" aria-pressed="false" aria-controls="tacticPanel">'+icon('screen')+'Tactics</button>'+
    '<button id="controlsTab" aria-pressed="false" aria-controls="controlsPanel">'+icon('controls')+'Controls</button></div>'+
    '<section id="matchPanel"><h3>Game length</h3><div class="choices">'+
    lengths.map(t=>'<button data-time="'+t+'">'+formatClock(t)+'</button>').join('')+
    '</div><p id="lengthDetail" aria-live="polite"></p><p>'+notice+'</p>'+
    '<h3 id="aiTitle">Quick Match difficulty</h3><div class="choices" role="group" aria-labelledby="aiTitle">'+
    quickLevels.map((name,i)=>'<button data-level="'+i+'">'+name+'</button>').join('')+
    '</div><p id="aiDetail" aria-live="polite"></p><h3>Court</h3>'+courtChoices()+'</section>'+
    '<section id="tacticPanel" hidden>'+tacticRows(online)+'</section>'+controlsPanel()+'<button id="done">Done</button></div>')
  bindControls()
  const sections=[$('#matchTab'),$('#tacticTab'),$('#controlsTab')]
  for(const tab of sections)tab.onclick=()=>{
    if(bindingEdit)showBindings()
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
    const round=cupLevels.indexOf(level)
    const stage=round<0?'':'Rooftop Cup '+stages[round].toLowerCase()+' · '
    $('#aiDetail').textContent=stage+[
      'Original Quick Match AI. Changes apply to your next match or rematch.',
      'Gives you room to shoot and sticks to the game plan.',
      'Adjusts to repeat drives and outside shots.',
      'Tighter contests and quicker passes to open players.',
      'Former Legend level. Fast closeouts and well-timed shots.',
      'Very hard. Uses screens, counters pressure and attacks open lanes.',
      'Toughest AI. Switches quickly, cuts off drives and hunts open threes.'
    ][level]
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
  if(online){
    $('#matchPanel').innerHTML='<h3>Friend match · '+(doubles?'2v2':'1v1')+'</h3><p>'+venues[venue].name+
      ' · Two '+formatClock(gameLength/2)+' halves.</p><p>The host picks the court, size and time before opening the room.</p>'
    if(!doubles)$('#tacticTab').hidden=true
  }
  $('#done').onclick=closeDialog
}
$('#stats').onclick=()=>showStats(false)
$('#honors').onclick=()=>showStats(true)
function matchBoxScore(){
  const order=[localTeam,1-localTeam].flatMap(team=>players.filter(p=>p.team===team))
  const rows=order.map(p=>{
    const ally=p.team===localTeam
    const side=ally?'Your team':online?'Friend team':'CPU team'
    const name='<span class="boxPlayer" style="--team:'+colors[p.team]+'" title="'+side+'">'+p.name+'</span>'
    return [name,p.points,p.rebounds,p.assists,p.steals,p.blocks,
      p.threes+'/'+p.threeAttempts,p.fieldGoals+'/'+p.fieldGoalAttempts]
  })
  return table(['Player','<abbr title="Points">PTS</abbr>','<abbr title="Rebounds">REB</abbr>',
    '<abbr title="Assists">AST</abbr>','<abbr title="Steals">STL</abbr>','<abbr title="Blocks">BLK</abbr>',
    '<abbr title="Three-pointers made/attempted">3PT</abbr>','<abbr title="Field goals made/attempted">FG</abbr>'],rows,'boxScore')
}
function showStats(collection){
  const ratings=table(['Player',...metricNames,'Super'],roster.map(p=>[
    '<strong style="color:'+p.color+'">'+p.name+'</strong>',...rating(p),powers[p.power].name
  ]))
  const live=!challenge&&['play','pause','end'].includes(mode)
  const box=live?matchBoxScore()+'<h3>Ratings</h3>':''
  dialog('Player stats','<div id="statsViews" class="settingsTabs" role="group" aria-label="Stats section">'+
    '<button aria-controls="numbers">'+icon('ball')+'Players</button>'+
    '<button aria-controls="medalCase">'+icon('trophy')+'Medal case</button></div>'+
    '<div id="numbers">'+box+ratings+'<p>Ratings out of 100. Earn 10 charge per super. Each team can use two per game.</p></div>'+
    '<div id="medalCase">'+medalCase()+'</div>')
  const tabs=$('#statsViews').children
  function selectTab(selected){
    for(const item of tabs){
      item.setAttribute('aria-pressed',item===selected)
      document.getElementById(item.getAttribute('aria-controls')).hidden=item!==selected
    }
  }
  for(const item of tabs)item.onclick=()=>selectTab(item)
  selectTab(tabs[Number(collection)])
}
$('#guide').onclick=()=>dialog('How to play',table([],[
  ['A / D','Move. Double-tap either direction to sprint through a defender.'],
  ['Space','Jump at tip-off. Land with the ball to shoot. Tap again after landing for a quick second jump, then recover. Higher Jump ratings shorten the first wait.'],
  ['L · Attack','Shoot near the peak. Tap L during or after a pass to tell your teammate to shoot.'],
  ['K · Attack','Pass or call for a return pass in 2v2. Use W + K to lob over traffic. Near the rim, tap L during the lob for an alley-oop.'],
  ['E · Screen','Call your teammate to screen your defender. Drive past the pick or pass to the roller. Hold Shift off the ball to set a screen yourself.'],
  ['K · Defense','Hold for hands up. Space + K contests a shot in the air. Cover a receiver tightly to intercept.'],
  ['L · Defense','Strip a dribbler to stun them for half a second. Swipe near a receiver to intercept. Jump and tap L to block.'],
  ['Shift · Attack','Shield the dribble at half speed. Double-tap a direction to burst out. Strong defenders can still strip you.'],
  ['Shift · Defense','Stop drives. During a rebound, hold Shift and move into a grounded opponent with A or D to push them away.'],
  ['S / Shift + S','Pump fake with S. Sell a hesitation with Shift + S to draw more defenders into the air, then drive.'],
  ['Z','Spend 10 charge for a super. Use the ball handler on offense or an eligible defender. Two per team each game.'],
  ['Tab','Enable Switch teammate in Settings → Controls. In 2v2, switch after the tip. Tap again to switch back.'],
  ['Esc','Pause or resume. In practice, press R to reset the play.']
],'rules')+'<p><strong>Charge</strong> &nbsp; +1 for a two, +2 for a dunk or three, +3 for a three after a move. Add 1 for an assist, steal, steal leading to a basket, block or defensive rebound.</p>')
$('#moves').onclick=()=>dialog('Skill moves',table([],[
  ['D D  or  A A','Sprint. Double-tap to burst past a set defender.'],
  ['D D A','Crossover. Sprint right, then snap back left with a low dribble.'],
  ['D D A S D','Step-through. Cross back, sell the fake with S, then push right through the opening.'],
  ['Shift + S','Hesitation. Rise briefly with the ball, then drive past a defender who jumps. S alone is a pump fake.'],
  ['W + D  or  W + A','Spin. Hold W and tap the direction you want to exit.'],
  ['Space + '+(localTeam?'D':'A')+', then L','Fadeaway. Jump away from the hoop and shoot at the peak. Use '+(localTeam?'A':'D')+' after halftime.'],
  ['Shift + D or A','Protect the ball as you move, then double-tap to sprint. Moves also work without Shift.'],
  ['W + K','Lob or call for a lob. When your teammate is near the rim, press L during the lob to finish an alley-oop.']
],'rules')+keyText('<p>Chain taps less than 0.38 seconds apart while dribbling. Swap A and D to mirror a crossover or step-through. Try them on the practice court.</p>'))

window.addEventListener('keydown',e=>{
  if(info.open&&bindingEdit){captureKey(e);return}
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
    if(e.repeat||mode==='halftime')return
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
  if(code==='Tab'&&switching&&doubles){
    e.preventDefault()
    if(!e.repeat)requestSwitch()
    return
  }
  if(!actionFor(code))return
  e.preventDefault()
  if(e.repeat||interval)return
  const action=pressKey(code)
  if(!action)return
  if(action==='KeyR'){
    if(challenge)startChallenge(challenge.frame)
    else if(practice){init();physicalKeys.clear();announce('READY!',colors[0])}
    return
  }
  if(challenge)challengeControl(action)
  else if(online&&localTeam)sendKey(action,true)
  else control(action)
})
window.addEventListener('keyup',e=>{
  const action=releaseKey(e.code)
  if(!action||mode!=='play')return
  if(online&&localTeam)sendKey(action,false)
  else keys.delete(action)
})
window.addEventListener('blur',()=>{
  if(mode!=='play')return
  if(online)releaseOnlineKeys()
  else if(!interval)show('pause')
})
let last=0,lag=0
function loop(now){
  if(mode==='play'){
    if(online&&localTeam)renderRemote(now)
    else{
      lag+=Math.min(.1,(now-last)/1000)
      while(lag>=step){tick(step);lag-=step}
      if(online&&mode==='play')sendFrame(now)
    }
    draw()
  }else{
    lag=0
    if(mode==='end'&&!$('#ceremony').hidden)animateVictory(now)
  }
  last=now
  requestAnimationFrame(loop)
}
updateModes()
updateLabels()
show('home')
checkInvitation()
requestAnimationFrame(loop)
