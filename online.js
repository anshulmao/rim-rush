'use strict'

// Friend rooms have one captain per browser. Only the host advances the game.
// Preserve local match preferences across visits to another player's court.
let room=null
const onlineHost=()=>online&&localTeam===0
const opponent=()=>1-localTeam
const roomLabel=team=>room.names[team]||(team===localTeam?'You':'Friend')
const seriesGames=()=>room.wins[0]+room.wins[1]+room.draws
const seriesRecord=()=>room.wins[localTeam]+'W · '+room.wins[opponent()]+'L · '+room.draws+'D'
function recordRoomResult(){
  // Both clients use the same final host snapshot. Reopening the results or
  // backing out of the picker must never award a second win for this match.
  if(room.lastResult?.players===players)return
  room.lastResult={players,labels:[roomLabel(0),roomLabel(1)]}
  if(human.score===cpu.score)room.draws++
  else room.wins[Number(cpu.score>human.score)]++
}
function cleanRoomName(value){
  if(typeof value!=='string')return ''
  const name=value.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu,'').replace(/\s+/gu,' ').trim()
  return Array.from(name).slice(0,14).join('').trim()
}
function setRoomName(){
  if(!room||mode!=='lineup'||room.ready[localTeam])return
  const input=$('#roomName')
  input.value=cleanRoomName(input.value)
  if(room.names[localTeam]===input.value)return
  room.names[localTeam]=input.value
  roomUI()
  sendTeam()
}
function changeRoomTeam(){
  if(!room||mode!=='end'||room.ready[localTeam])return
  chooseTeams()
  sendTeam()
}
function backToResult(){
  room.ready[localTeam]=false
  // Their picks may have changed while we were browsing. Only undo ours.
  for(const slot of [localTeam,localTeam+2])lineup[slot]=savedSetup.lineup[slot]
  show('end')
  sendTeam()
}
const canEditRoom=()=>onlineHost()&&mode==='lineup'
const validRoomRules=rules=>typeof rules.doubles==='boolean'&&lengths.includes(rules.gameLength)&&
  Number.isInteger(rules.venue)&&!!venues[rules.venue]
