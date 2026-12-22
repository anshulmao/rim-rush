'use strict'

// Friend rooms have one captain per browser. Only the host advances the game.
// Preserve local match preferences across visits to another player's court.
let room=null
const onlineHost=()=>online&&localTeam===0
const opponent=()=>1-localTeam
const invitePattern=/^#join=([12])\.([a-f0-9]{32})\.([a-f0-9]{32})$/
function checkInvitation(){
  const match=location.hash.match(invitePattern)
  if(online||mode!=='home')return
  if(!match){
    if(location.hash.startsWith('#join='))dialog('Invalid invite','<p>Ask your friend to copy the complete link from Play a friend.</p>')
    return
  }
  const [,size,id,secret]=match
  const title=size==='2'?'2v2 · One AI teammate each':'1v1 · Head to head'
  dialog('Friend match','<div class="invite"><h3>'+title+'</h3><p>Pick your player and get ready together. The host sets the court and clock.</p>'+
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
    url:base+'#join='+(doubles?2:1)+'.'+id+'.'+secret,
    epoch:0,seq:0,lastSent:-100,pausedBy:-1,tones:[],blend:null
  }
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
  const current=room
  room.status='linked'
  roomUI()
  try{
    await prepareArt(venue)
    if(room!==current)return
    room.assets=true
    renderTeams()
  }catch{if(room===current)roomLost('Court art failed to load. Please reload the page.')}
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
  if(mode==='lineup'){
    const waiting=room.status==='waiting'
    const button=$('#copyInvite')
    button.hidden=false
    button.disabled=!waiting
    button.classList.toggle('guest',!!localTeam)
    button.textContent=waiting?'Copy invite link':room.linked?(localTeam?'Orange team ✓':'Blue team ✓'):'Connecting…'
    $('#tipOff').disabled=!room.assets
    $('#tipOff').textContent=me?'Cancel ready':room.linked?'Ready ▶':'Waiting…'
    $('#shuffle').disabled=$('#assign').disabled=me
    const tip=doubles?'One AI teammate each':'Head to head'
    $('#roomStatus').textContent=waiting?tip+' · Share the link and keep this tab open.':
      !room.linked?'Connecting to the court…':!room.assets?'Loading the court…':
      me?'Ready · Waiting for friend':other?'Friend is ready · Lock in your lineup':tip+' · Pick your side and press Ready'
    for(const b of $('#slots').querySelectorAll('[data-slot]')){
      const team=Number(b.dataset.slot)%2
      b.classList.toggle('ready',room.ready[team])
      b.disabled=team!==localTeam||me
      if(team!==localTeam&&!room.linked){
        b.querySelector('b').textContent='Waiting…'
        b.querySelector('canvas').style.visibility='hidden'
      }
    }
  }
  if(mode==='pause'||mode==='end'){
    $('#resume').disabled=mode==='pause'&&(room.pausedBy!==localTeam||!!room.pausePending)
    $('#resume').textContent=mode==='pause'?(room.pausedBy===localTeam?'Resume':'Friend paused'):
      me?'Cancel rematch':other?'Accept rematch':'Rematch'
    $('#outcome').hidden=mode==='pause'||!me&&!other
    $('#outcome').textContent=me?'Waiting for friend':'Friend wants to play again'
  }
  if(mode==='halftime'&&info.open&&$('#done')){
    $('#done').textContent=me?'Ready ✓ · Undo':other?'Friend ready · Start ▶':'Ready for second half'
    for(const b of info.querySelectorAll('[data-team]'))b.disabled=me
  }
}
function teamInfo(){
  return {ids:[lineup[localTeam],lineup[localTeam+2]],attack:offense[localTeam],
    guard:defense[localTeam],ready:room.ready[localTeam],epoch:room.epoch}
}
function acceptTeam(msg){
  const team=opponent()
  if(!Array.isArray(msg.ids)||msg.ids.length!==2||msg.ids.some(id=>!Number.isInteger(id)||!roster[id])||
     msg.ids[0]===msg.ids[1]||!attackOptions.some(([key])=>key===msg.attack)||
     !guardOptions.some(([key])=>key===msg.guard)||typeof msg.ready!=='boolean')return false
  if(mode==='lineup'){
    lineup[team]=msg.ids[0];lineup[team+2]=msg.ids[1]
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
  if(mode==='lineup'&&!room.ready[localTeam])applyPick(focusId)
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
  if(mode!=='pause')room.pausedBy=-1
  $('#closeInfo').hidden=mode==='halftime'
  roomUI()
  if(localTeam)return
  room.epoch++
  room.link.send({type:'phase',mode,start,pausedBy:room.pausedBy,...snapshot()})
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
  if(msg.type==='hello'&&localTeam&&!room.linked&&msg.doubles===doubles&&
      lengths.includes(msg.gameLength)&&Number.isInteger(msg.venue)&&venues[msg.venue]){
    if(!acceptTeam(msg))return
    setCourt(msg.venue)
    clearTimeout(room.welcomeTimeout)
    gameLength=msg.gameLength
    room.linked=true
    sendTeam()
    loadCourt()
    return
  }
  if(!room.linked)return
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
  if(msg.type==='key'&&allowedActions.has(msg.code)&&msg.code!=='KeyR'){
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
    practice=false
    init()
  }else if(mode==='lineup')return
  room.epoch=msg.epoch
  room.ready.fill(false)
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
