// Two independent browser profiles use the real invite service and WebRTC.
// Use --live after deployment to test the published Pages build.
const assert=require('node:assert/strict')
const {browserSession,pause,page}=require('./browser.cjs')
const live=process.argv.includes('--live')
const base=live?'https://anshulmao.github.io/rim-rush/':page
const host=browserSession(),friend=browserSession()
const full=process.argv.includes('--full')
const lag=process.argv.includes('--lag')
async function capture(b,name){
  if(!process.argv.includes('--capture'))return
  const {data}=await b.send('Page.captureScreenshot',{format:'png'})
  require('node:fs').writeFileSync('review-'+name+'.png',Buffer.from(data,'base64'))
}
const state='({mode,online,localTeam,status:room?.status,seq:room?.seq,epoch:room?.epoch,ready:room?.ready,half,clock,tip,interval,score:players.map(p=>p.score),error:document.querySelector("#roomError")?.textContent})'
async function until(browser,expr,ms=7000){
  const end=Date.now()+ms
  while(Date.now()<end){
    if(await browser.evaluate(expr))return
    if(await browser.evaluate('!!document.querySelector("#info[open] #roomError")')&&!expr.includes('roomError'))throw Error('Room error waiting for '+expr)
    if(browser.errors.length)throw Error(browser.errors.join('\n'))
    await pause(45)
  }
  throw Error('Timed out waiting for '+expr)
}
const both=expr=>Promise.all([until(host,expr),until(friend,expr)])
const pair=(sel)=>Promise.all([host.click(sel),friend.click(sel)])
async function play(size){
  const two=size===2
  await host.click('#home [data-mode="'+size+'"]')
  if(full){
    await host.click('#settings')
    await host.click('[data-time="30"]')
    await host.click('[data-venue="1"]')
    await host.click('#done')
  }
  // Verify the Copy button without changing the system clipboard.
  await host.evaluate('Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async value=>{window.copied=value}}})')
  await host.click('#friend')
  await until(host,'room?.status==="waiting"',16000)
  if(two)await capture(host,'waiting')
  await host.click('#copyInvite')
  const invite=await host.evaluate('window.copied')
  assert.ok(invite.startsWith('https://anshulmao.github.io/rim-rush/#join='+size+'.'))
  const link=live?invite:base+new URL(invite).hash
  await friend.open(link)
  await until(friend,'!!document.getElementById("join")')
  if(two)await capture(friend,'join')
  await friend.click('#join')
  await Promise.all([host,friend].map(b=>until(b,'room?.assets&&room.linked',27000)))
  if(two){await pause(350);await capture(friend,'linked')}
  console.log('Linked '+size+'v'+size)
  if(lag){
    for(const b of [host,friend])await b.evaluate(`(()=>{
      const link=room.link,send=link.send
      link.send=(packet,fast)=>{
        const copy=structuredClone(packet)
        setTimeout(()=>send(copy,fast),65)
        return true
      }
    })()`)
  }
  if(!full){
    await friend.click('#settings')
    await friend.click('#controlsTab')
    await friend.click('[data-key="4"][data-alt="0"]')
    await friend.key('KeyF','f')
    await friend.click('#done')
    assert.equal(await friend.evaluate('actionFor("KeyF")'),'KeyL')
    assert.equal(await host.evaluate('actionFor("KeyF")'),null)
  }
  if(two){
    await pair('#settings');await pair('#controlsTab');await pair('#switchPlayer');await pair('#done')
    await both('switching')
  }
  await host.click('#pips button:nth-child(5)')
  await friend.click('#pips button:nth-child(8)')
  if(two){
    await pair('#assign')
    await host.click('#pips button:nth-child(10)')
    await friend.click('#pips button:nth-child(9)')
  }
  await pair('#tipOff')
  await both('mode==="play"&&room.seq>2')
  const ids=two?[4,7,9,8]:[4,7]
  for(const b of [host,friend])assert.deepEqual(await b.evaluate('players.map(p=>p.frame)'),ids)
  if(two)await capture(friend,'countin')
  await both('tip>=-.72')
  await friend.key('Space',' ')
  await both('!!owner')
  assert.equal(await host.evaluate('owner===cpu'),true,'guest wins tip')
  await friend.send('Input.dispatchKeyEvent',{type:'rawKeyDown',code:'KeyA',key:'a',windowsVirtualKeyCode:65})
  await both('cpu.x<750')
  await friend.send('Input.dispatchKeyEvent',{type:'keyUp',code:'KeyA',key:'a',windowsVirtualKeyCode:65})
  await friend.key('Space',' ')
  await pause(240)
  if(full)await friend.key('KeyL','l')
  else await friend.key('KeyF','f')
  await both('ball?.p===cpu&&ball.live')
  await host.click('#pause')
  await both('mode==="pause"')
  assert.ok(Math.abs(await host.evaluate('clock')-await friend.evaluate('clock'))<.002)
  await host.click('#resume')
  await both('mode==="play"')
  await friend.click('#pause')
  await both('mode==="pause"&&room.pausedBy===1&&!room.pausePending')
  await friend.click('#resume')
  await both('mode==="play"')
  console.log('PASS · separate picks, guest jump ball, movement, jump shot, both pause controls')
  if(full){
    await both('gameLength===30&&venue===1')
    for(const b of [host,friend])await b.evaluate('('+playKeys.toString()+')()')
    if(two){await pause(1000);await capture(friend,'game')}
    await Promise.all([host,friend].map(b=>until(b,'interval>0&&mode==="play"',48000)))
  }else{
    if(two){
      await host.evaluate('setup(1);particles=[];human.x=835;mate(human).x=220;cpu.x=960;mate(cpu).x=1135')
      await both('owner===cpu&&cpu.x===960')
      await friend.key('KeyE','e')
      await both('mate(cpu).settingPick&&human.screened>0&&mate(human).switchTime>0')
      await both('mate(cpu).rolling')
      await friend.send('Input.dispatchKeyEvent',{type:'rawKeyDown',code:'ShiftLeft',key:'Shift',windowsVirtualKeyCode:16})
      await friend.key('KeyS','s')
      await friend.send('Input.dispatchKeyEvent',{type:'keyUp',code:'ShiftLeft',key:'Shift',windowsVirtualKeyCode:16})
      await both('cpu.hesi&&cpu.fake>0')
      const inbound='setup(1);particles=[];human.x=1260;mate(human).x=1350;cpu.x=960;mate(cpu).x=650'
      await host.evaluate(inbound)
      await both('owner===cpu&&cpu.x===960')
      await friend.key('Tab','Tab')
      await both('activeSlots[1]===3&&activeSlots[0]===0&&owner===cpu')
      await friend.key('KeyK','k')
      await host.key('Tab','Tab')
      await both('activeSlots[1]===3&&activeSlots[0]===2&&owner===mate(cpu)')
      await friend.key('Space',' ')
      await pause(150)
      await friend.key('KeyF','f')
      await both('ball?.p===mate(cpu)&&ball.live')
      await Promise.all([host,friend].map(b=>b.key('Tab','Tab')))
      await both('activeSlots[0]===0&&activeSlots[1]===1')
      await host.evaluate(inbound)
      await both('owner===cpu&&cpu.x===960')
      await friend.key('KeyK','k');await friend.key('KeyF','f')
      await both('ball?.p===mate(cpu)&&ball.live')
    }
    await host.evaluate('setup(1);particles=[];cpu.charge=10;cpu.x=cpu.target+290;human.x=1240;if(doubles)mate(human).x=1210')
    await both('owner===cpu&&cpu.charge===10')
    await friend.key('KeyZ','z')
    await both('cpu.uses===1&&cpu.charge===0')
    await both('ball?.special==="Flare"')
    await host.evaluate('setup(0);clock=.18;human.score=4;cpu.score=3;secondBall=1')
    console.log('PASS · guest-specific binding, '+(two?'screen, switch on defense, hesitation, Tab, pass and called shot, ':'')+'Ruby Step')
  }
  await both('interval>0&&mode==="play"')
  if(two){
    await both('mode==="halftime"&&info.open')
    await host.click('[data-play="cut"]')
    await friend.click('[data-page="defense"]')
    await friend.click('[data-plan="full"]')
    await host.click('#done')
    await pause(220)
    await both('mode==="halftime"&&room.ready[0]&&!room.ready[1]')
    await friend.click('#done')
  }
  await both('mode==="play"&&half===2&&cpu.side===1&&owner===cpu')
  if(two)await both('offense[0]==="cut"&&defense[1]==="full"')
  if(full){
    await Promise.all([host,friend].map(b=>until(b,'mode==="end"',48000)))
    const result='[human.score,cpu.score,...players.flatMap(p=>[p.points,p.blocks,p.steals,p.rebounds,p.assists,p.threes,p.dunks,p.fieldGoals,p.fieldGoalAttempts,p.threeAttempts])]'
    const stats=await host.evaluate(result)
    assert.deepEqual(stats,await friend.evaluate(result),'identical box score')
    assert.equal(await host.evaluate('matchMvp().slot'),await friend.evaluate('matchMvp().slot'),'same match MVP')
    for(const b of [host,friend])assert.equal(await b.evaluate('!$("#matchMvp").hidden&&$("#matchMvp").textContent.includes(matchMvp().name)'),true,'match MVP shown')
    assert.equal(await host.evaluate('players.every(p=>p.fieldGoals<=p.fieldGoalAttempts&&p.threes<=p.threeAttempts&&p.points===2*p.fieldGoals+p.threes)'),true,'shooting totals match points')
    for(const b of [host,friend])assert.equal(await b.evaluate('!$("#matchBox").hidden&&$("#matchBox tbody").rows.length===players.length'),true,'final player stats visible')
    assert.ok(stats[0]+stats[1]>0)
    const counts=await Promise.all([host,friend].map(b=>b.evaluate('clearInterval(window.drill);window.taps')))
    assert.ok(counts.every(n=>n>4))
    console.log('PASS · live clock, '+counts.join('/')+' actions · final '+stats[0]+'–'+stats[1]+' · box scores agree')
  }else{
    await host.evaluate('clock=.07')
    await both('mode==="end"&&human.score===4&&cpu.score===3')
    assert.equal(await friend.evaluate('$("#break h2").textContent'),'Friend wins')
  }
  await both('localWon()===!$("#ceremony").hidden')
  for(const b of [host,friend]){
    if(await b.evaluate('localWon()')){
      assert.equal(await b.evaluate('$("#rivalLabel").textContent'),'Friend')
      assert.equal(await b.evaluate('prizes[0].key'),'win')
    }
  }
  await pair('#resume')
  await both('mode==="play"&&half===1&&clock===halfLength&&human.score===0')
  if(two&&!full){
    // The previous match ended in a host win. Reverse the score to exercise the guest's podium.
    await host.evaluate('secondHalf();setup(0);human.score=2;cpu.score=5;cpu.points=3;cpu.threes=1;mate(cpu).points=2;clock=.1')
    await both('mode==="end"&&cpu.score===5')
    assert.equal(await friend.evaluate('!$("#ceremony").hidden&&prizes.some(p=>p.key==="threes")&&$("#rivalLabel").textContent==="Friend"'),true)
    assert.equal(await host.evaluate('$("#ceremony").hidden'),true)
    await pair('#resume')
    await both('mode==="play"&&clock===halfLength')
  }
  await friend.click('#pause')
  await both('mode==="pause"')
  await friend.click('#quit')
  await until(host,'mode==="home"&&!!document.querySelector("#roomError")')
  await host.click('#returnCourt')
  await both('!online&&!info.open&&mode==="home"')
  console.log('PASS · '+size+'v'+size+' switch, score, rematch, leave and lobby cleanup')
}
// Drive a complete game through keyboard events without writing simulation state.
function playKeys(){
  const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}))
  const tap=code=>{key(code,true);key(code,false);window.taps++}
  const hold=(code,on)=>{if(physicalKeys.has(code)!==on)key(code,on)}
  window.taps=0
  let last=-1,passed=false
  window.drill=setInterval(()=>{
    if(mode!=='play'||tip||interval||!clock||resetTime)return
    const p=viewer(),dir=p.side,d=distance(p)
    const defending=owner&&owner.team!==localTeam
    const target=owner===p?(d>570?p.target:p.x):owner?.x??ball?.x??p.x
    hold('KeyD',target>p.x+35);hold('KeyA',target<p.x-35)
    hold('KeyK',!!defending&&gap(p,owner)<130)
    hold('ShiftLeft',owner===p&&d>670&&p.hold<.22)
    if(elapsed-last<.16)return
    last=elapsed
    if(p===owner){
      if(doubles&&!passed&&p.hold>.25){
        passed=true;tap('KeyK');tap('KeyL')
      }else if(!grounded(p)){if(p.v>-170)tap('KeyL')}
      else if(d<606)tap('Space')
      else if(p.hold>.3&&!p.rest&&!p.move){const code=dir===1?'KeyD':'KeyA';tap(code);tap(code);key(code,true)}
    }else if(defending&&gap(p,owner)<115)tap('KeyL')
    else if(owner===mate(p)&&owner)tap('KeyL')
    else if(ball&&gap(p,ball)<80&&ball.y<p.y-140)tap('Space')
  },65)
}
async function test(){
  await host.open(base)
  await until(host,'typeof room!=="undefined"')
  await play(1)
  await play(2)
  assert.deepEqual(host.errors,[])
  assert.deepEqual(friend.errors,[])
  console.log('PASS · '+(live?'GitHub Pages':'local')+' · two Chrome profiles, real invite service and WebRTC')
}
test().catch(async error=>{
  console.error(error)
  for(const b of [host,friend])console.error(await b.evaluate(state).catch(()=>null),b.errors)
  process.exitCode=1
}).finally(()=>Promise.all([host.close(),friend.close()]))
