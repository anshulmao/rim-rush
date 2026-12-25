'use strict'
const canvas=document.querySelector('#stage > canvas')
const display=canvas.getContext('2d',{alpha:false})
let c=display
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches
// The guide draws the very same poses with a separate clock and possession.
const courtView={
  get owner(){return owner},get ball(){return ball},
  get elapsed(){return elapsed},get tip(){return tip},get doubles(){return doubles}
}
const ink='#100e24',white='#fff9eb'
const venues=[
  {name:'Rooftop Arena',file:'assets/stands.webp',accent:'#ffae39',key:'#b73939a6',floor:['#ffc46e','#fda446','#e97838','#a43e42']},
  {name:'Pacific Pier',file:'assets/pier.webp',accent:'#61f9fa',key:'#087688d4',floor:['#ffe1a0','#f0b976','#df9061','#c9664d']},
  {name:'Neon Dome',file:'assets/dome.webp',accent:'#ec79ff',key:'#44208ace',floor:['#748dea','#3858a3','#253674','#151e54']}
]
let venue=0
const backgrounds=venues.map(()=>new Image())
const spriteSheet=new Image()
const headColumns=6
const spriteUrl='assets/roster.webp?v=6'
const faceoff=new Image()
const hasArt=img=>img.complete&&img.naturalWidth>0
function requestArt(img,src){
  if(!img.src||img.complete&&!img.naturalWidth){
    img.decoding='async'
    img.src=src
  }
  return img
}
function courtPreview(index){
  return 'var(--'+venues[index].file.split('/').pop().split('.')[0]+'-small)'
}
function applyScene(index){
  if(index!==venue)return
  const scene=hasArt(backgrounds[index])?'url("'+venues[index].file+'")':courtPreview(index)
  document.documentElement.style.setProperty('--scene',scene)
}
function requestCourt(index){
  return requestArt(backgrounds[index],venues[index].file)
}
function prepareArt(index){
  const sheet=requestArt(spriteSheet,spriteUrl)
  return Promise.all([requestCourt(index).decode(),sheet.decode()])
}
const courtReady=()=>hasArt(spriteSheet)&&hasArt(backgrounds[venue])
// CSS contains the immediate previews, then each full image replaces its own preview.
backgrounds.forEach((img,i)=>img.addEventListener('load',()=>applyScene(i)))
faceoff.onload=()=>document.documentElement.style.setProperty('--faceoff','url("assets/faceoff.webp")')
requestCourt(0)
requestArt(faceoff,'assets/faceoff.webp')
requestArt(spriteSheet,spriteUrl)
function head(p,x,y,size,ctx=c){
  if(!hasArt(spriteSheet))return
  const cell=spriteSheet.naturalWidth/headColumns
  ctx.drawImage(spriteSheet,p.frame%headColumns*cell+2,Math.floor(p.frame/headColumns)*cell+2,
    cell-4,cell-4,x-size/2,y-size/2,size,size)
}
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function oval(x,y,w,h,color,s,line=3){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2)
  if(color){c.fillStyle=color;c.fill()}
  if(s){c.strokeStyle=s;c.lineWidth=line;c.stroke()}
}
function path(color,line,...pts){
  c.beginPath()
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  if(line){c.strokeStyle=color;c.lineWidth=line;c.stroke()}
  else{c.fillStyle=color;c.fill()}
}
function word(str,x,y,size,color=white,outline=0,align='center',italic=false){
  c.font=(italic?'italic ':'')+size+'px Impact,"Arial Black",sans-serif'
  c.textAlign=align;c.textBaseline='middle'
  if(outline){c.lineWidth=outline;c.strokeStyle=ink;c.strokeText(str,x,y)}
  c.fillStyle=color;c.fillText(str,x,y)
}
function gradient(y1,y2,...colors){
  const paint=c.createLinearGradient(0,y1,0,y2)
  colors.forEach((color,i)=>paint.addColorStop(i/(colors.length-1),color))
  return paint
}
// Rasterize the still court once. Only the crowd lights, flags, water and nets move.
const courtLayer=document.createElement('canvas')
courtLayer.width=width;courtLayer.height=canvas.height
let renderedVenue=-1
function court(){
  if(renderedVenue!==venue&&hasArt(backgrounds[venue])){
    c=courtLayer.getContext('2d',{alpha:false})
    try{
      c.lineJoin=c.lineCap='round'
      paintCourt()
      renderedVenue=venue
    }finally{c=display}
  }
  c.drawImage(courtLayer,0,0)
  // Lights and tiny waving flags are drawn independently of the fixed fence.
  for(let i=0;i<37;i++){
    const x=(i*351)%width,y=430+i*31%70
    const a=Math.max(0,Math.sin(elapsed*(resetTime?6:2.4)+i*13))**54
    if(a>.02){
      c.globalAlpha=a
      oval(x,y,9,9,'#b5eeff55')
      path(white,2,x-6,y,x+6,y);path(white,2,x,y-8,x,y+8)
    }
  }
  c.globalAlpha=1
  for(const i of (venue===0?[290,617,889,1248]:[])){
    const tilt=Math.sin(i+elapsed*4)*(resetTime?19:7)
    const x=i+tilt,y=441-Math.abs(tilt)
    path(ink,4,i,476,x,y)
    path(i%2?colors[0]:colors[1],0,x,y,x+35,y+11+tilt*.45,x+4,y+19)
  }
  if(venue===1){
    for(let i=0;i<18;i++){
      const x=260+(i*197+elapsed*24)%900,y=370+i*19%52
      c.globalAlpha=.5+.48*Math.sin(elapsed*3+i*37)
      rect(x,y,6+i%11,2,white)
    }
    c.globalAlpha=1
  }
  if(venue===2){
    for(const side of [-1,1]){
      const x=mid+side*(310+Math.sin(elapsed*.62)*190)
      path('#7adeff14',0,mid+side*600,72,x+95,527,x-95,527)
    }
    rect(0,524,width,5,'#55eaff')
  }
  for(const side of [1,-1]){
    c.save()
    c.translate(side===1?hoop:width-hoop,rim)
    c.scale(side,1)
    net(side,false)
    c.restore()
  }
}
function paintCourt(){
  const theme=venues[venue]
  c.drawImage(backgrounds[venue],0,0,width,venue?584:552)
  rect(0,362,width,184,gradient(362,546,'#15082700','#15082938','#100e2460'))
  rect(0,528,width,22,'#12102a')
  for(let i=0;i<11;i++){
    const x=93+136*i
    for(let j=-1;j<=1;j++){
      const x0=x+13*j
      path(i<5?'#51b5d8':i===5?white:'#ff9442',3,x0-5,544,x0+1,539,x0-5,534)
    }
  }
  rect(0,550,width,190,gradient(550,740,...theme.floor))
  for(let j=0;j<13;j++){
    const y=550+j*9+j*j*.55
    for(let i=-1;i<10;i++){
      const x=i*175+j*73%175
      rect(x,y,174,9+j*1.1,['#fff1bd33','#8a133116','#ffeeae19','#76193924'][(i+1+j*j)%4])
      rect(x,y,175,1,'#57233540')
    }
  }
  oval(mid,floor,137,54,theme.key,white,4)
  path(white,4,mid,550,mid,740)
  oval(mid,floor,80,34,ink,white,3)
  if(venue===1){
    oval(mid,floor-4,18,18,'#ffb851')
    for(let i=-2;i<=2;i++)path(theme.accent,5,mid+i*18-10,floor+10,mid+i*18,floor+6,mid+i*18+9,floor+10)
  }else if(venue===2){
    for(const dx of [-31,0,31])path(dx?theme.accent:'#54efff',6,mid+dx-10,floor+10,mid+dx,floor-11,mid+dx+10,floor+10)
  }else word('RR',mid-3,floor+3,46,theme.accent,0,'center',true)
  for(const side of [1,-1]){
    c.save()
    if(side<0){c.translate(width,0);c.scale(-1,1)}
    oval(hoop,floor,arc,110,null,white,4)
    path(theme.key,0,0,601,314,601,353,708,0,708)
    path(white,4,0,601,314,601,353,708,0,708)
    oval(334,floor,88,53,null,white,3)
    path(white,4,0,564,mid,564)
    oval(34,floor,56,12,'#3913317a')
    path(ink,28,24,floor-22,24,rim+19,78,rim-70)
    path('#525073',13,24,floor-22,24,rim+19,78,rim-70)
    rect(0,floor-169,53,165,ink)
    rect(0,floor-163,46,152,'#353461')
    rect(36,floor-163,8,152,'#6465a1')
    hoopArt()
    c.restore()
  }
}

