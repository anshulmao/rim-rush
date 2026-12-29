// Two independent browser profiles use WebRTC. --local exchanges the initial
// signaling messages here so the actual data channels can be tested offline.
// Use --live after deployment to test the published Pages build.
const assert=require('node:assert/strict')
const {browserSession,pause,page}=require('./browser.cjs')
const live=process.argv.includes('--live')
const base=live?'https://anshulmao.github.io/rim-rush/':page
const host=browserSession(),friend=browserSession()
const full=process.argv.includes('--full')
const lag=process.argv.includes('--lag')
const jitter=process.argv.includes('--jitter')
const local=process.argv.includes('--local')
const series=process.argv.includes('--series')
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
async function localSignaling(b){
  if(!local)return
  await b.evaluate(`(()=>{
    iceServers.length=0
    window.signals=[]
    window.WebSocket=class{
      static OPEN=1
      constructor(url){
        window.signalSocket=this
        this.src=new URL(url).searchParams.get('id')
        this.readyState=1
        queueMicrotask(()=>this.onmessage({data:'{"type":"OPEN"}'}))
      }
      send(data){
        const msg=JSON.parse(data)
        if(msg.dst)window.signals.push({...msg,src:this.src})
      }
      close(){this.readyState=3}
    }
  })()`)
}
async function connectBrowsers(){
  if(local){
    const deadline=Date.now()+9000
    while(Date.now()<deadline){
      for(const [a,b] of [[friend,host],[host,friend]]){
        const messages=await a.evaluate('window.signals.splice(0)')
        if(messages.length)await b.evaluate('for(const m of '+JSON.stringify(messages)+')window.signalSocket.onmessage({data:JSON.stringify(m)})')
      }
      if(await host.evaluate('room?.linked')&&await friend.evaluate('room?.linked'))break
      await pause(25)
    }
  }
  await Promise.all([host,friend].map(b=>until(b,'room?.assets&&room.linked',local?5000:27000)))
}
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
  await localSignaling(host)
  await host.click('#friend')
  await until(host,'room?.status==="waiting"',16000)
  if(two)await capture(host,'waiting')
  await host.click('#copyInvite')
  const invite=await host.evaluate('window.copied')
  assert.ok(invite.startsWith('https://anshulmao.github.io/rim-rush/#join='+size+'.'))
  if(series){
    await host.click('#roomSettings')
    await host.click('[data-size="2"]')
    await host.click('[data-time="90"]')
    await host.click('[data-venue="1"]')
    await capture(host,'room-settings')
    await host.click('#done')
    await username(host,'Sky Hook')
    await capture(host,'room-waiting')
    assert.equal(await host.evaluate('room.url'),invite)
  }
  const link=live?invite:base+new URL(invite).hash
  await friend.open(link)
  await until(friend,'!!document.getElementById("join")')
  if(two)await capture(friend,'join')
  await localSignaling(friend)
  await friend.click('#join')
  await connectBrowsers()
  if(series)return playSeries()
  if(two){await pause(350);await capture(friend,'linked')}
  console.log('Linked '+size+'v'+size)
  if(lag||jitter){
    for(const b of [host,friend])await b.evaluate(`(()=>{
      const link=room.link,send=link.send
      link.send=(packet,fast)=>{
        const copy=structuredClone(packet)
        // Delay/loss only on the unreliable court channel. Keep actions
        // and phase messages reliable and in order.
        if(fast&&${jitter}&&packet.seq%11===0)return true
        const delay=fast&&${jitter}?[0,75,10,120,35,0,60][packet.seq%7]:${lag?65:0}
        setTimeout(()=>send(copy,fast),delay)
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
  if(two){
    await pair('#editTactics')
    await both('info.open&&!$("#tacticPanel").hidden&&!!$("#offenseGrid .playDiagram svg")')
    await host.click('[data-play="roll"]')
    await friend.click('[data-play="pop"]')
    await pair('#done')
    await both('mode==="pause"&&offense[0]==="roll"&&offense[1]==="pop"')
  }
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
    await host.evaluate('setup(0);particles=[];human.x=420;cpu.x=1060')
    await both('owner===human&&cpu.x===1060')
    await friend.key('KeyF','f')
    await both('!cpu.swipeTarget&&cpu.stealWait>0&&cpu.reach===0')
    if(two){
      // Aim a reproducible three at the front rim and let it bounce.
      await host.evaluate('setup(0);human.x=human.target-500;cpu.x=200;mate(cpu).x=120;shoot(human);ball.vx=(human.target-21-ball.x)/ball.duration')
      await both('ball?.rimHits>=2&&ball.bank&&ball.rimAt>0')
      await both('ball?.swish&&human.threes===1')
      console.log('PASS · guest sees missed reach, cooldown, rim bounces and made three')
      await host.evaluate('setup(1);particles=[];human.x=835;mate(human).x=220;cpu.x=960;mate(cpu).x=1135')
      await both('owner===cpu&&cpu.x===960')
      await friend.key('KeyE','e')
      await both('mate(cpu).settingPick&&human.screened>0&&mate(human).switchTime>0')
      await both('mate(cpu).popping&&!mate(cpu).rolling')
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
async function username(b,name){
  await b.click('#roomName')
  await b.send('Input.insertText',{text:name})
  await b.key('Enter','Enter')
}
async function playSeries(){
  await both('doubles&&gameLength===90&&venue===1&&room.names[0]==="Sky Hook"')
  await username(friend,'A & B <3')
  await both('room.names[1]==="A & B <3"&&!room.ready.some(Boolean)')
  await pair('#lineupTactics')
  await both('info.open&&!$("#tacticPanel").hidden&&info.querySelectorAll("[data-team]").length===10')
  await host.click('[data-play="cut"]')
  await friend.click('[data-page="defense"]')
  await friend.click('[data-plan="full"]')
  await both('offense[0]==="cut"&&defense[1]==="full"&&offense[1]==="auto"&&defense[0]==="half"')
  await capture(friend,'room-tactics')
  await pair('#done')
  await friend.click('#roomSettings')
  assert.equal(await friend.evaluate('!!$("#matchPanel [data-time]")'),false)
  await friend.click('#controlsTab')
  await friend.click('#switchPlayer')
  await friend.click('[aria-label="Switch teammate primary"]')
  await friend.key('KeyQ','q')
  await capture(friend,'room-keys')
  await friend.click('#done')
  assert.equal(await host.evaluate('!switching&&keyFor("Tab")==="Tab"'),true)
  await friend.click('#tipOff')
  await both('room.ready[1]')
  await host.click('#roomSettings')
  await host.click('[data-time="60"]')
  await host.click('[data-venue="2"]')
  await host.click('#done')
  await both('gameLength===60&&venue===2&&room.assets&&!room.ready.some(Boolean)')
  await friend.evaluate('room.link.send({type:"team",...teamInfo(),epoch:room.epoch-1,ready:true})')
  await host.click('#pips button:nth-child(5)')
  await friend.click('#pips button:nth-child(8)')
  await pair('#assign')
  await host.click('#pips button:nth-child(8)')
  await friend.click('#pips button:nth-child(5)')
  await pair('#assign')
  await both('lineup.join()==="4,7,7,4"&&document.querySelectorAll(".blackKit").length===2')
  await pause(300)
  await capture(friend,'room-lineup')
  await pair('#tipOff')
  await both('mode==="play"&&halfLength===30&&room.seq>2')
  await both('players.every(p=>!!p.blackKit===!!p.team)&&!roster.some(p=>p.blackKit)')
  await host.evaluate('setup(0)')
  await both('owner===human&&!tip')
  await friend.key('KeyQ','q')
  await both('activeSlots[1]===3&&activeSlots[0]===0')
  await capture(host,'room-play')
  console.log('PASS · original invite, host settings, ready reset, usernames, duplicate kits, custom guest switch key')
  async function result(a,b){
    await host.evaluate('secondHalf();human.score=human.points='+a+';cpu.score=cpu.points='+b+';clock=.05')
    await both('mode==="end"&&human.score==='+a+'&&cpu.score==='+b)
  }
  await result(6,4)
  await both('seriesGames()===1&&room.wins.join()==="1,0"&&!$("#editTeams").hidden')
  assert.equal(await friend.evaluate('seriesRecord()'),'0W · 1L · 0D')
  assert.equal(await host.evaluate('seriesRecord()'),'1W · 0L · 0D')
  assert.equal(await host.evaluate('$("#rivalLabel").textContent'),'A & B <3')
  await both('$("#matchMvp small").textContent==="Match MVP · Sky Hook"')
  await pause(350)
  await capture(host,'room-win')
  await capture(friend,'room-loss')
  await friend.click('#editTeams')
  await friend.evaluate('$("#roomName").select()')
  await friend.send('Input.insertText',{text:'River'})
  await friend.key('Enter','Enter')
  await until(host,'room.names[1]==="River"&&$("#rivalLabel").textContent==="A & B <3"')
  await friend.click('#pips button:nth-child(6)')
  await friend.click('#assign')
  await until(host,'room.friendPicking&&lineup[1]===5')
  await friend.click('#back')
  await both('mode==="end"&&lineup[1]===7&&!room.friendPicking&&seriesGames()===1')
  await host.click('#resume')
  await friend.click('#editTeams')
  await friend.click('#pips button:nth-child(3)')
  await friend.click('#assign')
  await friend.click('#pips button:nth-child(10)')
  await friend.click('#tipOff')
  await both('mode==="play"&&players.map(p=>p.frame).join()==="4,2,7,9"&&players.every(p=>!p.blackKit)')
  await result(2,5)
  await both('seriesGames()===2&&room.wins.join()==="1,1"')
  assert.equal(await host.evaluate('$("#break h2").textContent'),'River wins')
  await host.click('#editTeams')
  await host.click('#lineupTactics')
  assert.equal(await host.evaluate('$("#tacticPanel [data-play=cut]").getAttribute("aria-pressed")'),'true')
  await host.click('#done')
  await host.click('#roomSettings')
  await host.click('[data-size="1"]')
  await host.click('#done')
  await both('!doubles&&room.assets&&players.length===4')
  assert.equal(await host.evaluate('$("#lineupTactics").hidden'),true)
  await until(friend,'mode==="end"&&$("#matchType").textContent.startsWith("2v2")')
  await host.click('#pips button:nth-child(3)')
  await host.click('#tipOff')
  await friend.click('#resume')
  await both('mode==="play"&&players.length===2&&human.frame===cpu.frame&&cpu.blackKit&&!human.blackKit')
  await result(3,3)
  await both('seriesRecord()==="1W · 1L · 1D"&&seriesGames()===3')
  await pair('#editTeams')
  await host.evaluate('(()=>{const random=Math.random;Math.random=()=>lineup[2]/roster.length;$("#shuffle").click();Math.random=random})()')
  await host.click('#roomSettings')
  await host.click('[data-size="2"]')
  await host.click('#done')
  await both('doubles&&room.assets&&lineup[0]!==lineup[2]&&!$("#lineupTactics").hidden')
  await host.click('[data-slot="0"]')
  await friend.click('[data-slot="1"]')
  await pair('#pips button:last-child')
  await pair('#tipOff')
  await both('mode==="play"&&players.length===4&&seriesGames()===3')
  await both('human.power==="Ghost"&&cpu.power==="Ghost"&&human.dribble===99&&cpu.dribble===99')
  await both('human.kit==="#10131c"&&!human.blackKit&&cpu.blackKit&&cpu.kit==="#ed782e"')
  await host.evaluate('setup(1);cpu.charge=10;cpu.x=1020;cpu.hold=.5')
  await friend.key('KeyZ','z')
  await both('ghosting(cpu)&&cpu.uses===1&&owner===cpu')
  await host.click('#pause')
  await both('mode==="pause"')
  await host.click('#quit')
  await until(friend,'!!$("#roomError")')
  await friend.click('#returnCourt')
  await both('!online&&!room&&mode==="home"&&!$("#roomName").value&&venue===0')
  assert.equal(await host.evaluate('doubles'),false)
  assert.equal(await friend.evaluate('switching&&keyFor("Tab")==="Q"'),true)
  await host.click('#friend')
  await until(host,'room&&seriesGames()===0&&!room.names.some(Boolean)')
  await host.click('#back')
  console.log('PASS · independent redraft, cancel, unchanged side, 2v2 → 1v1 → 2v2, win/loss/draw and room reset')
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
  if(!series)await play(2)
  assert.deepEqual(host.errors,[])
  assert.deepEqual(friend.errors,[])
  console.log('PASS · '+(live?'GitHub Pages':'local')+' · two Chrome profiles, '+(local?'offline':'public')+' signaling and WebRTC')
}
test().catch(async error=>{
  console.error(error)
  for(const b of [host,friend])console.error(await b.evaluate(state).catch(()=>null),b.errors)
  process.exitCode=1
}).finally(()=>Promise.all([host.close(),friend.close()]))
