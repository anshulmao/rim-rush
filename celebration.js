'use strict'

// Match highlights are shared by result badges and the medal ceremony.
const medalTypes={
  win:['Winner','star','#ffcb42'],
  cup:['Champion','trophy','#ffda60'],
  scorer:['Top scorer','ball','#ffc06a'],
  threes:['Sharpshooter','three','#52eaff','three',3],
  dunks:['High flyer','dunk','#ff8d52','dunk',3],
  steals:['Pickpocket','steal','#7ff5cf','steal',2],
  blocks:['Rim guard','shield','#9da1ff','block',3],
  assists:['Playmaker','pass','#fd93ce','assist',2],
  rebounds:['Glass cleaner','rebound','#b5ee64','rebound',1]
}
const medalStore='rimrush.medals.v1'
const medalGoals={
  win:'Win a match',cup:'Win the Rooftop Cup',scorer:'Lead your team in points',
  threes:'Hit three-pointers',dunks:'Finish dunks',steals:'Steal the ball',
  blocks:'Block shots',assists:'Set up a basket',rebounds:'Grab rebounds'
}
let medalCounts={},lastWinners=null,prizes=[]
try{
  const saved=JSON.parse(localStorage.getItem(medalStore))
  for(const key of Object.keys(medalTypes)){
    if(Number.isSafeInteger(saved?.[key])&&saved[key]>0)medalCounts[key]=saved[key]
  }
}catch{}

function matchHighlights(){
  const squad=players.filter(p=>p.team===localTeam)
  const leader=squad.reduce((a,b)=>a.points>=b.points?a:b)
  const highlights=[]
  for(const [key,[,,,unit,weight]] of Object.entries(medalTypes)){
    if(!unit)continue
    const n=squad.reduce((sum,p)=>sum+p[key],0)
    if(n)highlights.push({key,detail:n+' '+unit+(n===1?'':'s'),value:n*weight})
  }
  if(leader.points)highlights.push({key:'scorer',detail:leader.name+' · '+leader.points+' pts',value:leader.points*.45})
  highlights.sort((a,b)=>b.value-a.value)
  return highlights
}
function renderMatchHighlights(){
  const highlights=matchHighlights().slice(0,3)
  $('#roundBadges').hidden=!highlights.length
  $('#roundBadges').innerHTML=highlights.map(({key,detail})=>{
    const [name,symbol,color]=medalTypes[key]
    return '<span class="statBadge" style="--enamel:'+color+'">'+icon(symbol)+
      '<span><strong>'+name+'</strong><small>'+detail+'</small></span></span>'
  }).join('')
}
function awardMedals(champion){
  if(lastWinners===players)return
  lastWinners=players
  const margin=players[localTeam].score-players[1-localTeam].score
  prizes=[champion?{key:'cup',detail:'3 straight wins'}:{key:'win',detail:'Won by '+margin},...matchHighlights().slice(0,2)]
  for(const {key} of prizes)medalCounts[key]=(medalCounts[key]||0)+1
  try{localStorage.setItem(medalStore,JSON.stringify(medalCounts))}catch{}
}
function medalBadge(key,detail,collection=false){
  const [name,symbol,color]=medalTypes[key]
  const earned=medalCounts[key]||0
  const result=collection?'<b>'+(earned?earned+' earned':'Locked')+'</b>':''
  return '<span class="award'+(earned?'':' locked')+'" style="--enamel:'+color+'">'+
    '<i aria-hidden="true">'+icon(symbol)+'</i><strong>'+name+'</strong><small>'+detail+'</small>'+result+'</span>'
}
function medalCase(){
  const types=Object.keys(medalTypes)
  return '<h3>Medal case · '+types.filter(key=>medalCounts[key]).length+' / '+types.length+'</h3>'+
    '<div class="collection">'+types.map(key=>medalBadge(key,medalGoals[key],true)).join('')+
    '</div><p>Win a standalone match or the Rooftop Cup to collect gold and up to two performance medals. This browser keeps your collection.</p>'
}

