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
  $('main').classList.toggle('drillMode',!!drill)
  $('#rushHelp').hidden=!challenge
  updateSwitchHint()
  physicalKeys.clear()
  resetKeys()
  for(const screen of ['home','lineup','draw','break']){
    $('#'+screen).hidden=screen==='break'?!['pause','end'].includes(mode):screen!==state
  }
  $('#where').textContent=challenge?'Dribble Rush':drill?drill.spec.name:online?'Friend match':mode==='home'?'Rim Rush':cup&&mode!=='draw'?'Cup  ·  '+cup.rounds[cup.index].name:
    practice&&mode!=='lineup'?'Practice court':'Rim Rush'
  $('#pause').hidden=mode!=='play'
  if(mode==='lineup')renderTeams()
  if(mode==='draw')renderCup()
  if(mode==='pause'||mode==='end'){
    const end=mode==='end'
    $('#editTactics').hidden=end||!!challenge||!!drill||!doubles&&(online||practice)
    if(challenge){renderChallengeBreak(end);return}
    if(drill){renderDrillBreak(end);return}
    $('#break').classList.remove('rushResult')
    $('#challengeSummary').hidden=true
    const won=localWon(),final=!!cup&&cup.index===cup.rounds.length-1,champion=end&&cup&&won&&final
    const terminalCup=end&&!!cup&&(!won||final)
    const title=champion?'Champions!':cup&&!won?(final?'Runner-up':'Eliminated'):human.score===cpu.score?'Draw':won?'You win!':online?'Friend wins':'CPU wins'
    $('#break h2').textContent=end?title:'Paused'
    $('#matchType').textContent=(doubles?'2v2':'1v1')+' · '+(online?'Friend match':practice?'Practice':cup?'Cup · '+cup.rounds[cup.index].name:'Quick Match · '+quickLevels[roundLevel])
    $('#result').textContent=players[localTeam].score+'  –  '+players[1-localTeam].score
    $('#localLabel').textContent=$('#localLabel').title='You'
    $('#rivalLabel').textContent=$('#rivalLabel').title=online?'Friend':'CPU'
    $('#break').style.setProperty('--local-team',colors[localTeam])
    $('#break').style.setProperty('--rival-team',colors[1-localTeam])
    const ceremony=end&&(terminalCup||won&&!cup)
    const trophy=ceremony&&(!cup||final)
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
    $('#editTeams').hidden=!!cup||online&&!end
    $('#editTeams').textContent=online?'Change teams':'Choose teams'
    $('#outcome').hidden=!cup||!end
    const rivalNames=players.filter(p=>p.team===1).map(p=>p.name).join(' + ')
    if(cup&&end)$('#outcome').textContent=champion?'Three straight wins · Rooftop Cup winners':
      won?'Up next · '+stages[cup.index+1]+' vs '+sideNames(cup.rounds[cup.index+1].ids):
      final?rivalNames+(doubles?' win':' wins')+' the Rooftop Cup':'Round winners · '+rivalNames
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
  if(online)recordRoomResult()
  show('end')
  if(online)syncPhase()
  if(localWon()&&!$('#ceremony').hidden)victoryChime()
  else if(localWon())beep(530,.3,880,.05)
  else beep(190,.6,80)
}
function mainMenu(){
  if(online)leaveRoom()
  exitChallenge()
  exitDrill()
  selectMenuTab($('#homeTab'))
  cup=null;practice=false;cupDraft=false;show('home')
}
function chooseTeams(forCup=false){
  savedSetup={lineup:[...lineup],doubles}
  returnMode=mode
  activeSlot=localTeam;focusId=lineup[activeSlot];flipped=false
  cupDraft=forCup
  show('lineup')
}
const stages=['Quarterfinal','Semifinal','Final']
const stageLevels=cupLevels.map(i=>quickLevels[i])
const sideNames=ids=>ids.map(id=>roster[id].name).join(' + ')
const sideStrength=ids=>ids.reduce((sum,id)=>sum+rating(roster[id]).reduce((a,v)=>a+v,0),0)/ids.length
// Single elimination over eight seeded slots. Entry 0 is your side and the CPU
// sides follow from strongest to weakest. With six sides the two best CPU seeds
// start in the semifinal. Eight sides fill every slot, so a 16-player roster needs no changes.
const cupSeeds={5:[0,4,2,-1,1,-1,3,5],7:[0,7,4,5,1,6,2,3]}
function buildCup(){
  const team=doubles?[lineup[0],lineup[2]]:[lineup[0]]
  // Rank the field with a little luck in close seeds. Nobody appears twice.
  const pool=roster.filter(p=>!team.includes(p.frame)).map(p=>({
    id:p.frame,seed:rating(p).reduce((a,v)=>a+v,0)+Math.random()*24
  }))
  // 1v1 has more players than places. The field is drawn first, then seeded.
  while(!doubles&&pool.length>7)pool.splice(Math.floor(Math.random()*pool.length),1)
  pool.sort((a,b)=>b.seed-a.seed)
  const sides=[]
  for(let i=0;i+team.length<=pool.length;i+=team.length)sides.push(pool.slice(i,i+team.length).map(p=>p.id))
  sides.length=sides.length>=7?7:5
  const entries=[team,...sides]
  // CPU games are decided up front and revealed as each round finishes.
  const games=[]
  let alive=cupSeeds[sides.length].map(i=>i<0?null:i)
  for(let r=0;r<stages.length;r++){
    games.push([])
    const next=[]
    for(let g=0;g<alive.length;g+=2){
      const game={a:alive[g],b:alive[g+1]}
      if(game.a===null||game.b===null)game.winner=game.a??game.b
      else if(game.a===0)game.winner=0
      else{
        const lead=(sideStrength(entries[game.a])-sideStrength(entries[game.b]))/40
        const first=Math.random()<1/(1+Math.exp(-lead))
        const high=Math.round(gameLength/5)+Math.floor(Math.random()*6),low=Math.max(0,high-1-Math.floor(Math.random()*6))
        game.winner=first?game.a:game.b
        game.score=first?[high,low]:[low,high]
      }
      games[r].push(game);next.push(game.winner)
    }
    alive=next
  }
  const rounds=stages.map((name,i)=>({name,level:stageLevels[i],ids:entries[games[i][0].b],
    seconds:gameLength+(i===stages.length-1?30:0)}))
  cup={team,rounds,index:0,entries,games}
  show('draw')
}
function cupSide(entry,score,state,label){
  const row=document.createElement('div')
  row.className='side'+(entry===0?' you':'')+(state?' '+state:'')
  const faces=document.createElement('i')
  if(entry!=null)faces.append(...cup.entries[entry].map(id=>portrait(roster[id],entry!==0)))
  const names=document.createElement('span')
  names.textContent=entry!=null?sideNames(cup.entries[entry]):label
  const points=document.createElement('b')
  points.textContent=score??''
  row.append(faces,names,points)
  return row
}
function renderCup(){
  const last=cup.rounds.length-1,short=['QF','SF']
  $('#drawBack').textContent=cup.index===0?'‹  Back':'Main menu'
  $('#drawSize').textContent=doubles?'2v2':'1v1'
  $('#cupPlayers').textContent=sideNames(cup.team)
  $('#cupTeam').replaceChildren(...cup.team.map(id=>portrait(roster[id],false)))
  $('#rounds').replaceChildren()
  // A slot is known once the game feeding it was a bye or its round is over.
  const known=(r,g)=>{
    const game=cup.games[r][g]
    return game.a===null||game.b===null||r<cup.index
  }
  cup.rounds.forEach((round,r)=>{
    const column=document.createElement('div')
    column.className='stage'+(r===cup.index?' current':'')
    column.innerHTML='<h4>'+round.name+'<small>'+round.level+' · '+formatClock(round.seconds)+'</small></h4><div class="ties"></div>'
    cup.games[r].forEach((game,g)=>{
      const tie=document.createElement('div')
      const bye=game.a===null||game.b===null,mine=game.a===0,done=r<cup.index&&!bye
      tie.className='tie'+(mine&&r===cup.index?' current':'')+(bye?' bye':'')
      const score=mine?round.result?.split('–'):game.score
      ;['a','b'].forEach((key,i)=>{
        const ready=!r||known(r-1,g*2+i)
        const entry=ready?game[key]:null
        if(bye&&entry===null)tie.append(cupSide(null,'','pending','Bye · straight to the semifinal'))
        else if(entry===null)tie.append(cupSide(null,'','pending','Winner · '+short[r-1]+' '+(g*2+i+1)))
        else tie.append(cupSide(entry,done?score[i]:'',done?(game.winner===entry?'won':'out'):''))
      })
      column.querySelector('.ties').append(tie)
    })
    $('#rounds').append(column)
  })
  const rival=sideNames(cup.rounds[cup.index].ids)
  $('#upNext').textContent=cup.index===last?'Legend final vs '+rival+'  ·  30 extra seconds':
    cup.rounds[cup.index].name+' vs '+rival+'  ·  Round '+(cup.index+1)+' of '+cup.rounds.length
  $('#drawLeaderboard').hidden=!cup.rounds.some(r=>r.stats)
  $('#playRound').textContent=cup.index===last?'Play final  ▶':'Play round  ▶'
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
  if(drill){startDrill(drill.kind,drill.frame);return}
  if(online){readyForMatch();return}
  if(!cup){begin();return}
  if(human.score>cpu.score&&cup.index<cup.rounds.length-1){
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
  return [p.three,Math.round(p.dunk/1.9),Math.round(p.speed/4.5),Math.round(p.jump/9.4),p.block,p.steal,p.dribble]
}
const overall=p=>Math.round(rating(p).reduce((sum,n)=>sum+n,0)/metrics.length)
const metrics=[
  ['three','3PT','Accuracy beyond the arc'],
  ['dunk','Dunk','Takeoff range and finishing'],
  ['dash','Speed','Movement across the court'],
  ['full','Jump','Height'],
  ['shield','Block','Shot pressure and dunk blocks'],
  ['steal','Steal','Swipe reach and chance to strip a dribbler'],
  ['handles','Dribble','Combo timing, recovery and protection']
]
const metricNames=metrics.map(([,label])=>label)
function scout(p){
  $('#profile').style.setProperty('--tint',p.color)
  $('#overall').innerHTML='<b>'+overall(p)+'</b> OVR'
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
    pic.style.backgroundPosition=(p.frame%headColumns*100/(headColumns-1))+'% '+Math.floor(p.frame/headColumns)*100+'%'
    if(mirror)pic.style.transform='scaleX(-1)'
    spriteSheet.addEventListener('load',()=>{
      head(p,150,150,296,ctx)
      pic.className='';pic.style.removeProperty('transform')
    },{once:true})
  }
  return pic
}

