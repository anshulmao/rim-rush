// Play both sides with the built-in AI. Paired seeds and identical rosters
// isolate difficulty from seeding and the extra time in an actual cup final.
const fs=require('node:fs')
const source=['game.js','powers.js','ai.js'].map(file=>fs.readFileSync(file,'utf8')).join('\n')
eval(source+'\nfunction finishMatch(){mode="end"}\n;('+benchmark.toString()+')()')
function benchmark(){
  const rounds=Number(process.argv[2]||12)
  const stats=[]
  let swipes=0
  const attempt=steal
  steal=p=>{
    const started=attempt(p)
    if(started&&p.team===1)swipes++
    return started
  }
  for(const two of [false,true]){
    doubles=two
    for(const level of [1,2,3,4,5,6]){
      let wins=0,margin=0,dunks=0,shots=0,steals=0,blocks=0
      let passes=0,touches=0,leadTime=0
      swipes=0
      for(let i=0;i<rounds;i++){
        let seed=i+1700
        Math.random=()=>(seed=seed*16807%2147483647)/2147483647
        const options=roster.map(p=>p.frame)
        lineup=[0,1,2,3].map(()=>options.splice(Math.floor(Math.random()*options.length),1)[0])
        cup=null;quickLevel=level
        mode='play';init();toss()
        userIntent=()=>ai(human,step)
        let dunk=null,shot=null,lastPass=null
        for(let n=0;n<18000;n++){
          if(mode==='end')break
          if(n===17999)throw Error('Unfinished match')
          if(tip>.26&&grounded(human))jump(human)
          autoSuper(0)
          tick(step)
          if(ball?.to&&ball.p.team===1&&ball!==lastPass){lastPass=ball;passes++}
          if(two&&owner?.team===1&&!resetTime&&!interval){
            touches++
            if(owner.dribble>=mate(owner).dribble)leadTime++
          }
          if(owner?.team===1&&owner.slam&&dunk!==owner.slam){
            dunk=owner.slam;if(!dunk.special)dunks++
          }
          if(ball?.live&&ball.p.team===1&&ball!==shot){shot=ball;if(!ball.special)shots++}
        }
        if(cpu.score>human.score)wins++
        margin+=cpu.score-human.score
        for(const p of players.filter(p=>p.team===1)){steals+=p.steals;blocks+=p.blocks}
      }
      stats.push({two,level:quickLevels[level],wins,rounds,avgMargin:(margin/rounds).toFixed(2),
        dunks,shots,steals,blocks,swipes,passesPerGame:(passes/rounds).toFixed(1),
        bestHandleTime:touches?Math.round(100*leadTime/touches)+'%':'—'})
    }
  }
  console.table(stats)
}
