// Seeded live-play traces. Mix movement, passing calls, defense and shots.
const source=['game.js','powers.js','ai.js'].map(f=>require('node:fs').readFileSync(f,'utf8')).join('\n')
const assert=require('node:assert/strict')
eval(source+'\n;('+simulation.toString()+')()')
function simulation(){
  let seed=333
  Math.random=()=> (seed=seed*16807%2147483647)/2147483647
  let passes=0,lobs=0,complete=0,intercepts=0,open=0,offense=0
  let overlap=0,triple=0,seen=0,worst=0,under=0,full=0,twoPts=0,threePts=0
  const count=Number(process.argv[2])||48
  for(let round=0;round<count;round++){
    doubles=round%4!==3
    const ids=roster.map(p=>p.frame)
    lineup=[0,1,2,3].map(()=>ids.splice(Math.floor(Math.random()*ids.length),1)[0])
    mode='play';init();toss()
    let end=-1,prev,lastPass
    for(let n=0;n<15000;n++){
      if(half===2&&!clock&&!ball?.live&&!owner?.slam&&!owner?.launch&&!ball?.solar&&!resetTime){end=n;break}
      if(tip>0&&tip<.1&&grounded(human))control('Space')
      if(!tip&&!resetTime&&n%19===0){
        keys.clear()
        const rand=Math.random()
        if(owner===human){
          if(doubles&&rand<.24){
            if(rand<.12)control('KeyW')
            control('KeyK')
          }else if(rand<.34)control('KeyZ')
          else if(!grounded(human)&&human.v>-225)control('KeyL')
          else if(rand<.5||distance(human)<150)control('Space')
          else{
            if(rand>.97)control('KeyS')
            if(rand>.94)control('KeyW')
            control((rand>.88)===(human.side===1)?'KeyA':'KeyD')
          }
        }else if(owner?.team===0){
          if(rand<.18)control('KeyK')
          else if(rand<.39)control('KeyL')
          else control(owner.x<human.x?'KeyD':'KeyA')
        }else{
          const dx=(owner||ball).x-human.x
          if(Math.abs(dx)>125)control(dx<0?'KeyA':'KeyD')
          if(rand<.65)control('ShiftLeft')
          if(rand<.35)control('KeyK')
          if(rand>.78)control('Space')
          if(rand>.55)control('KeyL')
        }
      }

      tick(step)
      assert(!!owner!==!!ball,'exclusive possession')
      assert(human.uses>=0&&cpu.uses>=0,'super limit')
      assert(human.side===(half===1?1:-1)&&cpu.side===-human.side,'court switch')
      if(ball)assert(Number.isFinite(ball.x)&&Number.isFinite(ball.y),'ball')
      for(const p of players)assert(Number.isFinite(p.x)&&Number.isFinite(p.y),'players')
      if(tip||resetTime||interval)continue
      if(ball?.to&&ball!==lastPass){lastPass=ball;passes++;if(ball.lob)lobs++}
      if(lastPass&&owner){if(owner===lastPass.to)complete++;else intercepts++;lastPass=null}
      if(ball?.live&&ball!==prev){prev=ball;if(ball.points===2)twoPts++;else threePts++}
      if(doubles&&owner===human&&human.hold>.38){
        offense++
        if(passingOption(human,mate(human)).open)open++
      }
      if(doubles&&n%4===0){
        const crowd=players.map(p=>players.filter(q=>q!==p&&gap(p,q)<80&&Math.abs(p.y-q.y)<80).length)
        if(Math.max(...crowd)>0)overlap++
        if(Math.max(...crowd)>1)triple++
        if(gap(human,mate(human))<80)under++
        seen++
      }
      if(ball&&!ball.live&&!ball.to&&!resetTime)worst=Math.max(worst,ball.age)
    }
    assert(end>=0,'round '+round+' timed out')
    full++

  }
  assert(worst<4,'loose ball unrecovered')
  if(count>=48){
    assert(open/offense>.45,'passing lanes are too congested')
    assert(under/seen<.17,'teammates overlap too often')
    assert(triple/seen<.05,'three-player pileups')
    assert(complete&&intercepts&&lobs,'passing scenarios not exercised')
  }
  const pct=n=>Math.round(n/seen*1000)/10
  console.log({full,passes,lobs,complete,intercepts,openPct:Math.round(open/offense*100),overlapPct:pct(overlap),triplePct:pct(triple),humanAllyPct:pct(under),maxLoose:worst,twoPts,threePts})
}
