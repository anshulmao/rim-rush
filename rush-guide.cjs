// Regenerate the Rush tutorial from the local game. Crop off the default-key
// footer so the live lesson text can show each reader's actual bindings.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {browserSession}=require('./browser.cjs')
const browser=browserSession()
const scenes={
  driving:'stage(1);walk(.45)',
  combo:'stage(7);human.x=cpu.x-157;human.hold=.55;tap("KeyD");tap("KeyD");advance(.065);tap("KeyA");advance(.11)',
  finish:'stage(5);challenge.waveCleared=rushCount();resetRushPossession();human.x=981;human.hold=.55;tap("Space");advance(.34)',
  pressure:'stage(rushWaves);walk(.36)'
}
async function build(){
  await browser.open()
  await browser.evaluate('Promise.all(venues.map((_,i)=>prepareArt(i))).then(()=>true)')
  for(const [name,scene] of Object.entries(scenes)){
    const clip=await browser.evaluate(`(()=>{
      muted=true
      const advance=time=>{for(let n=0;n<Math.round(time/step);n++)tick(step)}
      const walk=time=>{keys.add('KeyD');advance(time);keys.clear()}
      const tap=code=>{challengeControl(code);keys.delete(code)}
      function stage(wave){
        startChallenge(10)
        Object.assign(challenge,{wave,wavesDone:wave-1,score:(wave-1)*6,bestChain:wave>1?3:0})
        setCourt(rushSets.find(s=>wave<=s.last).court??venue)
        beginRushWave()
        challenge.waveStart=elapsed-2
        banner=null
      }
      ${scene}
      banner=null
      draw()
      mode='snapshot'
      const box=canvas.getBoundingClientRect()
      return {x:box.left,y:box.top,width:box.width,height:box.height*694/740,scale:864/box.width}
    })()`)
    const {data}=await browser.send('Page.captureScreenshot',{format:'webp',quality:84,clip})
    const bytes=Buffer.from(data,'base64')
    assert.ok(bytes.length>10000)
    fs.writeFileSync('assets/rush-'+name+'.webp',bytes)
    console.log(name,bytes.length)
  }
  assert.deepEqual(browser.errors,[])
}
build().catch(e=>{console.error(e);process.exitCode=1}).finally(browser.close)