const artPairs=['storm','rush','orbit','ice','crown']
const cardSheet=p=>p.card??artPairs[Math.floor(p.frame/2)]
const cardCrop=p=>p.card?'single':p.frame%2?'right':'left'
function roleName(slot){
  if(!online)return slot===1&&!doubles?'Opponent':slotNames[slot]
  if(slot<2)return roomLabel(slot)
  return slot%2===localTeam?'Your teammate':'Friend’s CPU'
}
const wrap=i=>(i+roster.length)%roster.length
const deck=$('#bench')
function loadCard(card,frame,primary){
  const pair=cardSheet(roster[frame]),front=card.querySelector('.faceArt')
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
  img.src='assets/cards-'+pair+'.webp'+(pair==='nova'?'?v=2':'')
  front.append(img)
}
function buildDeck(){
  for(const p of roster){
    const b=document.createElement('button')
    b.className='collectible'
    b.dataset.player=p.frame
    b.style.setProperty('--tint',p.color)
    b.dataset.crop=cardCrop(p)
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
  $('#back').textContent='‹ Back'
  $('#lineup .modes').hidden=online
  $('#lineupTactics').hidden=!doubles
  $('#browseHint').hidden=online
  $('#roomActions').hidden=$('#roomStatus').hidden=$('#roomIdentity').hidden=!online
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
    labels.innerHTML='<small></small><b>'+p.name+'</b>'
    labels.querySelector('small').textContent=roleName(slot)
    b.append(labels)
    if(room?.linked&&needsBlackKit(slot,lineup)){
      const kit=document.createElement('span')
      kit.className='blackKit'
      if(p.altKit)kit.style.setProperty('--jersey',p.altKit)
      kit.title=(p.altKit?'Orange':'Black')+' jersey · Both teams picked '+p.name
      kit.innerHTML='<svg viewBox="0 0 30 30" aria-label="Black jersey"><path d="M9 3 4 6 2 13 7 15 7 26H23V15L28 13 26 6 21 3Q15 10 9 3Z"/><path d="M8 21H22"/></svg>'
      kit.querySelector('svg').setAttribute('aria-label',kit.title)
      b.append(kit)
    }
    b.disabled=online&&slot%2!==localTeam
    b.onclick=()=>{activeSlot=slot;focusId=p.frame;flipped=false;renderTeams()}
    slots.append(b)
  }
  if(cupDraft){
    const details=document.createElement('div')
    details.className='cupDetails'
    details.innerHTML='<svg viewBox="0 0 24 24"><use href="#goblet"/></svg><div>Rooftop Cup<small>'+(doubles?'6 teams':'8 players')+' · 3 rounds · '+formatClock(gameLength)+' games · '+formatClock(gameLength+30)+' final</small></div>'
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
  if(online)return returnMode==='end'?backToResult():mainMenu()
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
$('#roomSettings').onclick=()=>$('#settings').click()
$('#lineupTactics').insertAdjacentHTML('afterbegin',icon('screen'))
$('#editTactics').insertAdjacentHTML('afterbegin',icon('screen'))
$('#editTactics').onclick=$('#lineupTactics').onclick=()=>{
  $('#settings').click()
  $('#tacticTab').click()
  $('#tacticTab').focus({preventScroll:true})
}
$('#tipOff').onclick=launch
$('#tournament').onclick=()=>chooseTeams(true)
const menuTabs=[...document.querySelectorAll('#gameTabs button')]
function selectMenuTab(tab){
  for(const button of menuTabs){
    const selected=button===tab
    button.setAttribute('aria-selected',String(selected))
    button.tabIndex=selected?0:-1
    document.getElementById(button.getAttribute('aria-controls')).hidden=!selected
  }
}
for(const tab of menuTabs){
  tab.onclick=()=>selectMenuTab(tab)
  tab.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
    e.preventDefault()
    const target=e.key==='Home'?menuTabs[0]:e.key==='End'?menuTabs[1]:menuTabs.find(button=>button!==tab)
    selectMenuTab(target)
    target.focus()
  }
}
$('#challenge').onclick=()=>openChallenge()
for(const b of document.querySelectorAll('[data-drill]'))b.onclick=()=>openDrill(b.dataset.drill)
$('#rushHelp').onclick=()=>rushTutorial(challenge.frame)
$('#drawLeaderboard').onclick=$('#cupLeaderboard').onclick=showCupLeaderboard
$('#teams').onclick=()=>chooseTeams(false)
$('#editTeams').onclick=()=>online?changeRoomTeam():chooseTeams(false)
$('#roomName').onchange=setRoomName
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
  // In singles, picking the reserve swaps slots so a later 2v2 team stays valid.
  if(online&&!doubles)applyPick(options[Math.floor(Math.random()*options.length)])
  else for(const slot of online?mySlots():lineup.keys())lineup[slot]=options.splice(Math.floor(Math.random()*options.length),1)[0]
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
  const th=head.map(v=>'<th>'+v+'</th>').join('')
  const tr=rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')
  return '<table class="'+cls+'"><thead><tr>'+th+'</tr></thead><tbody>'+tr+'</tbody></table>'
}
const activeCourt=()=>challenge?.court??venue
function courtChoices(){
  return '<div class="courts" role="group" aria-label="Court">'+
    venues.map((v,i)=>'<button data-venue="'+i+'" aria-pressed="'+(activeCourt()===i)+'" style="--tint:'+v.accent+'">'+
      '<i class="thumbnail" style="--thumbnail:'+courtPreview(i)+'"></i><span>'+v.name+'</span></button>').join('')+'</div>'
}
function setCourt(index){
  if(challenge)challenge.court=index
  else venue=index
  const v=venues[index]
  const picture=requestCourt(index)
  if(!hasArt(picture))picture.addEventListener('load',()=>{
    if(activeCourt()===index&&(mode==='pause'||mode==='end'&&!online))draw()
  },{once:true})
  applyScene(index)
  const side=localTeam?'left':'right'
  canvas.setAttribute('aria-label',v.name+(challenge?' · Dribble Rush. Attack right.':' basketball court. Attack '+side+' first, then switch baskets.'))
}
function bindCourts(){
  for(const choice of info.querySelectorAll('[data-venue]'))choice.onclick=()=>{
    if(online)changeRoomRules({venue:Number(choice.dataset.venue)})
    else setCourt(Number(choice.dataset.venue))
    for(const b of choice.parentElement.children)b.setAttribute('aria-pressed',b===choice)
    if(mode==='pause'||mode==='end')draw()
    beep(270,.12,530)
  }
}
const attackOptions=[
  ['auto','Auto','Find space and react to your drive.'],
  ['three','3PT line','Stay outside the arc for a catch-and-shoot three.'],
  ['cut','Cut to rim','Lob with W + K and tap L in flight for an alley-oop.'],
  ['roll','Pick and roll','Press E. The screener cuts to the rim.'],
  ['pop','Pick and pop','Press E. The screener steps out for three.'],
  ['random','Random','Mix cuts, threes, rolls and pops each possession.']
]
function playDescription(team,id,description){
  if(team===localTeam)return keyText(description)
  return {
    auto:'Read your defense and vary the attack.',
    cut:'Cut inside for a finish or alley-oop.',
    roll:'Set a screen, then roll to the rim.',
    pop:'Set a screen, then step out for a three.'
  }[id]||description
}
const guardOptions=[
  ['back','Stay back','Protect the paint and give up more outside shots.'],
  ['half','Half-court press','Pick up the ball handler at midcourt.'],
  ['full','Full-court press','Pressure the ball all the way from the baseline.'],
  ['random','Random','Choose a defensive formation each possession.']
]
function tacticRows(playerOnly=false){
  const solo=mode==='pause'&&!doubles&&!online&&!practice&&!challenge
  const teams=solo?[1]:playerOnly?[localTeam]:[0,1]
  function page(options,selection,key){
    const phase=key==='play'?'offense':'defense'
    const rows=teams.map(team=>{
      const title=team===localTeam?'Your teammate':'Opponents'
      return '<div class="strategy" role="group" aria-label="'+title+' '+phase+'"><strong>'+title+'</strong>'+
        options.map(([id,label,desc])=>'<button data-team="'+team+'" data-'+key+'="'+id+'" aria-pressed="'+
          (selection[team]===id)+'">'+icon(id)+'<span>'+label+'<small>'+playDescription(team,id,desc)+'</small></span><i>✓</i></button>').join('')+
        '</div>'
    }).join('')
    return '<div class="tacticGrid" id="'+phase+'Grid"'+(key==='plan'&&!solo?' hidden':'')+'>'+rows+
      (teams.length===1?'<div class="playDiagram"></div>':'')+'</div>'
  }
  if(solo)return page(guardOptions,defense,'plan')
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
    roll:[115,126,'L135 75Q166 43 203 81'],pop:[115,126,'L135 75Q128 43 90 38'],
    back:[146,54,'Q99 60 60 79'],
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
    '<button id="matchTab" aria-pressed="true" aria-controls="matchPanel">'+icon('auto')+'Game</button>'+
    '<button id="tacticTab" aria-pressed="false" aria-controls="tacticPanel">'+icon('screen')+'Tactics</button>'+
    '<button id="controlsTab" aria-pressed="false" aria-controls="controlsPanel">'+icon('controls')+'Controls</button></div>'+
    '<section id="matchPanel">'+(online?'':'<h3>Court</h3>'+courtChoices()+'<h3>Game length</h3><div class="choices">'+
    lengths.map(t=>'<button data-time="'+t+'">'+formatClock(t)+'</button>').join('')+
    '</div><p id="lengthDetail" aria-live="polite"></p><p>'+notice+'</p>'+
    '<h3 id="aiTitle">Quick Match difficulty</h3><div class="choices" role="group" aria-labelledby="aiTitle">'+
    quickLevels.map((name,i)=>'<button data-level="'+i+'">'+name+'</button>').join('')+
    '</div><p id="aiDetail" aria-live="polite"></p>')+'</section>'+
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
  $('#done').onclick=closeDialog
  if(online)return renderRoomSettings()
  bindCourts()
  function selectLevel(level){
    quickLevel=level
    for(const b of info.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',Number(b.dataset.level)===level)
    const round=cupLevels.indexOf(level)
    const stage=round<0?'':'Rooftop Cup '+stages[round].toLowerCase()+' · '
    $('#aiDetail').textContent=stage+[
      'Standard Quick Match pace. Changes apply to your next match or rematch.',
      'Gives you room to shoot and sticks to the game plan.',
      'Reads your defense and adjusts to repeated drives and threes.',
      'Picks you up earlier and can double-team a stalled drive.',
      'Fast closeouts, active hands and well-timed shots.',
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
      cup.rounds.forEach((r,i)=>r.seconds=seconds+(i===cup.rounds.length-1?30:0))
      renderCup()
    }
  }
  for(const b of info.querySelectorAll('[data-time]'))b.onclick=()=>selectLength(Number(b.dataset.time))
  selectLength(gameLength)
}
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
  const ratings=table(['Player','OVR',...metricNames,'Super'],roster.map(p=>[
    '<strong style="color:'+p.color+'">'+p.name+'</strong>','<b>'+overall(p)+'</b>',...rating(p),powers[p.power].name
  ]))
  const live=!challenge&&!drill&&['play','pause','end'].includes(mode)
  const box=live?matchBoxScore()+'<h3>Ratings</h3>':''
  dialog('Playbook',playbookTabs()+(collection?'<div id="medalCase">'+medalCase()+'</div>':
    '<div id="numbers">'+box+ratings+'<p>OVR averages all seven ratings. Dribble increases combo timing, speeds up recovery and protects the ball on a drive.</p></div>'))
  bindPlaybook(collection?'medals':'stats')
}
$('#guide').onclick=()=>openShowcase('controls')
$('#moves').onclick=()=>openShowcase('skills')
window.addEventListener('keydown',e=>{
  if(info.open&&bindingEdit){captureKey(e);return}
  if(info.open||e.metaKey)return
  const code=e.code
  if(e.target===$('#roomName')){
    if(e.isComposing)return
    if(code==='Escape'||code==='Enter'){
      e.preventDefault()
      if(code==='Escape')e.target.value=room.names[localTeam]
      e.target.blur()
    }
    return
  }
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
      else if(mode==='home'&&!$('#drills').hidden)$('#drills button').focus()
      else if(mode==='home'||mode==='draw')begin()
      else $('#resume').click()
    }
    if(mode==='lineup'&&/^Digit[0-9]$/.test(code))draft((Number(code.at(-1))||10)-1)
    return
  }
  const bound=actionFor(code)
  if(!bound||bound==='Tab'&&(!switching||!doubles))return
  e.preventDefault()
  if(e.repeat||interval)return
  const action=pressKey(code)
  if(!action)return
  if(action==='Tab'){requestSwitch();return}
  if(action==='KeyR'){
    if(challenge)startChallenge(challenge.frame)
    else if(drill)startDrill(drill.kind,drill.frame)
    else if(practice){init();physicalKeys.clear();announce('READY!',colors[0])}
    return
  }
  if(challenge)challengeControl(action)
  else if(drill)drillControl(action)
  else if(online&&localTeam)sendKey(action,true)
  else control(action)
})
window.addEventListener('keyup',e=>{
  const action=releaseKey(e.code)
  if(!action||mode!=='play'||action==='Tab'||action==='KeyR')return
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
    if(online&&room)recordCourtFrame(now)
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
