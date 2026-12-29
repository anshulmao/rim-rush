'use strict'

// The public PeerServer only introduces the browsers. Gameplay uses two native
// WebRTC data channels. The fragment key authenticates both SDP descriptions.
const randomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
const iceServers=[
  {urls:'stun:stun.l.google.com:19302'},
  // Public relay settings from PeerJS. No app account or private key is shipped.
  {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}
]
function connectCourt({id,secret,guest,onStatus,onPeer,onMessage,onClose}){
  const hostId='rr1-'+id,self=guest?'rr1-'+randomId():hostId
  const encoder=new TextEncoder()
  const signingKey=crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
  const proof=(from,to,cid,sdp)=>encoder.encode(JSON.stringify([from,to,cid,sdp.type,sdp.sdp]))
  const socket=new WebSocket('wss://0.peerjs.com/peerjs?key=peerjs&id='+self+'&token='+randomId()+'&version=1.5.5')
  let pc,reliable,frames,beat,deadline,disconnect,remote=guest?hostId:null,cid=guest?randomId():null
  let connected=false,closed=false,sentSDP=false
  const early=[],local=[],initialMessages=[]
  function close(){
    if(closed)return
    closed=true
    clearInterval(beat);clearTimeout(deadline);clearTimeout(disconnect)
    socket.close();pc?.close()
  }
  function fail(message){
    if(closed)return
    close()
    onClose(message)
  }
  function timeout(ms,message){
    clearTimeout(deadline)
    deadline=setTimeout(()=>fail(message),ms)
  }
  const canSendFrame=()=>!closed&&connected&&frames?.readyState==='open'&&frames.bufferedAmount===0
  function send(data,fast=false){
    const channel=fast?frames:reliable
    if(closed||!connected||channel.readyState!=='open')return false
    if(fast&&!canSendFrame())return false
    if(channel.bufferedAmount>262144){fail('Connection too slow. Please reconnect.');return false}
    try{channel.send(JSON.stringify(data));return true}
    catch{fail('The court connection closed.');return false}
  }
  function signal(type,details){
    if(!closed&&socket.readyState===WebSocket.OPEN)
      socket.send(JSON.stringify({type,dst:remote,payload:{type:'data',connectionId:cid,...details}}))
  }
  async function describe(description){
    await pc.setLocalDescription(description)
    const sdp=pc.localDescription.toJSON()
    const signature=await crypto.subtle.sign('HMAC',await signingKey,proof(self,remote,cid,sdp))
    if(closed)return
    const metadata={proof:btoa(String.fromCharCode(...new Uint8Array(signature)))}
    if(guest)signal('OFFER',{sdp,metadata,label:'actions',reliable:true,serialization:'json'})
    else signal('ANSWER',{sdp,metadata})
    sentSDP=true
    for(const candidate of local)signal('CANDIDATE',{candidate})
    local.length=0
  }
  function watch(channel){
    if(channel.label==='actions'&&!reliable)reliable=channel
    else if(channel.label==='court'&&!frames)frames=channel
    else{channel.close();return}
    channel.onmessage=e=>{
      if(closed||typeof e.data!=='string'||e.data.length>32768)return
      let packet
      try{packet=JSON.parse(e.data)}catch{return}
      if(!packet||typeof packet!=='object')return
      if(connected)onMessage(packet,channel===frames)
      else if(channel===reliable&&initialMessages.length<4)initialMessages.push(packet)
    }
    channel.onopen=()=>{
      if(connected||closed||reliable?.readyState!=='open'||frames?.readyState!=='open')return
      connected=true
      clearTimeout(deadline);clearInterval(beat)
      socket.close()
      onPeer()
      // The other browser may have opened its second channel a few ms earlier.
      for(const packet of initialMessages)onMessage(packet,false)
      initialMessages.length=0
    }
    channel.onclose=()=>fail('Your friend left the court.')
    channel.onerror=()=>fail('Lost the connection to your friend.')
  }
  function createPeer(){
    onStatus('connecting')
    timeout(23000,'Could not reach your friend. Try a different network.')
    pc=new RTCPeerConnection({iceServers})
    pc.onicecandidate=({candidate})=>{
      if(!candidate||connected)return
      if(sentSDP)signal('CANDIDATE',{candidate})
      else local.push(candidate)
    }
    pc.onconnectionstatechange=()=>{
      if(pc.connectionState==='failed')fail('Connection failed. Try a different network.')
      clearTimeout(disconnect)
      if(pc.connectionState==='disconnected')disconnect=setTimeout(()=>fail('Your friend disconnected.'),8500)
    }
    if(guest){
      watch(pc.createDataChannel('actions'))
      watch(pc.createDataChannel('court',{ordered:false,maxRetransmits:0}))
    }else pc.ondatachannel=e=>watch(e.channel)
  }
  async function handle({type,src,payload}){
    if(connected||closed)return
    if(type==='OPEN'){
      clearTimeout(deadline)
      beat=setInterval(()=>{
        if(socket.readyState===WebSocket.OPEN)socket.send('{"type":"HEARTBEAT"}')
      },5000)
      if(guest){
        createPeer()
        await describe(await pc.createOffer())
      }else onStatus('waiting')
      return
    }
    if(type==='ERROR'||type==='ID-TAKEN'||type==='INVALID-KEY')return fail('Cannot open this room. Create a new invite.')
    if(type==='EXPIRE'||(type==='LEAVE'&&src===remote))return fail('Invite unavailable. Ask your friend for a fresh link.')
    if(!/^rr1-[0-9a-f]{32}$/.test(src)||remote&&src!==remote||payload?.type!=='data')return
    const key=payload.connectionId
    if(!/^[0-9a-f]{32}$/.test(key)||cid&&key!==cid)return
    if(type==='CANDIDATE'&&pc&&payload.candidate){
      if(!pc.remoteDescription){if(early.length<80)early.push(payload.candidate)}
      else await pc.addIceCandidate(payload.candidate).catch(()=>{})
      return
    }
    if(type!==(guest?'ANSWER':'OFFER')||pc?.remoteDescription)return
    const sdp=payload.sdp
    if(sdp?.type!==type.toLowerCase()||typeof sdp.sdp!=='string'||!/^[-+/a-zA-Z0-9]{43}=$/.test(payload.metadata?.proof))return
    const signature=Uint8Array.from(atob(payload.metadata?.proof),c=>c.charCodeAt(0))
    if(!await crypto.subtle.verify('HMAC',await signingKey,signature,proof(src,self,key,sdp))||closed)return
    if(!guest){remote=src;cid=key;createPeer()}
    await pc.setRemoteDescription(sdp)
    for(const candidate of early)await pc.addIceCandidate(candidate).catch(()=>{})
    early.length=0
    if(!guest)await describe(await pc.createAnswer())
  }
  // SDP and ICE messages can arrive one after another while verification awaits.
  let queue=Promise.resolve()
  socket.onmessage=e=>{
    if(typeof e.data!=='string'||e.data.length>65536)return
    queue=queue.then(()=>handle(JSON.parse(e.data))).catch(()=>fail('Could not establish the match. Try a new invite.'))
  }
  socket.onerror=socket.onclose=()=>{
    if(!connected)fail('Could not reach the invite service. Check your connection.')
  }
  timeout(12000,'Invite service unavailable. Try again in a moment.')
  async function getNetworkStats(){
    const stats=await pc.getStats()
    const transport=[...stats.values()].find(s=>s.type==='transport'&&s.selectedCandidatePairId)
    const pair=transport?stats.get(transport.selectedCandidatePairId):
      [...stats.values()].find(s=>s.type==='candidate-pair'&&s.nominated&&s.state==='succeeded')
    return {rttMs:Number.isFinite(pair?.currentRoundTripTime)?Math.round(pair.currentRoundTripTime*1000):null,
      localCandidate:stats.get(pair?.localCandidateId)?.candidateType??null,
      remoteCandidate:stats.get(pair?.remoteCandidateId)?.candidateType??null,
      bufferedFrameBytes:frames?.bufferedAmount??null,
      bufferedActionBytes:reliable?.bufferedAmount??null}
  }
  return {send,close,canSendFrame,getNetworkStats}
}