let victoryStart=0,lastCelebration=0,confetti=[]
let ceremonyTeam=0,ceremonyTrophy=true
function victoryChime(){
  const match=players
  for(const [i,note] of [523,659,784,1047].entries()){
    setTimeout(()=>{
      if(mode==='end'&&players===match)beep(note,i===3?.5:.21,note*1.012,.063)
    },i*98)
  }
}
function startVictory(champion,team=localTeam,trophy=true,collect=true){
  const doubles=players.length===4
  ceremonyTeam=team;ceremonyTrophy=trophy
  if(collect&&trophy){
    awardMedals(champion)
    $('#honors').innerHTML=prizes.map(m=>medalBadge(m.key,m.detail)).join('')
  }else $('#honors').innerHTML=''
  $('#medal').hidden=!trophy
  $('#podiumLabel').hidden=trophy
  $('#podiumLabel').textContent=doubles?'Round winners':'Round winner'
  $('#ceremony').classList.toggle('solo',!doubles)
  $('#break').classList.toggle('champion',!!champion)
  victoryStart=performance.now()
  lastCelebration=-100
  confetti=Array.from({length:115},(_,i)=>{
    const edge=i%2,burst=i<66
    return {
      x:burst?edge*width:Math.random()*width,
      y:burst?635:Math.random()*760-200,
      vx:burst?(1-2*edge)*(145+Math.random()*635):0,
      vy:burst?-660-Math.random()*510:86+Math.random()*80,
      wobble:Math.random()*6.28,burst,
      color:['#ffe251','#fe8542','#63e8ff','#ff6389','#fcf9ba','#ad8fff'][i%6]
    }
  })
  paintVictory(reduceMotion?3:0)
}
// Painted in a separate layer so game actors and their final poses are never mutated.
function winnerPose(player,x,y,dir,scale,t,medalTime){
  const p={...player,dir,plant:.34,stride:0}
  const award=clamp((t-medalTime)/.55,0,1)
  const cheer=reduceMotion?1:clamp((t-2.05)/.35,0,1)
  const wave=cheer*(Math.sin(t*6)*.5+.5)
  const hop=cheer*Math.max(0,Math.sin(t*5.5))**2
  c.save()
  c.translate(x,y)
  c.scale(dir*scale,scale)
  oval(0,1,49-hop*9,6,'#50203d77')
  c.translate(0,-11*hop)
  legs(p,{run:0,stride:0,flight:0,hip:0,stepThru:0,slam:0})
  glove(p,46,-60-12*wave,-.49,false)
  jersey(p,0)
  if(award>0&&ceremonyTrophy){
    c.save()
    c.globalAlpha=clamp(award*4,0,1)
    c.translate(0,-80*(1-award)**2)
    path(ink,10,-21,-89,0,-64,20,-89)
    path('#e43048',7,-21,-89,0,-64,20,-89)
    path('#fff2a8',2,-21,-89,0,-64,20,-89)
    oval(0,-60,12,12,'#ef8a00',ink,2.8)
    oval(0,-62,9,9,'#ffce26','#fff8c5',2.5)
    path('#ad4400',0,0,-69,2,-64,8,-64,4,-60,5,-55,0,-58,-5,-55,-4,-60,-8,-64,-2,-64)
    if(award>.8&&award<1){
      const glint=Math.sin((award-.8)*Math.PI/.2)*10
      path('#fffbe4',2,0,-64-glint,0,-64+glint)
      path('#fffbe4',2,-glint,-64,glint,-64)
    }
    c.restore()
  }
  c.save()
  c.translate(0,-135+2*wave)
  c.rotate(-.075+.13*wave)
  head(p,0,0,p.style==='bolt'?117:121)
  c.restore()
  glove(p,-46-18*cheer+4*wave,-63-42*cheer-33*wave,-2.07+.43*wave,false)
  c.restore()
}

