// Repeatable checks of team spacing using the same fixed-step game as the browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const source=['game.js','powers.js','ai.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
vm.runInNewContext(source+'\n('+simulation.toString()+')()', {assert,console})
function simulation(){
  let seed=23241
  Math.random=()=> (seed=seed*16807%2147483647)/2147483647
  doubles=true
  mode='play'
  practice=true
  for(const drive of ['idle','forward','back','cut','dribble']){
    let open=0,crowded=0,together=0,seen=0,triple=0,clear=0,last=0,closed=0
    for(let id=0;id<roster.length;id++){
      lineup=[0,1,2,3].map(n=>(id+n)%roster.length)
      init()
      if(drive==='forward')control('KeyD')
      if(drive==='back')control('KeyA')
      for(let n=0;n<1200;n++){
        if(drive==='cut'&&n%216===0){
          keys.clear()
          const code=n%432?'KeyA':'KeyD'
          control(code);control(code)
        }
        if(drive==='dribble'&&n%225===0){
          keys.clear()
          const code=n%450?'KeyA':'KeyD'
          control('KeyW');control(code)
        }
        tick(step)
        if(n<120)continue
        const ally=mate(human)
        const info=passingOption(human,ally)
        if(info.open)open++
        if(info.open&&!info.lane)clear++
        if(gap(ally,human)<130)together++
        if(info.open)last=0
        else closed=Math.max(closed,++last)
        const counts=players.map(p=>players.filter(q=>q!==p&&gap(p,q)<84).length)
        if(Math.max(...counts)>0)crowded++
        if(Math.max(...counts)>1)triple++
        seen++
      }
      last=0
    }
    const pct=x=>Math.round(x*100/seen)
    assert(triple/seen<.045,drive+' sustained crowding around a player')
    assert(together/seen<.18,drive+' receiver stayed too close')
    assert(open/seen>.50,drive+' receiver failed to find space')
    assert(closed*step<2.5,drive+' closed for too long')
    console.log(drive,{open:pct(open),clear:pct(clear),crowded:pct(crowded),triple:pct(triple),together:pct(together),maxClosed:Math.round(closed*step*10)/10})
  }
  // Sprint from midcourt and verify that the trailing player follows
  // into useful passing range in both directions without crowding the drive.
  seed=32
  let breaks=0
  for(let id=0;id<roster.length;id++)for(const period of [1,2]){
    lineup=[0,1,2,3].map(n=>(id+n)%roster.length)
    init()
    // Mirror the entire midcourt formation, including the trailing players.
    if(period===2){half=2;setup(0)}
    human.x=mid-68*human.side
    cpu.x=mid+68*human.side
    const code=human.side===1?'KeyD':'KeyA'
    control(code);control(code)
    const ally=mate(human)
    let open=false
    for(let n=0;n<270;n++){
      tick(step)
      assert(gap(ally,human)>200,'crowded a fast break')
      if(n>120&&passingOption(human,ally).open&&distance(ally)<745)open=true
    }
    assert(open,ally.name+' stayed in the backcourt')
    breaks++
  }
  console.log(breaks+' fast breaks, both halves')
  practice=false
  for(const period of [1,2])for(const offense of [0,1]){
    const distances=[]
    for(const tactic of ['full','half','back']){
      defense[1-offense]=tactic
      init();half=period;setup(offense,true)
      const passer=owner,defender=offense===0?cpu:mate(human)
      assert.equal(distance(passer),width-2*hoop,'restart below basket')
      for(let n=0;n<46;n++)tick(step)
      distances.push(gap(defender,passer))
    }
    assert(distances[0]<distances[1]&&distances[1]<distances[2],'defense did not adjust to tactic')
  }
  console.log('Both teams pressed at three distinct depths in both halves')
}
