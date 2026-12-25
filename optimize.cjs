// Rebuild the static delivery files with the browser's native WebP encoder.
// Keep original PNGs intact so this can be repeated without re-encoding lossy files.
const fs=require('node:fs')
const path=require('node:path')
const {browserSession}=require('./browser.cjs')
const {open,evaluate,close}=browserSession()
const out=path.resolve('assets')
const sources=['heads','rookies','wildcards','contenders','silk','nova']
// `node optimize.cjs roster` repacks only the head atlas, for when one head changes.
const rosterOnly=process.argv[2]==='roster'
// [source, left, top, right, bottom] in roster order, relative to the original.
const portraits=[
  [0,0,0,.5,1],[0,.5,0,1,1],[1,0,0,.53,1],[1,.53,0,1,1],
  [2,0,0,.515,1],[2,.515,0,1,1],
  [3,.042,0,.466,.492],[3,.499,.008,.992,.494],
  [3,0,.5,.508,1],[3,.536,.5,.971,1],[4,0,0,1,1],[5,0,0,1,1]
]
async function source(name){
  const encoded=fs.readFileSync(name+'.png').toString('base64')
  await evaluate(`(async()=>{
    const image=new Image()
    image.src='data:image/png;base64,${encoded}'
    await image.decode()
    window.inputImage=image
  })()`)
}
const previews=[]
async function save(name,quality,preview=false){
  const uri=await evaluate('window.outputImage.toDataURL("image/webp",'+quality+')')
  if(!uri.startsWith('data:image/webp;base64,'))throw Error('WebP encoder required')
  const bytes=Buffer.from(uri.split(',')[1],'base64')
  if(preview)previews.push('--'+name+':url("'+uri+'")')
  else fs.writeFileSync(path.join(out,name+'.webp'),bytes)
  console.log(name,bytes.length)
}
async function resize(name,w,quality,preview=false){
  await evaluate(`(()=>{
    const image=window.inputImage
    const surface=window.outputImage=document.createElement('canvas')
    surface.width=${w}
    surface.height=Math.round(image.height*surface.width/image.width)
    const ctx=surface.getContext('2d')
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(image,0,0,surface.width,surface.height)
  })()`)
  await save(name,quality,preview)
}
async function build(){
  await open('about:blank')
  fs.mkdirSync(out,{recursive:true})
  if(!rosterOnly)for(const name of ['stands','pier','dome']){
    await source(name)
    await resize(name,1480,.82)
    await resize(name+'-small',320,.69,true)
  }
  if(!rosterOnly){
    await source('faceoff')
    await resize('faceoff',1450,.85)
    await resize('faceoff-small',330,.63,true)
    for(const pair of ['storm','rush','orbit','ice','crown']){
      await source('cards-'+pair)
      await resize('cards-'+pair,900,.86)
    }
  }
  // Single-player cards are optional until their art exists.
  for(const solo of ['silk','nova']){
    if(rosterOnly&&solo==='silk'||!fs.existsSync('cards-'+solo+'.png'))continue
    await source('cards-'+solo)
    await resize('cards-'+solo,450,.86)
  }
  // Pack transparent head sprites as padded square cells on a single sheet.
  const cell=288,cols=6
  await evaluate(`(()=>{
    const output=window.outputImage=document.createElement('canvas')
    output.width=${cols*cell}
    output.height=${Math.ceil(portraits.length/cols)*cell}
  })()`)
  for(const [index,name] of sources.entries()){
    await source(name)
    await evaluate(`(()=>{
      const image=window.inputImage
      const cell=${cell},cols=${cols}
      const ctx=window.outputImage.getContext('2d')
      ctx.imageSmoothingQuality='high'
      const frames=${JSON.stringify(portraits)}
      frames.forEach(([sheet,x,y,r,b],i)=>{
        if(sheet!==${index})return
        const w=(r-x)*image.width,h=(b-y)*image.height
        const scale=(cell-4)/Math.max(w,h)
        ctx.drawImage(image,x*image.width,y*image.height,w,h,
          i%cols*cell+(cell-w*scale)/2,Math.floor(i/cols)*cell+(cell-h*scale)/2,w*scale,h*scale)
      })
    })()`)
  }
  await save('roster',.89)
  await evaluate('window.inputImage=window.outputImage;true')
  await resize('roster-small',420,.68,true)
  const sheet=path.join(out,'previews.css')
  if(rosterOnly){
    // Keep every other embedded preview byte for byte.
    const old=fs.readFileSync(sheet,'utf8')
    fs.writeFileSync(sheet,old.replace(/--roster-small:url\("[^"]*"\)/,previews[0]))
  }else fs.writeFileSync(sheet,':root{'+previews.join(';\n')+'}\n')
}
build().catch(error=>{console.error(error);process.exitCode=1}).finally(close)
