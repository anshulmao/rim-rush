// Round robin on even difficulty, with identical starting seeds and lineups
// in a second game with signatures disabled on both teams.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const source=['game.js','powers.js','ai.js'].map(file=>fs.readFileSync(file,'utf8')).join('\n')
eval(source+'\nfunction finishMatch(){mode="end"}\n;('+benchmark.toString()+')()')
function benchmark(){
  const sets=Number(process.argv[2]||2), rosterSize=roster.length
  const cast=activate
  let casts,seed,games=0
  Math.random=()=>(seed=seed*16807%2147483647)/2147483647
  userIntent=()=>ai(human,step)
  activate=p=>{
    const valid=cast(p)
    if(valid)casts[p.slot]++
    return valid
  }
  for(const two of [false,true]){
    doubles=two
    const totals=roster.map(p=>({name:p.name,appearances:0,wins:0,margin:0,without:0,eligible:0,casts:0}))
    for(let set=0;set<sets;set++)for(let a=0;a<rosterSize;a++)for(let b=0;b<rosterSize;b++){
      if(a===b)continue
      const start=3087+set*2000+a*rosterSize+b
      const pool=roster.map(p=>p.frame).filter(n=>n!==a&&n!==b)
      seed=start*871
      const draw=()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]
      lineup=[a,b,draw(),draw()]
      for(const enabled of [false,true]){
        games++
        seed=start;mode='play';init();toss()
        if(!enabled)human.uses=cpu.uses=0
        casts=[0,0,0,0]
        for(let n=0;n<17000&&mode==='play';n++){
          if(tip>.26&&grounded(human))jump(human)
          autoSuper(0);tick(step)
        }
        assert.equal(mode,'end')
        for(const leader of [human,cpu]){
          const uses=casts[leader.slot]+casts[leader.slot+2]
          assert.equal(uses+leader.uses,enabled?superLimit:0)
          assert(leader.charge<=chargeMax&&leader.charge>=0)
        }
        for(const p of players){
          const t=totals[p.frame],m=captain(p),diff=m.score-players[1-p.team].score
          if(!enabled){t.without+=diff;continue}
          t.appearances++
          t.margin+=diff;t.wins+=diff>0?1:diff===0?.5:0
          if(m.uses<superLimit||superReady(m))t.eligible++
          t.casts+=casts[p.slot]
        }
      }
    }
    console.log(two?'2v2':'1v1')
    console.table(totals.map(t=>{
      const avg=value=>(value/t.appearances).toFixed(2)
      return {name:t.name,games:t.appearances,winPct:Math.round(100*t.wins/t.appearances),margin:avg(t.margin),
        noPowers:avg(t.without),delta:avg(t.margin-t.without),teamFull:avg(t.eligible),casts:avg(t.casts)}
    }))
  }
  console.log('Completed '+games+' games')
}