function plinth(x,y,w,label,center=false){
  const h=444-y
  c.save()
  c.translate(x,y)
  const trim=gradient(0,h,'#fff290','#ffa413','#c9530c')
  const body=gradient(4,h,'#433463','#201a3b','#131329')
  path(ink,0,-4,0,7,-10,w-7,-10,w+4,0,w+4,h+4,-4,h+4)
  path('#ffe885',0,0,0,8,-7,w-8,-7,w,0)
  rect(0,0,w,h,center?trim:body)
  rect(0,0,w,6,center?'#fffbc0':'#ffbf33')
  rect(0,6,w,3,'#a13f20')
  rect(0,9,6,h-9,'#ffffff28')
  rect(w-7,9,7,h-9,'#170d2d55')
  rect(0,h-9,w,4,'#ffb729')
  if(center){
    path('#802d28',0,10,17,w-10,17,w-10,h-42,w/2,h-15,10,h-42)
    path(body,0,13,21,w-13,21,w-13,h-46,w/2,h-19,13,h-46)
    for(const sign of [-1,1]){
      c.save()
      c.translate(w/2,h/2+10);c.scale(sign,1)
      path('#ffca3a',2,11,36,30,24,39,7,41,-13)
      for(let i=0;i<5;i++){
        c.save()
        c.translate(15+Math.sin(i*.36)*26,34-i*11)
        c.rotate(-.13-i*.25)
        path('#ffdb5b',0,0,0,6,-5,20,-5,13,0)
        path('#ffb529',0,0,0,0,-7,5,-15,6,-6)
        c.restore()
      }
      c.restore()
    }
    word('1',w/2,h/2,88,gradient(38,h-36,'#fff9cb','#ffca35','#ff7300'),5)
  }else{
    rect(w/2-56,h/2+16,112,2,'#ffffff22')
    word(label.toUpperCase(),w/2,h/2-2,30,white,3,'center',true)
  }
  c.restore()
}
function drawPodium(t){
  const layer=$('#podium')
  c=layer.getContext('2d')
  c.save()
  try{
    c.clearRect(0,0,layer.width,layer.height)
    c.scale(layer.width/550,layer.height/500)
    c.lineCap=c.lineJoin='round'
    const squad=players.filter(p=>p.team===ceremonyTeam)
    // The host may change the next game's size while these results are open.
    const doubles=squad.length===2
    const center=doubles?270:355
    const baseWidth=doubles?496:432
    oval(22+baseWidth/2,450,baseWidth*.54,19,'#100c2ba8')
    rect(22,440,baseWidth,14,ink)
    rect(26,444,baseWidth-8,4,'#ffdc64')
    plinth(30,360,doubles?183:256,squad[0].name)
    if(doubles)plinth(327,360,183,squad[1].name)
    plinth(center-(doubles?70:90),266,doubles?140:180,'',true)
    winnerPose(squad[0],doubles?118:151,357,1,doubles?1.23:1.5,t,.35)
    if(doubles)winnerPose(squad[1],422,357,-1,1.23,t,.95)
  }finally{
    c.restore()
    c=display
  }
}
function paintVictory(t){
  drawPodium(t)
  const ctx=$('#confetti').getContext('2d')
  ctx.clearRect(0,0,width,canvas.height)
  if(t<1.8)return
  t-=1.8
  for(const p of confetti){
    const a=t*5+p.wobble
    const x=p.x+p.vx*t+Math.sin(a*.73)*25
    const y=p.y+p.vy*t+(p.burst?485:0)*t*t
    if(y< -20||y>760||x<0||x>width)continue
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(a)
    ctx.fillStyle=p.color
    ctx.fillRect(-6,-4,14,8*Math.cos(a*1.65))
    ctx.restore()
  }
}
function animateVictory(now){
  if(reduceMotion||!confetti.length||now-lastCelebration<33)return
  lastCelebration=now
  const t=(now-victoryStart)/1000
  if(t>=7.8){
    confetti=[]
    paintVictory(3)
  }else paintVictory(t)
}
