'use strict'
// Deterministic network/render regression checks, no browser or internet needed.
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const ctx=vm.createContext({console})
vm.runInContext(`
  let time=0
  const performance={now:()=>time},window={}
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),mix=(a,b,t)=>a+(b-a)*t
  let online=true,localTeam=1,mode='play',room={epoch:1,seq:0,tones:[],lastSent:-100}
  const onlineHost=()=>online&&!localTeam
  let onTone,half=1,elapsed=0,clock=60,interval=0,tip=0,resetTime=0,secondBall=0,owner=null,ball=null,banner=null,particles=[]
  const activeSlots=[0,1],playCall=['auto','auto'],controllers=[{},{}],offensivePlays=[],doubles=false,width=1480,hoop=135
  const players=[{slot:0,team:0,x:0,y:655,stride:0,bounce:0},{slot:1,team:1,x:0,y:655,stride:0,bounce:0}]
  let tones=0
  const beep=()=>tones++
`,ctx)
vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'sync.js'),'utf8'),ctx)
vm.runInContext(`
  function frame(seq,x,tone=false){
    return {epoch:1,seq,h:1,t:seq/30,c:60,i:0,seats:[0,1],z:0,r:0,s:0,o:-1,
      a:players.map(()=>[...actorFields.map(k=>k==='x'?x:k==='y'?655:k==='stride'?x/30:0),
        ...actorDetails.map(k=>k==='moveLabel'?'':null),-1]),
      b:null,n:null,f:['auto','auto'],p:[],u:tone?[[400,.1,400,.05]]:[]}
  }
`,ctx)
const run=expr=>vm.runInContext(expr,ctx)
run('readSnapshot(frame(1,0),true);renderRemote(0)')
run('time=33;queueSnapshot(frame(2,30));renderRemote(33)')
const first=run('players[0].x')
assert(first>0&&first<30,'first fresh packet blends immediately rather than holding a frame')
assert(run('players[0].stride')>0&&run('players[0].stride')<1,'pose phase blends too')
run('time=34;queueSnapshot(frame(3,45,true));time=35;queueSnapshot(frame(4,60,true));queueSnapshot(frame(3,45,true))')
assert.equal(run('room.seq'),2,'network callbacks do not mutate rendered actors')
assert.equal(run('players[0].x'),first,'no jump before painting')
assert.equal(run('room.pendingFrame.seq'),4,'out-of-order frame cannot replace newest state')
run('renderRemote(50)')
assert.equal(run('room.seq'),4)
assert(run('players[0].x')>first&&run('players[0].x')<60,'coalesced updates blend from the display')
assert.equal(run('tones'),2,'coalescing preserves transient audio')
assert.equal(run('room.perf.coalesced'),1)
assert.equal(run('room.perf.applied'),2)
run('renderRemote(100)')
assert.equal(run('players[0].x'),60,'blend converges exactly')
run('time=105;queueSnapshot(frame(5,70));readSnapshot(frame(6,200),true);renderRemote(120)')
assert.equal(run('room.pendingFrame'),null,'reliable phase clears pending old snapshots')
assert.equal(run('players[0].x'),200,'phase snaps to authority')
run('time=125;const bad=frame(7,210);bad.a=[];queueSnapshot(bad)')
assert.equal(run('room.perf.invalid'),1)
assert.equal(run('room.pendingFrame'),null)
run('localTeam=0;room.link={canSendFrame:()=>false,send:()=>{throw Error("stale frame queued")}};sendFrame(200)')
assert.equal(run('room.seq'),6,'backpressure skips serialization, not just transport send')
assert.equal(run('room.perf.skipped'),1)
run('for(const p of players){p.moveLabel="";for(const k of actorDetails)if(k!=="moveLabel")p[k]=null};room.tones=[[400,.1,400,.05]];room.link={canSendFrame:()=>true,send:()=>true};sendFrame(240)')
assert.equal(run('room.seq'),7)
assert.equal(run('room.perf.sent'),1)
assert.equal(run('room.tones.length'),0)
run('room.perf=null;time=0;for(let i=0;i<=120;i++){time=i*1000/60;recordCourtFrame(time)}')
assert(Math.abs(run('room.perf.sample.fps')-60)<=1,'render rate is measured separately from network')
run('time=2100;recordCourtFrame(time)')
assert.equal(run('room.perf.longFrames'),1,'long render stalls are counted')
console.log('PASS: burst coalescing, order, position/pose smoothing, phase reset, invalid snapshots, congestion skipping')
