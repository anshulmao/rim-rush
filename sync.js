'use strict'

// Snapshots carry render state, never a second copy of the simulation. Reuse the
// local roster and index players by slot so no circular references cross the wire.
const actorFields=('x y v dir run stride bounce coverPose plant guard contestTime reach swipeDir stealWait '+
  'fake hesi throwing passPose catchPose raised landing fade shield chilled protected clutch grade gradeTime stunned evaded '+
  'posture moveTime recover call hold push score uses charge points assists steals blocks rebounds threes dunks '+
  'hands covering rolling popping ordered seekingPick settingPick screened switchTime pickWait boxing stance '+
  'fieldGoals fieldGoalAttempts threeAttempts').split(' ')
const actorDetails=['move','slam','launch','burst','gain','moveLabel']
const ballFields=['x','y','age','live','lob','shootOnCatch','special','solar','swish','rimHits','bank','rimAt','trail']
const compact=n=>typeof n==='boolean'?+n:Math.round((n||0)*1000)/1000
const slotOf=p=>p?.slot??-1
const packetPlayer=p=>[
  ...actorFields.map(k=>compact(p[k])),
  ...actorDetails.map(k=>k==='slam'&&p.slam?{t:p.slam.t,duration:p.slam.duration,special:p.slam.special}:p[k]),
  slotOf(p.armed)
]
function snapshot(){
  return {
    epoch:room.epoch,seq:++room.seq,h:half,t:compact(elapsed),c:compact(clock),i:compact(interval),
    seats:[...activeSlots],z:compact(tip),r:compact(resetTime),s:secondBall,o:slotOf(owner),a:players.map(packetPlayer),
    b:ball?[slotOf(ball.p),slotOf(ball.to),...ballFields.map(k=>k==='trail'?
      ball.trail.map(([x,y])=>[Math.round(x),Math.round(y)]):ball[k])]:null,
    n:banner&&banner.age<banner.time?banner:null,f:playCall,
    p:particles.map(a=>[Math.round(a.x),Math.round(a.y),a.c]),u:room.tones.splice(0)
  }
}
onTone=(...tone)=>{
  if(mode==='play'&&onlineHost()&&room?.linked&&room.tones.length<8)room.tones.push(tone)
}
function sendFrame(now){
  if(now-room.lastSent<1000/30-1)return
  room.lastSent=now
  room.link.send(snapshot(),true)
}
const finite=n=>Number.isFinite(n)&&Math.abs(n)<10000000
const point=a=>Array.isArray(a)&&finite(a[0])&&finite(a[1])
function validSnapshot(m){
  const n=actorFields.length
  if(!Number.isSafeInteger(m.seq)||m.seq<=room.seq||![m.t,m.c,m.i,m.z,m.r].every(finite)||
     !Array.isArray(m.seats)||m.seats.length!==2||!m.seats.every((slot,t)=>slot===t||doubles&&slot===t+2)||
     ![1,2].includes(m.h)||![0,1].includes(m.s)||!Number.isInteger(m.o)||m.o<-1||m.o>=players.length||
     !Array.isArray(m.a)||m.a.length!==players.length||!m.a.every(a=>Array.isArray(a)&&
       a.length===n+actorDetails.length+1&&a.slice(0,n).every(finite)&&typeof a[n+5]==='string'&&
       a.slice(n,n+5).every(field=>field===null||typeof field==='object'))||
     !Array.isArray(m.f)||m.f.length!==2||!m.f.every(v=>v==='auto'||offensivePlays.includes(v))||
     !Array.isArray(m.p)||m.p.length>60||!m.p.every(point)||!Array.isArray(m.u)||m.u.length>8||
     m.n&&(typeof m.n.label!=='string'||m.n.label.length>140||!finite(m.n.age)||!finite(m.n.time)))return false
  if(m.b){
    if(!Array.isArray(m.b)||m.b.length!==ballFields.length+2)return false
    const [from,to,x,y,age,live,,,special,solar,swish,hits,,rimAt,trail]=m.b
    if(!finite(x)||!finite(y)||!Array.isArray(trail)||trail.length>24||!trail.every(point))return false
    if(!Number.isInteger(to)||to!==-1&&!players[to])return false
    if(!Number.isInteger(from)||!players[from]&&(from!==-1||to!==-1||live||special||solar||swish||hits))return false
    if(hits&&(!Number.isInteger(hits)||hits<0||!finite(age)||!finite(rimAt)||rimAt>age))return false
  }
  return true
}
function readSnapshot(msg,snap){
  if(!validSnapshot(msg))return false
  room.seq=msg.seq
  const oldBall=ball,now=performance.now()
  const blend={at:now,duration:clamp(now-(room.lastRead??now),16,48),targets:[]}
  room.lastRead=now
  function smooth(obj,previous){
    if(!snap&&previous&&Math.hypot(previous.x-obj.x,previous.y-obj.y)<105)
      blend.targets.push({obj,x:previous.x,y:previous.y,toX:obj.x,toY:obj.y})
  }
  half=msg.h;elapsed=msg.t;clock=msg.c;interval=msg.i
  tip=msg.z;resetTime=msg.r;secondBall=msg.s
  owner=players[msg.o]||null
  for(const team of [0,1]){
    if(activeSlots[team]!==msg.seats[team])controllers[team].switchedAt=elapsed
    activeSlots[team]=msg.seats[team]
  }
  playCall[0]=msg.f[0];playCall[1]=msg.f[1]
  for(const p of players){
    const data=msg.a[p.slot],previous={x:p.x,y:p.y}
    actorFields.forEach((k,i)=>p[k]=data[i])
    actorDetails.forEach((k,i)=>p[k]=data[i+actorFields.length])
    p.armed=players[data.at(-1)]||null
    p.side=(p.team?-1:1)*(half===1?1:-1)
    p.target=p.side===1?width-hoop:hoop
    smooth(p,previous)
  }
  ball=null
  if(msg.b){
    ball={p:players[msg.b[0]],to:players[msg.b[1]]}
    ballFields.forEach((k,i)=>ball[k]=msg.b[i+2])
    if(oldBall&&ball.p===oldBall.p&&!!ball.to===!!oldBall.to)smooth(ball,oldBall)
  }
  banner=msg.n
  particles=msg.p.map(([x,y,c])=>({x,y,c}))
  for(const a of msg.u){
    if(Array.isArray(a)&&a.length===4&&a.every(finite)&&a[0]>0&&a[0]<3000&&a[1]>0&&a[1]<1&&a[2]>0&&a[2]<3000&&a[3]>0&&a[3]<=.15)beep(...a)
  }
  room.blend=blend
  return true
}
function renderRemote(now){
  const blend=room.blend
  if(!blend)return
  const t=clamp((now-blend.at)/blend.duration,0,1)
  for(const {obj,x,y,toX,toY} of blend.targets){
    obj.x=mix(x,toX,t)
    obj.y=mix(y,toY,t)
  }
  if(t===1)room.blend=null
}