function hoopArt(){
  c.translate(hoop,rim)
  path(ink,0,-88,-136,-44,-119,-44,25,-88,38)
  path('#d6f6ff',0,-83,-129,-49,-115,-49,21,-83,31)
  path('#7191bb',0,-78,-118,-54,-109,-54,15,-78,24)
  path(white,4,-69,0,-69,-51,-53,-48,-53,0)
  oval(0,0,rimRadius,7,null,ink,8)
  oval(0,0,rimRadius,7,null,'#e94417',4)
  path(ink,10,-50,0,-43,0)
}
// The rear cords are behind the ball. The front cords and front lip
// pass over it and stretch around the ball as it drops through.
function net(side,front,{ball}=courtView){
  const scoring=ball?.swish&&ball.p.side===-side
  const time=scoring?ball.age:0
  const since=ball?.rimHits&&ball.p.side===-side&&!reduceMotion?ball.age-ball.rimAt:1
  const impact=since<.22?Math.exp(-14*since)*Math.sin(since*61):0
  const wave=scoring?Math.exp(-4*time)*Math.sin(time*17):impact*.45
  const depth=scoring?ball.y-rim:0
  const mesh=(i,j)=>{
    const u=(i-3)/3
    const swell=scoring?Math.max(0,1-Math.abs(18*j-depth)/29):0
    const r=44-6*j+(swell*8+wave*3)*j/3
    return [u*r-3*j*wave, (front?6:0)*(1-u*u)+j*(17+4*wave)]
  }
  for(const color of front?['#20153388','#fff9eb']:['#b0c3ddac']){
    const w=color==='#20153388'?3.8:1.95
    for(let j=0;j<3;j++)for(let i=0;i<=6;i++){
      path(color,w,...mesh(i,j),...mesh(i,j+1))
      if(i<6)path(color,w,...mesh(i+(front?1:0),j),...mesh(i+(front?0:1),j+1))
    }
    path(color,w,...mesh(0,3),...mesh(6,3))
  }
  if(!front)return
  for(const [color,w,y] of [[ink,12,0],['#ff4a18',7,0],['#ffcf60',2,-2]]){
    c.beginPath();c.moveTo(-rimRadius,y);c.quadraticCurveTo(0,12+y+impact*4,rimRadius,y+impact*2)
    c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
}
function rimFront(side,view=courtView){
  c.save()
  c.translate(side===1?hoop:width-hoop,rim)
  c.scale(side,1)
  net(side,true,view)
  c.restore()
}
function drawBallAndRims(holder,sides){
  // A close scoop rises in front of the net, then drops between its cords.
  const rising=ball?.live&&!ball.rimHits&&!ball.bank&&ball.age<.4
  if(!rising)basketball(holder)
  for(const side of sides)rimFront(side)
  if(rising)basketball(holder)
}
const pulse=x=>Math.sin(Math.PI*clamp(x,0,1))
function fadeTrail(p,x,y,elapsed){
  const dir=p.move?.dir??p.side
  for(let i=0;i<6;i++){
    const len=85+35*Math.cos(i+elapsed*30),sy=y-25-i*23
    path(i%2?white:p.color,0,x-dir*13,sy-3,x-dir*len,sy,x-dir*13,sy+3)
  }
}
function shoe(x,y,tilt,kit,color){
  c.save()
  c.translate(x,y);c.rotate(tilt)
  path(ink,0,-14,-11,-8,-18,5,-16,13,-10,22,-8,26,-4,26,3,21,6,-11,6,-15,2)
  path(kit,0,-11,-10,-6,-14,5,-12,13,-7,20,-6,23,1,-11,1)
  path(color,4,-7,-9,-4,-5,10,-7)
  path(white,4,-10,1,19,1,22,-1)
  path(white,2,3,-11,8,-8)
  c.restore()
}

function limb(x,y,kx,ky,ex,ey,color,w){
  path(ink,w+6,x,y,kx,ky,ex,ey)
  path(color,w,x,y,kx,ky,ex,ey)
  path('#ffffff38',2.7,x-2,y-3,kx-2,ky-3)
}
// Short floating forearms keep the silhouette clear beside the oversized heads.
function glove(p,x,y,angle,open){
  c.save();c.translate(x,y);c.rotate(angle)
  path(ink,22,-20,0,0,0)
  path(p.skin,16,-20,0,0,0)
  path(ink,12,-12,-6,-12,6)
  path(white,8,-12,-6,-12,6)
  path(teamColor(p),4,-12,-7,-12,7)
  if(open){
    for(const w of [11,6])for(const [u,v] of [[12,-11],[17,-4],[16,4],[12,11],[1,14]]){
      path(w===11?ink:p.skin,w,1,v*.32,u,v)
    }
    oval(3,0,10,9,p.skin)
    path('#ffffff65',2,2,-5,9,-6)
  }else{
    oval(3,0,13,11,p.skin,ink,3)
    path(ink,3,-1,4,6,4,10,1)
    path('#ffffff65',3,-1,-6,5,-7)
  }
  c.restore()
}
function swipePoint(t){
  const u=clamp((t-.04)/.18,0,1)
  return [43+54*Math.sin(Math.PI*u),-111+76*u]
}
function swipeArc(p,t){
  const a=clamp((t-.04)/.18,0,1)
  for(let i=0;i<11;i++){
    const f=a-i*.055
    if(f<=0)break
    const pos=u=>swipePoint(.04+.18*u)
    c.globalAlpha=(1-i/11)*clamp((swipeTime-t)/.12,0,1)
    path(teamColor(p),13-i,...pos(f),...pos(Math.max(0,f-.058)))
    path(white,4,...pos(f),...pos(Math.max(0,f-.058)))
  }
  c.globalAlpha=1
}
function laneY(p){
  const offset=p.slot>1?-32:0
  return offset*clamp(1-(floor-p.y)/180,0,1)
}

// Build a pose around contact points. The same ball center drives the
// dribbling wrist and the renderer, including the low crossover bounce.
function pose(p,{owner,elapsed}=courtView){
  const {move}=p
  const fraction=move?move.t/move.duration:0
  const effort=pulse(fraction)
  const cross=move?.name==='ghost'?Math.abs(Math.sin(fraction*Math.PI*3)):move?.name==='cross'?effort:0
  const spin=move?.name==='spin'?fraction:0
  const stepThru=move?.name==='step'?effort:0
  const run=clamp(Math.abs(p.run)/345,0,1)
  const flight=clamp((floor-p.y)/75,0,1)
  const stride=Math.sin(p.stride), drive=Math.sign(p.run)*p.dir
  const feint=pulse(p.fake/.36)
  const fake=p.hesi?0:feint,hesi=p.hesi?feint:0
  const landing=pulse(p.landing/.15)
  const slam=p.slam?pulse(p.slam.t/p.slam.duration):0
  const fade=pulse(p.fade/.39)
  const follow=p.throwing?Math.min(1,p.throwing/.19):0
  const stretch=Math.max(flight,follow,fake,p.slam?1:0)
  const breathe=Math.sin(elapsed*4.8+p.slot)*2.5
  const bounce=run*(1-flight)*Math.abs(stride)*6
  const low=12*p.plant+10*pulse(p.reach/swipeTime)+11*cross+10*stepThru+10*landing
  const stagger=pulse(p.stunned/stunTime)
  const stumble=0
  const cover=p.coverPose*(1-stretch)
  const hip=low+cover*11+stagger*11+stumble*12+3*fake-10*hesi-bounce+breathe*(1-flight)
  const lean=cover*12-15*hesi-14*stagger+stumble*29+9*pulse(p.reach/swipeTime)+drive*run*10+stepThru*9-fade*23-11*pulse(p.evaded/.54)+p.posture*38
  const phase=Math.abs(Math.sin(p.bounce))
  const lift=Math.max(stretch,p.catchPose/.22)
  let bx=mix(55,63,lift)-22*fade
  let by=mix(-22-phase*56,-149,lift)
  if(cover){
    bx=mix(bx,-54,cover)
    by=mix(by,-22-phase*35,cover)
  }
  if(hesi){
    bx=mix(bx,43,hesi)
    by=mix(by,-101,hesi)
  }
  if(cross){
    bx=55*(1-2*cross)
    by=-23-35*Math.abs(bx/55)
  }
  if(spin){
    bx=60*Math.cos(spin*Math.PI*2)
    by=-39-30*Math.abs(Math.sin(spin*Math.PI*2))
  }
  if(stepThru){
    bx=55-stepThru*15;by=-56-stepThru*24
  }
  if(p===owner&&p.reach&&p.recover){
    const [x,y]=swipePoint(swipeTime-p.reach)
    const pull=clamp(p.reach/.15,0,1)
    bx=mix(bx,(x-14)*p.dir*p.swipeDir,pull)
    by=mix(by,Math.min(-25,y+hip+17),pull)
  }
  return {flight,hip,lean,bx,by,run,stride,spin,cross,stepThru,follow,slam,stretch,fade,effort,cover}
}
function legs(p,a){
  const {run,stride,flight,hip,stepThru,slam}=a
  const cycle=Math.cos(p.stride)
  for(const sign of [-1,1]){
    const lead=sign===1
    const legSwing=run*stride
    const toe=sign*(18+9*p.plant+legSwing*23+stepThru*15)
    const airX=lead?23+13*slam:-35-12*slam
    const footX=mix(toe,airX,flight)
    const lift=run*Math.max(0,sign*cycle)*17
    const footY=-6-mix(lift,lead?21+9*slam:9+11*slam,flight)
    const kneeX=footX*.58+11+(lead?14*flight:0)
    const kneeY=footY-22+hip*.35-(lead?11*flight:0)
    limb(sign*13,-42+hip,kneeX,kneeY,footX,footY-7,p.skin,15)
    path(white,14,footX,footY-7,mix(footX,kneeX,.5),mix(footY-7,kneeY,.5))
    shoe(footX,footY,lift*.022+(lead?-.29:.53)*flight,p.kit,p.color)
  }
}
function jersey(p,lean){
  c.save()
  c.transform(1,0,-lean/54,1,-40*lean/54,0)
  path(ink,0,-25,-90,-12,-102,15,-102,26,-90,23,-61,34,-32,7,-28,1,-38,-5,-28,-35,-33,-25,-62)
  path(p.kit,0,-21,-89,-9,-98,10,-98,22,-89,19,-60,29,-36,9,-33,1,-46,-8,-33,-30,-36,-20,-61)
  path('#0003',0,-21,-88,-10,-79,-13,-65,12,-60,-21,-58)
  path(p.blackKit?white:p.color,5,-22,-86,-18,-60,-25,-40)
  if(p.blackKit){
    path('#ff9d51',4,22,-86,18,-60,25,-40)
    path(white,3,-19,-90,-9,-82,9,-82,19,-90)
    path(white,3,-19,-56,19,-56)
  }
  path(white,3,-28,-40,-9,-37)
  path(white,3,10,-37,27,-40)
  path(ink,4,-20,-57,20,-57)
  path(white,2.5,-21,-58,19,-58)
  path(teamColor(p),4,-18,-90,-7,-84,9,-84,19,-90)
  c.scale(p.dir,1)
  word(p.number,3*p.dir,-70,23,white,2)
  c.restore()
}
function player(p,a,{owner,elapsed,tip}=courtView){
  const {x,dir,skin,color}=p,y=p.y+laneY(p)
  const {flight,lean,hip,bx,by,run,stride,spin,cross,follow,slam,stretch,fade,cover}=a
  if(p.move||p.slam?.special||p.launch)fadeTrail(p,x,y,elapsed)
  c.save();c.translate(x,y);c.scale(dir,1)
  // Tall players stretch the same rig, so every pose and contact point still lines up.
  const tall=p.tall||1,wide=1+(tall-1)*.45
  c.scale(wide,tall)
  legs(p,a)
  c.translate(0,hip)
  const passOut=pulse(p.passPose/.26)
  const tipping=tip>0&&p===activePlayer(p.team)?flight:0
  const hands=Math.max(p.raised,tipping)
  const wave=p.call>0?.8+.2*Math.sin(elapsed*14):0
  const chase=owner!==p?run:0
  const wind=chase*stride
  let handX=47+10*wind+14*p.plant
  let handY=-55-14*wind-10*p.plant
  if(owner===p){
    handX=bx>0?Math.max(27,bx-8):22
    handY=by<-88?by+17-hip:Math.max(-81,Math.min(-45,by-20-hip))
  }
  handX=mix(handX,54,cover)
  handY=mix(handY,-68,cover)
  handX=mix(handX,62+passOut*17-18*fade,Math.max(passOut,follow))
  handY=mix(handY,-95,passOut)
  handY=mix(handY,-134,follow)
  handX=mix(handX,64,wave)
  handY=mix(handY,-134,wave)
  handX=mix(handX,63-10*tipping,hands)
  handY=mix(handY,-128-10*tipping,hands)
  const block=p.contestTime||p.guard||p.raised&&flight&&!p.hands
  const lift=block?p.raised:0
  // Reach up, then snap forward at the top of the block.
  const swat=pulse((.39-p.guard)/.39)*lift
  handX+=lift*7+18*swat
  handY-=lift*47-15*swat
  const turn=Math.cos(spin*Math.PI*2)
  c.save()
  c.scale(turn<0?-1:1,1)
  const swipe=p.reach&&grounded(p)
  if(!swipe)glove(p,handX,handY,mix(.38,-1.17,Math.max(hands,wave,follow,cover*.72,stretch*(owner===p))),hands>.3||wave||follow||cover>.5)
  jersey(p,lean)
  c.save()
  if(p.stunned){
    for(let j=0;j<3;j++){
      const t=elapsed*13+j*2*Math.PI/3
      const sx=lean+45*Math.cos(t),sy=-199+9*Math.sin(t)
      path(ink,6,sx-7,sy,sx+7,sy);path(ink,6,sx,sy-8,sx,sy+8)
      path('#ffde41',0,sx-9,sy,sx-2,sy-3,sx,sy-11,sx+3,sy-2,sx+10,sy,sx+2,sy+3,sx,sy+10,sx-2,sy+2)
    }
  }
  c.translate(lean-4*stretch,-134+4*stretch-4*slam)
  c.rotate(lean*.009+wind*.045-.1*stretch+.12*cross)
  c.scale(1,wide/tall)
  head(p,0,0,p.style==='bolt'?116:122)
  c.restore()
  const wristX=mix(-40-15*wind-12*p.plant-15*cross+passOut*83,-66,p.raised)
  const wristY=mix(-52-10*wind-12*p.plant-28*passOut,-124,p.raised)-lift*20
  glove(p,mix(wristX,-51,cover),mix(wristY,by-hip-21,cover),
    mix(mix(2.55,4.32,p.raised),1.84,cover),p.raised>.3)
  c.restore()
  c.restore()
}

// Draw the reaching hand once, above both jerseys. A close defender's swipe
// stays visible even when the handler is in the foreground or turns away.
function drawSwipe(p,a){
  if(!p.reach||!grounded(p))return
  const t=swipeTime-p.reach
  const blend=Math.min(1,t/.048,p.reach/.115)
  const [sx,sy]=swipePoint(t)
  c.save()
  c.translate(p.x,p.y+laneY(p)+a.hip)
  c.scale(p.swipeDir,1)
  swipeArc(p,t)
  const restX=mix(47+14*p.plant,63,p.raised)*p.swipeDir*p.dir
  const restY=mix(-55-10*p.plant,-128,p.raised)
  glove(p,mix(restX,sx,blend),mix(restY,sy,blend),
    mix(.3,-.75+clamp(t/.22,0,1)*2,blend),blend>.32)
  c.restore()
}

function powerEffects(p,{elapsed,owner}=courtView){
  c.save()
  const x=p.x,y=p.y+laneY(p)
  if(p.power==='Ghost'&&p.burst&&owner===p&&elapsed-p.burst.at<1.8){
    const time=elapsed-p.burst.at
    const tint=p.color
    if(!reduceMotion&&time<.7){
      // Recreate the accelerating crossover at three earlier instants.
      for(let i=3;i>0;i--){
        const t=(time-i*.076)/.43
        if(t<0||t>1)continue
        const echo={...p,x:p.burst.x+p.side*353*(.7*t+.48/Math.PI*(1-Math.cos(Math.PI*t))),
          y:floor,move:null,kit:tint,bounce:t*12,stride:t*11,run:p.side*440,throwing:0}
        const view={elapsed,owner:echo,tip:0}
        c.globalAlpha=.44-.094*i
        player(echo,pose(echo,view),view)
      }
      c.globalAlpha=1
    }
    c.shadowColor=tint;c.shadowBlur=9
    const until=1-time/1.8
    c.beginPath();c.ellipse(x,y-4,66,15,0,-Math.PI/2,Math.PI*2*until-Math.PI/2)
    c.strokeStyle=tint;c.lineWidth=5;c.stroke()
    for(let j=0;j<2;j++){
      const a=(reduceMotion?0:time*12)+j*Math.PI
      oval(x+66*Math.sin(a),y-38-27*Math.cos(a),7,7,white,tint)
    }
  }
  if(p.shield){
    const gx=width-p.target
    c.shadowColor=p.color;c.shadowBlur=15
    oval(gx,rim-22,73,46,'#39ffbe42',p.color,4)
    for(let j=-2;j<=2;j++){
      const u=gx+j*23
      path('#b2ffe7',2,u-11,rim-37,u+1,rim-44,u+12,rim-37,u+12,rim-24,u+1,rim-17,u-11,rim-24,u-11,rim-37)
    }
    word('LOCK  '+Math.ceil(p.shield),gx,rim-89,21,p.color,5)
  }
  if(p.clutch){
    // Supernova: a rising star column and a countdown ring around the shooter.
    const tint='#ffe98a'
    c.shadowColor=tint;c.shadowBlur=14
    c.beginPath();c.ellipse(x,y-4,70,16,0,-Math.PI/2,Math.PI*2*p.clutch/5-Math.PI/2)
    c.strokeStyle=tint;c.lineWidth=5;c.stroke()
    for(let i=0;i<9;i++){
      const t=reduceMotion?i/9:(elapsed*.9+i/9)%1
      const u=x+58*Math.cos(i*2.4+elapsed*2),v=y-20-250*t,r=7*(1-t)+3
      c.globalAlpha=1-t
      path(i%2?tint:white,0,u,v-r,u+r*.3,v-r*.3,u+r,v,u+r*.3,v+r*.3,u,v+r,u-r*.3,v+r*.3,u-r,v,u-r*.3,v-r*.3)
    }
    c.globalAlpha=1;c.shadowBlur=0
  }
  if(p.chilled||p.protected){
    const tint=p.chilled?'#84eaff':'#ffee93'
    oval(x,y-4,69,15,tint+'38',tint,3)
    for(let i=0;i<11;i++){
      const t=elapsed*3+i*1.7
      const u=x+63*Math.cos(t),v=y-((elapsed*88+i*47)%160)
      path(tint,2,u-4,v,u+4,v);path(tint,2,u,v-5,u,v+5)
    }
  }
  if(p.launch||p.slam?.special){
    c.shadowColor=p.color;c.shadowBlur=11
    const effect=p.launch?p.power:p.slam.special
    if(effect==='Meteor'){
      // A comet tail follows the drive all the way to the rim.
      c.save();c.translate(x,y-83);c.scale(p.dir,1)
      for(let i=0;i<8;i++){
        const v=i*17-53,end=-130-67*Math.sin(i+elapsed*25)
        path('#ff5a24bf',0,0,v-23,end,v+37,0,v+17)
        path('#ffda50',0,0,v-8,end*.77,v+28,0,v+12)
      }
      c.restore()
    }else if(effect==='Flare'){
      for(let j=0;j<7;j++){
        const f=(elapsed*2+j/7)%1,u=x+p.side*(62+125*f),v=y-(j%4)*36-50*f
        path(j%2?p.color:white,0,u,v-13,u+7,v,u,v+13,u-7,v)
      }
    }else{
      for(let i=0;i<3;i++){
        c.save();c.translate(x,y-94)
        if(effect==='Thunder')c.translate(0,56*i-52)
        else c.rotate((i-1)*.47+elapsed*4)
        oval(0,0,effect==='Eclipse'?124:102,22+i*9,null,i?p.color:white,i?4:2)
        c.restore()
      }
    }
  }
  if(p.burst&&elapsed-p.burst.at<.48){
    const t=(elapsed-p.burst.at)/.48
    const start=p.burst.from??p.burst.x
    c.globalAlpha=1-t
    if(p.burst.from!=null){
      for(let i=-2;i<=2;i++){
        const sy=p.burst.y-((p.power==='Flash')?75:0)+i*15
        c.beginPath();c.moveTo(start,sy);c.quadraticCurveTo((start+x)/2,sy-90+i*45,x,y-78)
        c.strokeStyle=i===0?white:p.color;c.lineWidth=5;c.stroke()
      }
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6+t*.4
      path(p.color,5,x+Math.cos(a)*80,y-83+Math.sin(a)*80,x+Math.cos(a)*(85+94*t),y-83+Math.sin(a)*(85+94*t))
    }
  }
  c.restore()
}
function basketball(a,{owner,ball,elapsed,doubles}=courtView){
  const p=owner
  let x=ball?.x,y=ball?.y
  if(p){
    const tall=p.tall||1
    x=p.x+p.dir*a.bx*(1+(tall-1)*.45);y=p.y+laneY(p)+a.by*tall
    if(p.slam?.special==='Solar'&&!doubles){
      // Release ahead of the jump, then meet the ball above the rim.
      const lob=Math.sin(Math.PI*Math.min(1,p.slam.t/(.74*p.slam.duration)))
      x+=p.side*lob*Math.min(125,distance(p)*.51)
      y-=lob*clamp(y-178,0,196)
    }
  }else if(ball){
    if(!ball.swish)ball.trail.forEach(([tx,ty],i)=>{
      c.globalAlpha=.66*(1-i/ball.trail.length)
      oval(tx,ty,(ball.special?28:15)*(1-i/ball.trail.length),16,ball.special?ball.p.color:ball.lob?'#7fe8ff':'#ffc059')
    })
    c.globalAlpha=1
  }else return
  c.save();c.translate(x,y);c.rotate(elapsed*6)
  if(ball?.special==='Solar'||ball?.solar||p?.slam?.special==='Solar'){
    for(let j=0;j<12;j++){
      const angle=j*Math.PI/6,dx=Math.cos(angle),dy=Math.sin(angle)
      path(j%2?'#ffe247':white,4,dx*33,dy*33,dx*48,dy*48)
    }
  }
  if(ball?.special==='Nova'){
    for(let j=0;j<8;j++){
      const angle=j*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle),r=j%2?40:58
      path(j%2?'#ffe98a':white,5,dx*27,dy*27,dx*r,dy*r)
    }
  }
  if(ball?.special==='Lightning'){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+elapsed*4
      path(i%2?'#58eaff':white,3,21*Math.cos(a),21*Math.sin(a),42*Math.cos(a+.32),42*Math.sin(a+.32),57*Math.cos(a),57*Math.sin(a))
    }
  }
  if(ball?.special||ball?.solar||p?.slam?.special||p?.launch){
    c.shadowColor=(p||ball.p).color;c.shadowBlur=30;oval(0,0,29,29,white)
  }
  oval(0,0,ballRadius,ballRadius,'#df450b',ink,4)
  oval(-3,-4,16,16,'#ff9121')
  path(ink,2.5,-20,0,20,0);path(ink,2.5,0,-20,0,20)
  for(const i of [-1,1]){
    c.beginPath();c.moveTo(14*i,-15);c.quadraticCurveTo(4*i,0,14*i,15);c.stroke()
  }
  c.restore()
}