function roomDetails(){
  return (doubles?'2v2':'1v1')+' · '+formatClock(gameLength)+' · '+venues[venue].name
}
function renderRoomSettings(){
  const panel=$('#matchPanel')
  if(!info.open||!panel)return
  $('#matchTab').innerHTML=icon('auto')+'Room'
  const tactics=$('#tacticTab')
  tactics.hidden=!doubles
  if(!doubles&&tactics.getAttribute('aria-pressed')==='true')$('#matchTab').click()
  if(!canEditRoom()){
    const note=localTeam?'The host sets the team size, game length and court.':
      'Open Change teams after the game to edit the next match.'
    panel.innerHTML='<h3>'+roomDetails()+'</h3><p>'+note+' You can change your keys under Controls.</p>'
    return
  }
  const focus=panel.contains(document.activeElement)&&
    ['size','time','venue'].find(key=>document.activeElement.hasAttribute('data-'+key))
  panel.innerHTML='<h3>Teams</h3><div class="choices">'+[1,2].map(n=>
    '<button data-size="'+n+'" aria-pressed="'+(doubles===(n===2))+'">'+n+'v'+n+'</button>').join('')+
    '</div><h3>Game length</h3><div class="choices">'+lengths.map(t=>
    '<button data-time="'+t+'" aria-pressed="'+(gameLength===t)+'">'+formatClock(t)+'</button>').join('')+
    '</div><h3>Court</h3>'+courtChoices()+
    '<p>Changes apply to both teams. Your invite still works. Both players will need to press Ready again.</p>'
  for(const button of panel.querySelectorAll('[data-size]'))button.onclick=()=>changeRoomRules({doubles:button.dataset.size==='2'})
  for(const button of panel.querySelectorAll('[data-time]'))button.onclick=()=>changeRoomRules({gameLength:Number(button.dataset.time)})
  bindCourts()
  if(focus){
    const selected=panel.querySelector('[data-'+focus+'][aria-pressed=true]')
    selected?.focus({preventScroll:true})
  }
}
function applyRoomRules(rules){
  doubles=rules.doubles
  gameLength=rules.gameLength
  room.ready.fill(false)
  if(!doubles&&activeSlot>1){
    activeSlot=localTeam;focusId=lineup[activeSlot];flipped=false
  }
  setCourt(rules.venue)
  updateModes()
  if(mode==='lineup')renderTeams()
  else roomUI()
  renderRoomSettings()
}
function changeRoomRules(change){
  if(!canEditRoom())return
  const rules={doubles,gameLength,venue,...change}
  if(!validRoomRules(rules)||(doubles===rules.doubles&&gameLength===rules.gameLength&&venue===rules.venue))return
  // Retire old Ready messages whenever the host changes shared settings.
  if(room.linked){
    room.epoch++
    room.assets=false
    room.changed=true
  }
  applyRoomRules(rules)
  if(room.linked){
    room.link.send({type:'rules',epoch:room.epoch,...rules})
    loadCourt()
  }
}
const invitePattern=/^#join=([12])\.([a-f0-9]{32})\.([a-f0-9]{32})$/
function checkInvitation(){
  const match=location.hash.match(invitePattern)
  if(online||mode!=='home')return
  if(!match){
    if(location.hash.startsWith('#join='))dialog('Invalid invite','<p>Ask your friend to copy the complete link from Play a friend.</p>')
    return
  }
  const [,size,id,secret]=match
  // An invite's original size is only a hint until the host sends current rules.
  dialog('Friend match','<div class="invite"><h3>Join your friend’s court</h3><p>Pick your captain in the lobby. In 2v2, you’ll also pick an AI teammate. The host can change the team size, court and clock.</p>'+
    '<p>This link connects your browsers directly. Only join someone you trust.</p><button id="join" class="gold">Join friend ▶</button></div>')
  $('#join').onclick=()=>{info.close();openRoom({two:size==='2',id,secret})}
}
window.addEventListener('hashchange',checkInvitation)
function openRoom(invite){
  if(online||mode!=='home')return
  if(!window.RTCPeerConnection||!window.crypto?.subtle){
    dialog('Connection unavailable','<p>Use a recent browser on the HTTPS game site to play a friend.</p>')
    return
  }
  const guest=!!invite
  const id=invite?.id||randomId(),secret=invite?.secret||randomId()
  const original={lineup:[...lineup],doubles,venue,gameLength,offense:[...offense],defense:[...defense]}
  online=true
  localTeam=Number(guest)
  if(guest){
    doubles=invite.two
    offense[1]=offense[0];defense[1]=defense[0]
  }
  const base=location.protocol==='file:'?'https://anshulmao.github.io/rim-rush/':location.origin+location.pathname
  const active=room={
    original,status:'opening',linked:false,ready:[false,false],assets:false,
    names:['',''],wins:[0,0],draws:0,lastResult:null,friendPicking:false,
    url:base+'#join='+(doubles?2:1)+'.'+id+'.'+secret,
    epoch:0,seq:0,lastSent:-100,pausedBy:-1,tones:[],blend:null
  }
  $('#roomName').value=''
  $('#venue').disabled=true
  chooseTeams()
  try{
    room.link=connectCourt({
      id,secret,guest,
      onStatus:status=>{if(room===active){room.status=status;roomUI()}},
      onPeer:()=>{
        if(room!==active)return
        if(guest){
          room.welcomeTimeout=setTimeout(()=>{
            if(room===active&&!room.linked)roomLost('The host did not send a match setup. Try a new invite.')
          },10000)
          return
        }
        room.linked=true
        room.link.send({type:'hello',doubles,gameLength,venue,...teamInfo()})
        loadCourt()
      },
      onMessage:(packet,fast)=>{if(room===active)receivePacket(packet,fast)},
      onClose:message=>{if(room===active)roomLost(message)}
    })
  }catch{roomLost('Cannot open an invite connection in this browser.')}
}
async function loadCourt(){
  const current=room,epoch=current.epoch
  const latest=()=>room===current&&current.epoch===epoch
  room.status='linked'
  roomUI()
  try{
    await prepareArt(venue)
    if(!latest())return
    room.assets=true
    if(mode==='lineup')renderTeams()
    else roomUI()
  }catch{if(latest())roomLost('Court art failed to load. Please reload the page.')}
}
async function copyInvitation(){
  if(!room||room.status!=='waiting'||localTeam)return
  const current=room
  try{
    await navigator.clipboard.writeText(room.url)
    if(room!==current)return
    $('#copyInvite').textContent='Copied ✓'
    setTimeout(()=>{if(room===current)roomUI()},2000)
  }catch{
    if(room!==current)return
    dialog('Invite a friend','<div class="invite"><p>Copy this link and send it privately. Keep this tab open.</p>'+
      '<input id="inviteUrl" aria-label="Invite link" readonly></div>')
    $('#inviteUrl').value=room.url
    $('#inviteUrl').select()
  }
}
function leaveRoom(){
  if(!room)return
  const old=room
  room=null
  clearTimeout(old.welcomeTimeout)
  old.link?.close()
  const backup=old.original
  online=false;localTeam=0
  lineup=backup.lineup;doubles=backup.doubles;gameLength=backup.gameLength
  for(const i of [0,1]){
    offense[i]=backup.offense[i];defense[i]=backup.defense[i]
    pickTactics(i)
  }
  setCourt(backup.venue)
  updateModes()
  $('#venue').disabled=false
  $('#resume').disabled=false
  $('#editTeams').disabled=false
  $('#roomName').value=''
  $('#closeInfo').hidden=false
  if(invitePattern.test(location.hash))history.replaceState(null,'',location.pathname+location.search)
}
function roomLost(reason){
  if(!room)return
  if(info.open)info.close()
  const guest=localTeam===1
  mainMenu()
  dialog('Room closed','<div class="invite"><p id="roomError"></p><button class="gold" id="returnCourt">Main menu</button></div>')
  $('#roomError').textContent=reason+(guest?' Your host can start a new room.':' Start a new room to invite them back.')
  $('#returnCourt').onclick=closeDialog
}
function roomUI(){
  if(!room)return
  const me=room.ready[localTeam],other=room.ready[opponent()]
  const friend=roomLabel(opponent()),games=seriesGames()
  $('#venue').disabled=!canEditRoom()
  $('#where').textContent=games&&mode!=='end'?'Series · '+seriesRecord():'Friend match'
  if(mode==='lineup'){
    const waiting=room.status==='waiting'
    $('#roomName').disabled=me
    if(document.activeElement!==$('#roomName'))$('#roomName').value=room.names[localTeam]
    $('#roomIdentity').style.setProperty('--side',colors[localTeam])
    $('#selectTitle').textContent=roleName(activeSlot)
    $('#back').textContent=games?'‹ Results':'‹ Leave room'
    $('#lineup h2').textContent=games?'Game '+(games+1)+' · '+(doubles?'2v2':'1v1'):'Friend match · '+(doubles?'2v2':'1v1')
    const button=$('#copyInvite')
    button.hidden=room.linked||!!localTeam
    button.disabled=!waiting
    button.textContent=waiting?'Copy invite link':'Connecting…'
    $('#roomActions').style.setProperty('--side',colors[localTeam])
    $('#tipOff').disabled=!room.assets
    $('#tipOff').textContent=me?'Cancel ready':room.linked?'Ready ▶':'Waiting…'
    $('#shuffle').disabled=$('#assign').disabled=me
    $('#roomStatus').textContent=waiting?roomDetails()+' · Share the link':
      !room.linked?'Connecting to the court…':!room.assets?'Loading the court…':
      me?'Ready · Waiting for '+friend:other?friend+' is ready · Lock in your lineup':
      room.changed?roomDetails()+' · Press Ready again':
      room.friendPicking?friend+' is choosing a team':roomDetails()+' · Pick your team'
    for(const b of $('#slots').querySelectorAll('[data-slot]')){
      const slot=Number(b.dataset.slot),team=slot%2
      b.querySelector('small').textContent=roleName(slot)
      b.classList.toggle('ready',room.ready[team])
      b.disabled=team!==localTeam||me
      if(team!==localTeam&&!room.linked){
        b.querySelector('b').textContent='Waiting…'
        b.querySelector('canvas').style.visibility='hidden'
      }
    }
  }
  if(mode==='pause'||mode==='end'){
    const labels=mode==='end'?room.lastResult.labels:[roomLabel(0),roomLabel(1)]
    $('#localLabel').textContent=$('#localLabel').title=labels[localTeam]
    $('#rivalLabel').textContent=$('#rivalLabel').title=labels[opponent()]
    $('#editTeams').disabled=me
    $('#resume').disabled=mode==='pause'?room.pausedBy!==localTeam||!!room.pausePending:!room.assets
    $('#resume').textContent=mode==='pause'?(room.pausedBy===localTeam?'Resume':'Friend paused'):
      me?'Cancel rematch':room.friendPicking?'Keep my team':other?'Accept rematch':'Rematch'
    $('#outcome').hidden=mode==='pause'||!me&&!other&&!room.friendPicking&&!room.changed
    $('#outcome').textContent=me?'Waiting for '+friend:room.changed?'Next game · '+roomDetails():
      other?friend+' is ready for a rematch':friend+' is choosing a new team'
    if(mode==='end'){
      $('#matchType').textContent=(players.length===4?'2v2':'1v1')+' · Game '+games+' · Series '+seriesRecord()
      if(!localWon()&&human.score!==cpu.score)$('#break h2').textContent=labels[opponent()]+' wins'
    }
  }
  if(mode==='halftime'&&info.open&&$('#done')){
    $('#done').textContent=me?'Ready ✓ · Undo':other?'Friend ready · Start ▶':'Ready for second half'
    for(const b of info.querySelectorAll('[data-team]'))b.disabled=me
  }
}
function teamInfo(){
  return {ids:[lineup[localTeam],lineup[localTeam+2]],attack:offense[localTeam],
    username:room.names[localTeam],picking:mode==='lineup'&&!!room.lastResult,
    guard:defense[localTeam],ready:room.ready[localTeam],epoch:room.epoch}
}
const validPicks=(ids,n)=>Array.isArray(ids)&&ids.length===n&&ids.every(id=>Number.isInteger(id)&&!!roster[id])
function acceptTeam(msg){
  const team=opponent()
  if(!validPicks(msg.ids,2)||
     msg.ids[0]===msg.ids[1]||!attackOptions.some(([key])=>key===msg.attack)||
     !guardOptions.some(([key])=>key===msg.guard)||typeof msg.ready!=='boolean')return false
  // The other captain can pick a new lineup while we stay on the results.
  if(mode==='lineup'||mode==='end'){
    lineup[team]=msg.ids[0];lineup[team+2]=msg.ids[1]
    room.names[team]=cleanRoomName(msg.username)
    room.friendPicking=msg.picking===true
  }
  if(offense[team]!==msg.attack||defense[team]!==msg.guard){
    offense[team]=msg.attack;defense[team]=msg.guard
    pickTactics(team)
    for(const p of players)if(p.team===team){
      p.think=0;p.mark=null;p.route=null;p.routeTime=0
      clearScreen(p)
    }
  }
  if(['lineup','halftime','end'].includes(mode))room.ready[team]=msg.ready
  if(mode==='lineup')renderTeams()
  else roomUI()
  return true
}
function sendTeam(){
  if(room?.linked)room.link.send({type:'team',...teamInfo()})
}
function readyForMatch(){
  if(!room?.assets||!['lineup','end'].includes(mode))return
  enableAudio()
  if(mode==='lineup'&&!room.ready[localTeam]){
    setRoomName()
    applyPick(focusId)
  }
  room.ready[localTeam]=!room.ready[localTeam]
  if(mode==='lineup')renderTeams()
  else roomUI()
  sendTeam()
  startIfReady()
}
function readyForHalf(){
  if(!room||mode!=='halftime')return
  room.ready[localTeam]=!room.ready[localTeam]
  roomUI()
  sendTeam()
  startIfReady()
}
function startIfReady(){
  if(!onlineHost()||!room.ready.every(Boolean))return
  if(mode==='halftime'){
    info.close()
    secondHalf()
    show('play')
    syncPhase()
  }else if(mode==='lineup'||mode==='end'){
    if(info.open)info.close()
    begin()
    syncPhase(true)
  }
}
function requestPause(){
  if(!room||!['pause','play'].includes(mode)||interval)return
  const pause=mode==='play'
  if(!pause&&room.pausedBy!==localTeam)return
  if(localTeam){
    room.link.send({type:'pause',pause,epoch:room.epoch})
    if(pause){room.pausePending=true;room.pausedBy=1;show('pause')}
  }else changePause(pause,localTeam)
}
function changePause(pause,by){
  if(!pause&&room.pausedBy!==by||interval||mode!==(pause?'play':'pause'))return
  room.pausedBy=pause?by:-1
  if(!pause&&info.open)info.close()
  show(pause?'pause':'play')
  syncPhase()
}
function syncPhase(start=false){
  if(!room)return
  room.ready.fill(false)
  room.friendPicking=false
  room.changed=false
  if(mode!=='pause')room.pausedBy=-1
  $('#closeInfo').hidden=mode==='halftime'
  roomUI()
  if(localTeam)return
  room.epoch++
  // Send the host's locked picks with the opening state, even if a guest
  // backed out just as the two Ready messages crossed in transit.
  room.link.send({type:'phase',mode,start,pausedBy:room.pausedBy,
    ...(start?{lineup:[...lineup],names:[...room.names]}:{}),...snapshot()})
}
function requestSwitch(reset=false){
  if(!doubles||!['play','pause'].includes(mode))return
  if(online&&localTeam)room.link.send({type:'switch',reset,epoch:room.epoch})
  else if(switchPlayer(0,reset)&&online)room.lastSent=-100
}
function sendKey(code,down){
  room.link.send({type:'key',code,down,epoch:room.epoch})
}
function releaseOnlineKeys(){
  physicalKeys.clear()
  controllers[localTeam].held.clear()
  controllers[localTeam].combo=''
  if(localTeam)room.link.send({type:'release',epoch:room.epoch})
}
function receivePacket(msg,fast){
  if(fast){
    if(localTeam&&mode==='play'&&room.epoch===msg.epoch)readSnapshot(msg,false)
    return
  }
  if(msg.type==='hello'&&localTeam&&!room.linked&&validRoomRules(msg)){
    if(!acceptTeam(msg))return
    clearTimeout(room.welcomeTimeout)
    room.linked=true
    applyRoomRules(msg)
    sendTeam()
    loadCourt()
    return
  }
  if(!room.linked)return
  if(msg.type==='rules'&&localTeam&&['lineup','end'].includes(mode)&&validRoomRules(msg)&&
     Number.isSafeInteger(msg.epoch)&&msg.epoch>room.epoch){
    room.epoch=msg.epoch
    room.assets=false
    room.changed=true
    applyRoomRules(msg)
    sendTeam()
    loadCourt()
    return
  }
  if(msg.type==='phase'&&localTeam&&Number.isSafeInteger(msg.epoch)&&msg.epoch>room.epoch){
    acceptPhase(msg)
    return
  }
  if(msg.epoch!==room.epoch)return
  if(msg.type==='team'&&acceptTeam(msg)){startIfReady();return}
  if(localTeam)return
  if(msg.type==='pause'&&typeof msg.pause==='boolean')changePause(msg.pause,1)
  if(msg.type==='switch'&&typeof msg.reset==='boolean'&&['play','pause'].includes(mode)){
    if(switchPlayer(1,msg.reset))room.lastSent=-100
    return
  }
  if(mode!=='play'||interval)return
  const held=controllers[1].held
  if(msg.type==='release'){held.clear();controllers[1].combo='';return}
  if(msg.type==='key'&&allowedActions.has(msg.code)){
    if(msg.down===false)held.delete(msg.code)
    else if(msg.down===true&&!held.has(msg.code)){
      control(msg.code,activePlayer(1))
      room.lastSent=-100
    }
  }
}
function acceptPhase(msg){
  if(!['play','pause','halftime','end'].includes(msg.mode))return
  if(msg.start){
    if(msg.mode!=='play'||!['lineup','end'].includes(mode))return
    if(msg.lineup!==undefined){
      if(!validPicks(msg.lineup,4)||msg.lineup[0]===msg.lineup[2]||msg.lineup[1]===msg.lineup[3]||
        !Array.isArray(msg.names)||msg.names.length!==2)return roomLost('The lineup could not be loaded.')
      lineup=[...msg.lineup]
      room.names=msg.names.map(cleanRoomName)
    }
    practice=false
    init()
  }else if(mode==='lineup')return
  room.epoch=msg.epoch
  room.ready.fill(false)
  room.friendPicking=false
  room.changed=false
  room.pausePending=false
  room.pausedBy=msg.pausedBy
  if(info.open&&msg.mode!=='pause')info.close()
  $('#closeInfo').hidden=msg.mode==='halftime'
  if(!readSnapshot(msg,true))return roomLost('The two game versions do not match. Reload and retry.')
  if(msg.mode==='halftime')onHalftime()
  else if(msg.mode==='end')finishMatch()
  else show(msg.mode)
  draw()
}
window.addEventListener('pagehide',()=>{
  if(online){
    info.close()
    mainMenu()
  }
})
document.addEventListener('visibilitychange',()=>{
  if(online&&document.hidden&&mode==='play'&&!interval)requestPause()
})