function indicator(p,labels){
  const team=teamColor(p)
  const me=viewer(),ally=p.team===localTeam&&p!==me
  let label=p===me?'YOU':ally?'ALLY':online?(controlled(p)?'FRIEND':'RIVAL'):p===cpu?'CPU':'CPU 2'
  let color=team
  if(ally&&owner===me&&!me.slam&&!resetTime){
    const option=passingOption(me,p),play=playCall[p.team]
    if(p.popping||p.rolling)label=p.popping?'POP':'ROLL'
    else if(play!=='auto')label={three:'3PT',cut:'CUT',roll:'E · ROLL',pop:'E · POP'}[play]
    if(option.open){
      label=inOopRange(p)?'OOP · W + K':(play==='three'||p.popping)&&distance(p)>=arc?'3PT · K':p.call?'PASS! · K':'OPEN · K'
      color=option.lane?'#ffdd65':'#9dff96'
    }
  }
  if(ally&&owner===p&&!p.slam&&!p.ordered)label='L · SHOOT'
  if(ball?.to===p&&ally)label=ball.lob&&inOopRange(p)?(ball.shootOnCatch?'ALLEY-OOP!':'L · DUNK'):ball.shootOnCatch?'SHOOTING!':'L · SHOOT'
  label=keyText(label)
  if(p.covering)label='PROTECT'
  if(p===me&&p.moveTime&&!resetTime)label=p.moveLabel
  if(p.contestTime&&!grounded(p))label='CONTEST'
  if(p.seekingPick&&owner===mate(p))label='COMING!'
  if(p.settingPick&&owner===mate(p)){label='PICK SET';color='#ffdc4d'}
  if(p.switchTime>.85&&!p.screened&&owner&&owner.team!==p.team)label='SWITCH!'
  if((p.rolling||p.popping)&&owner===mate(p)&&gap(p,owner)<200)label=p.popping?'POP':'ROLL'
  if(p.screened){label='SCREENED';color='#ffcd4f'}
  if(p.chilled)label='SLOWED'
  if(p.stunned){label='STUNNED';color='#ffda4b'}
  if(p.boxing)label=p.push?(p.push>0?'BOX OUT →':'← BOX OUT'):'BOX OUT'
  const alias=online&&label==='FRIEND'?room.names[p.team]:''
  if(alias)label=alias
  c.font='18px Impact,"Arial Black",sans-serif'
  const w=Math.max(56,15+c.measureText(label).width)
  const x=clamp(p.x,w/2+4,width-w/2-4)
  let y=p.y+laneY(p)-218*(p.tall||1)
  while(labels.some(t=>Math.abs(t.x-x)<(t.w+w)/2+3&&Math.abs(t.y-y)<39)){
    y-=40
  }
  labels.push({x,y,w})
  rect(x-w/2,y-14,w,26,ink)
  word(label,x,y,18,color)
  if(p===me&&p.stealWait&&attackSide()===-p.side){
    rect(x-w/2,y+8,w,4,'#484566')
    rect(x-w/2,y+8,w*(1-p.stealWait/stealCooldown),4,'#ffce54')
  }
  path(color,0,x-8,y+13,x+8,y+13,x,y+21)
  if(p.stance||p.settingPick){
    const bottom=floor+laneY(p)
    path(team,4,x-53,bottom-3,x-61,bottom+3,x-53,bottom+9)
    path(team,4,x+53,bottom-3,x+61,bottom+3,x+53,bottom+9)
  }
}
// Timing help for the controlled shooter: the marker climbs with the jump and
// the gold band is a perfect release. The grade lingers after the ball is gone.
const gradeNames=['','EARLY','LATE','GOOD','PERFECT'],gradeColors=['','#ff8a5c','#ff8a5c','#9dff96','#ffe45c']
function shotMeter(p){
  const tall=p.tall||1
  if(p.gradeTime>0&&p.grade){
    const t=1-p.gradeTime/.9
    c.globalAlpha=clamp(p.gradeTime/.25,0,1)
    word(gradeNames[p.grade],p.x,p.y+laneY(p)-250*tall-26*t,p.grade===4?30:24,gradeColors[p.grade],6,'center',true)
    c.globalAlpha=1
  }
  if(owner!==p||grounded(p)||p.slam||p.launch||p.catchPose)return
  const x=clamp(p.x-p.dir*78,26,width-26),y=p.y+laneY(p)-170*tall,h=92
  const timing=releaseTiming(p),zone=h*(1-perfectRelease)
  rect(x-9,y-4,18,h+8,ink)
  rect(x-5,y,10,h,'#3a3760')
  rect(x-5,y,10,h*(1-(p.clutch?clutchRelease:.6)),'#9dff9666')
  rect(x-5,y,10,p.clutch?h*(1-clutchRelease):zone,p.clutch?'#fff3a8':'#ffe45c')
  const at=y+h*(1-timing)
  path(white,0,x-17,at-7,x-6,at,x-17,at+7)
  path(white,0,x+17,at-7,x+6,at,x+17,at+7)
  rect(x-8,at-2,16,4,p.v<0?white:'#ffb38f')
}
function hud(){
  for(const team of [0,1]){
    const p=activePlayer(team)
    const d=p.team===0?1:-1,x=mid-d*337,a=d===1?'left':'right'
    c.save()
    if(d<0){c.translate(width,0);c.scale(-1,1)}
    c.translate(mid-640,0)
    path(ink,0,184,18,573,18,552,108,208,108)
    path(teamColor(p),0,208,104,553,104,552,110,209,110)
    path('#292a4b',0,466,24,565,24,547,99,451,99)
    head(p,246,61,92)
    if(doubles){
      path(ink,0,212,111,440,111,429,146,221,146)
      head(mate(p),243,127,33)
    }
    c.restore()
    if(doubles){
      const ally=mate(p)
      const title=(p.team===localTeam?'ALLY · ':online?'AI · ':'CPU · ')+ally.name.toUpperCase()
      word(title,x-d*33,128,19,ally.color,0,a)
      word(ally.points+' PTS',x+d*102,127,15,white)
    }
    const alias=online&&room.names[team]
    if(alias){
      c.font='italic 24px Impact,"Arial Black",sans-serif'
      c.textAlign=a;c.textBaseline='middle';c.fillStyle=teamColor(p)
      c.fillText(alias,x,34,140)
      word(p.name.toUpperCase(),x,55,17,white,0,a)
    }else word(p.name.toUpperCase(),x,46,35,p.color,0,a,true)
    const meter=supers(p),ready=superReady(p)
    const caster=ready?availablePower(p.team):null
    const status=!meter.uses?'USED':ready?(caster?(p.team!==localTeam?'READY':keyFor('KeyZ')+' READY'):'FULL'):meter.charge+' / '+chargeMax
    const gold=ready?'#fff575':'#ffce54'
    word('⚡ '+status,x,74,status.length>8?15:18,meter.uses?gold:'#9c9abc',0,a)
    for(let i=0;i<superLimit;i++)oval(x+d*(106+i*16),73,5,5,i<meter.uses?gold:'#464366')
    for(let i=0;i<chargeMax;i++)rect(x+d*i*13,89,d*11,8,i<meter.charge?gold:'#484566')
    if(meter.gain&&elapsed-meter.gain.at<1.15){
      word('+'+meter.gain.amount+' '+meter.gain.reason,x+d*50,doubles?165:128,20,'#ffe46b',5)
    }
    word(meter.score,mid-d*133,64,60)
    if(attackSide()===p.side)oval(mid-d*190,60,6,6,'#ffbe2b')
  }
  path(ink,0,mid-82,11,mid+82,11,mid+58,123,mid-58,123)
  const lastSeconds=!practice&&!suddenDeath&&clock>0&&clock<=5
  if(lastSeconds){
    const n=Math.ceil(clock)
    const beat=reduceMotion?0:(.5+.5*Math.cos(Math.PI*2*clock))**2
    c.save()
    c.shadowColor='#ff3e24';c.shadowBlur=22*beat
    path(n<=2?'#c12036':'#9b3031',0,mid-75,16,mid+75,16,mid+53,117,mid-53,117)
    c.shadowBlur=0
    word(n,mid,53,58+23*beat,white,4)
    c.restore()
    word(half===1?'TO HALF':'FINAL',mid,93,17,'#fff09b')
    for(let i=0;i<5;i++)rect(mid-34+i*14,107,12,4,i<n?'#ffef81':'#551831')
  }else{
    const timer=practice?'FREE':suddenDeath?'OT':formatClock(clock)
    word(timer,mid,56,practice?44:50,clock<10&&!practice&&!suddenDeath?'#ff6147':white)
    const label=practice?'PRACTICE':suddenDeath?'NEXT POINT':(doubles?'2V2':'1V1')+'  ·  H'+half
    word(label,mid,98,18,'#ffc451')
  }
  if(banner?.label!==attacking()||banner.age>=banner.time)word(attacking(),mid,146,20,colors[localTeam],5)
  const read=defenseRead()
  if(read&&!interval&&!tip)word(read,mid,172,17,'#ffcf75',4)
}
function halftime(){
  rect(0,0,width,740,'#09091b99')
  path(ink,0,438,240,1062,240,1026,493,402,493)
  path(colors[localTeam],0,438,240,1062,240,1060,248,437,248)
  word('HALFTIME',mid,300,68,white,0,'center',true)
  word(localTeam?'ATTACK RIGHT  →':'←  ATTACK LEFT',mid,376,51,colors[localTeam],0,'center',true)
  const possession=secondBall===localTeam?'YOUR BALL':online?'FRIEND BALL':'CPU BALL'
  word(possession+(doubles?'   ·   CHOOSE TACTICS':'   ·   SECOND HALF IN '+Math.ceil(interval)),mid,449,27,'#ffda7f')
}
function draw(){
  if(challenge){drawChallenge();return}
  c.lineJoin=c.lineCap='round'
  if(drill)drawDrill()
  else drawMatch()
}
function shake(){
  if(!quake||reduceMotion)return false
  c.save();c.translate(0,Math.sin(elapsed*95)*quake*26)
  return true
}
// Practice modes draw the same court and players, then add their own HUD.
function drawMatch(plain=false){
  const shaking=shake()
  court()
  if(plain)drill.spec.floor?.(drill)
  const me=viewer()
  const order=players.filter(p=>p!==me).reverse()
  order.push(me)
  for(const p of order){
    const span=57-Math.min(21,(floor-p.y)*.1)
    oval(p.x,floor+(p.slot>1?-32:0),span,span*.2,'#44153377')
  }
  // Keep the controlled player in front, even when playing in the rear lane.
  if(switching&&doubles){
    const since=elapsed-controllers[localTeam].switchedAt
    const y=floor+laneY(me)+1
    oval(me.x,y,58,11,null,'#11162c',7)
    oval(me.x,y,58,11,null,teamColor(me),4)
    if(!reduceMotion&&since<.38){
      const t=since/.38
      c.globalAlpha=1-t
      oval(me.x,y,60+45*t,13+14*t,null,'#fff3a3',5)
      c.globalAlpha=1
    }
  }
  let holder
  for(const p of order){
    powerEffects(p)
    const a=pose(p)
    if(p===owner)holder=a
    player(p,a)
  }
  for(const p of order)if(p.reach)drawSwipe(p,pose(p))
  for(const a of particles)rect(a.x,a.y,6,9,a.c)
  if(shaking)c.restore()
  if(!plain)hud()
  if(controlled(me))shotMeter(me)
  const labels=[]
  indicator(me,labels)
  for(const p of players)if(p!==me)indicator(p,labels)
  if(banner&&banner.age<banner.time){
    const b=banner
    const size=Math.min(51+8*pulse(b.age*6),1840/b.label.length)
    word(/^[KZ] /.test(b.label)?keyText(b.label):b.label,mid,217-24*b.age,size,b.color,10,'center',true)
  }
  drawBallAndRims(holder,[1,-1])
  if(plain)return
  let hint=''
  if(online&&tip<-.85){
    const remaining=-tip-.85
    const size=reduceMotion?82:74+23*pulse(remaining%1)
    word(Math.ceil(remaining),mid,273,size,'#ffe270',9,'center',true)
    hint='GET READY   •   '+(localTeam?'YOU ARE ORANGE':'YOU ARE BLUE')
  }else if(tip)hint='JUMP BALL   •   SPACE'
  else if(practice)hint='D D A   CROSSOVER      /      D D A S D   STEP THROUGH      /      R   RESET'
  else if(owner===me&&distance(me)>1000&&me.hold<1.6){
    hint=(me.side===1?'D D   DRIVE RIGHT':'A A   DRIVE LEFT')+(doubles?'   •   K   PASS AHEAD':'')
  }else if(!resetTime&&!owner?.slam&&!owner?.launch&&clock>halfLength-4){
    if(owner===me)hint='JUMP WITH SPACE   •   TAP L AT THE PEAK'
    else if(owner&&owner.team!==localTeam)hint='HOLD SHIFT TO GUARD   •   L TO STEAL'
    else if(owner)hint='K TO CALL FOR THE BALL'
  }
  if(doubles&&owner===me){
    const teammate=mate(me)
    if(teammate.seekingPick)hint='SCREEN ON THE WAY'
    if(teammate.settingPick)hint=playCall[me.team]==='pop'?'DRIVE OFF THE SCREEN   •   K   PASS TO THE POP':'DRIVE OFF THE SCREEN   •   K   PASS TO THE ROLL'
    if(teammate.rolling&&teammate.pickWait>0)hint='K   PASS TO THE ROLL   •   W + K   LOB'
    if(teammate.popping&&teammate.pickWait>0)hint='K   PASS TO THE POP   •   L   CALL FOR THREE'
  }
  if(ball?.to&&ball.to.team!==me.team&&!ball.solar&&gap(me,ball.to)<170)hint='L   SWIPE JUST BEFORE THE CATCH'
  if(me.stealWait&&attackSide()===-me.side)hint='STEAL READY IN '+(Math.ceil(me.stealWait*10)/10).toFixed(1)+'s'
  if(superReady(me)&&!tip&&!resetTime&&!interval){
    const cast=availablePower(localTeam)
    if(cast)hint='Z   '+cast.name.toUpperCase()+'  /  '+powers[cast.power].name.toUpperCase()
    else hint='SUPER READY   •   '+superHint(captain(me))
  }
  if(interval){if(mode!=='halftime')halftime();return}
  if(hint){
    const instruction=keyText(hint).toUpperCase()
    word(instruction,mid,712,Math.min(23,2100/instruction.length),white,6,'center',true)
  }
}
