// Clean-profile test for the delivery build. The loopback server serves game files only.
const {browserSession,pause}=require('./browser.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),zlib=require('node:zlib')
const live=process.argv.includes('--live'),capture=process.argv.includes('--capture')
const {open,evaluate,click,errors,close,send}=browserSession()
const blocked=new Set(),pending=[],failed=new Set()
const server=http.createServer((req,res)=>{
  const path=req.url.split('?')[0]
  const file=path==='/'?'index.html':path.slice(1)
  const allowed=/^(?:index\.html|(?:[a-z]+\.js|style\.css)|assets\/(?:[a-z-]+\.webp|previews\.css))$/
  if(!allowed.test(file)||!fs.existsSync(file)){res.writeHead(404);res.end();return}
  if(failed.has(file)){
    res.writeHead(503,{'Cache-Control':'no-store'})
    res.end()
    return
  }
  const ext=file.split('.').at(-1)
  function serve(){
    if(res.destroyed)return
    const content=fs.readFileSync(file)
    const type={html:'text/html',css:'text/css',webp:'image/webp',js:'text/javascript'}[ext]
    res.setHeader('Content-Type',type)
    res.setHeader('Cache-Control','max-age=600')
    if(ext==='webp')res.end(content)
    else{res.setHeader('Content-Encoding','gzip');res.end(zlib.gzipSync(content))}
  }
  if(blocked.has(file))pending.push(serve)
  else serve()
})
const release=()=>{blocked.clear();for(const serve of pending.splice(0))serve()}
async function until(expr,timeout=14000){
  const deadline=Date.now()+timeout
  while(Date.now()<deadline){
    if(errors.length)throw Error(errors.join('\n'))
    if(await evaluate(expr))return
    await pause(50)
  }
  throw Error('Timed out waiting for '+expr)
}
async function shot(name){
  if(!capture)return
  const {data}=await send('Page.captureScreenshot',{format:'png'})
  fs.writeFileSync('review-'+name+'.png',Buffer.from(data,'base64'))
}
const resources=()=>evaluate(`performance.getEntriesByType('resource').map(e=>({
  file:new URL(e.name).pathname.split('/').at(-1),bytes:e.encodedBodySize,status:e.responseStatus,
  done:Math.round(e.responseEnd)
}))`)
// Chrome reports the intrinsic width after reading an image header, well
// before the content has finished downloading and replaced its preview.
const readyCard='img=>img&&img.complete&&img.naturalWidth>0&&!img.hidden&&!img.parentElement.querySelector("canvas")'
async function slowAssets(url){
  // Hold every detailed image back, including those requested when browsing the lineup.
  for(const name of fs.readdirSync('assets'))if(name.endsWith('.webp'))blocked.add('assets/'+name)
  await open('about:blank')
  await send('Network.enable')
  await send('Network.setCacheDisabled',{cacheDisabled:true})
  await send('Page.navigate',{url})
  await until('typeof courtReady==="function"&&typeof deck!=="undefined"&&document.readyState!=="loading"')
  await pause(400)
  assert.equal(await evaluate('courtReady()'),false)
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".face")).backgroundImage.includes("data:image/webp")'),true)
  await shot('waitingHome')
  await click('#teams');await pause(340)
  assert.equal(await evaluate('!!document.querySelector("#slots .portraitPreview")'),true)
  assert.equal(await evaluate('!!document.querySelector("[data-position=center] .portraitPreview")'),true)
  await shot('waitingLineup')
  await click('#tipOff')
  await until('info.open&&!!document.querySelector("#prepare")')
  await pause(300)
  assert.equal(await evaluate('mode'), 'lineup','clock waits for the roster')
  release()
  await until('mode==="play"&&courtReady()&&!info.open')
  await click('#pause')
  assert.deepEqual(errors,[])
  console.log('PASS · slow assets show previews and hold the match until the sprites load')
}
async function missingAssets(url){
  await open('about:blank')
  for(const file of ['assets/roster.webp','assets/cards-storm.webp'])failed.add(file)
  await open(url)
  await click('#teams')
  await until('document.querySelector("#slots .portraitPreview")!==null')
  await click('#tipOff')
  await until('info.open&&!!document.querySelector("#prepare button")')
  await click('#closeInfo')
  assert.ok(await evaluate('mode==="lineup"&&!info.open'))
  await click('#tipOff')
  await until('info.open&&!!document.querySelector("#prepare button")')
  failed.clear()
  await click('#prepare button')
  await until('mode==="play"&&courtReady()&&!info.open')
  await click('#pause');await click('#quit')
  await click('#teams')
  await until('('+readyCard+')(document.querySelector("[data-position=center] img"))')
  assert.deepEqual(errors,[])
  console.log('PASS · failed images keep a preview, cancel is safe and retry restores the game')
}
async function measure(){
  let url='https://anshulmao.github.io/rim-rush/'
  if(!live){
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    url='http://127.0.0.1:'+server.address().port+'/'
  }
  await open(url)
  await until('typeof courtReady==="function"&&courtReady()&&hasArt(faceoff)')
  const first=await resources()
  const nav=await evaluate(`(()=>{const e=performance.getEntriesByType('navigation')[0];return {
    html:e.encodedBodySize,dom:Math.round(e.domContentLoadedEventEnd),load:Math.round(e.loadEventEnd),paint:performance.getEntriesByType('paint').map(p=>[p.name,Math.round(p.startTime)])}})()`)
  const size=items=>items.reduce((total,r)=>total+r.bytes,0)+nav.html
  const art=items=>items.filter(r=>/webp|png/.test(r.file))
  console.log(live?'Hosted':'Loopback','cold home',nav,'bytes',size(first))
  console.table(art(first))
  assert.ok(size(first)<950000,'home budget')
  assert.deepEqual(art(first).map(r=>r.file).sort(),['faceoff.webp','roster.webp','stands.webp'])
  await pause(350);await shot('home')
  await click('#go');await until('mode==="play"')
  const frames=await evaluate(`new Promise(done=>{
    const samples=[]
    function frame(t){
      samples.push(t)
      if(samples.length<66&&t-samples[0]<3000)requestAnimationFrame(frame)
      else done({mode,n:samples.length,ms:Math.round(t-samples[0]),long:samples.slice(1).filter((v,i)=>v-samples[i]>40).length})
    }
    requestAnimationFrame(frame)
  })`)
  console.log('Play',frames,'total bytes',size(await resources()))
  await click('#pause');await click('#quit');await click('#teams')
  await until(`(()=>{
    const cards=Array.from(deck.children).filter(b=>b.dataset.distance<2)
    return cards.length===3&&cards.map(b=>b.querySelector('img')).every(${readyCard})
  })()`)
  assert.equal((await resources()).filter(r=>r.file.startsWith('cards-')).length,2,'first 3 portraits use two card sheets')
  await pause(350);await shot('cards')
  const rosterSize=await evaluate('roster.length')
  for(let i=0;i<rosterSize;i++){await click('#next');await pause(90)}
  await until(`Array.from(deck.querySelectorAll("img")).filter(${readyCard}).length===roster.length`)
  const all=await resources()
  console.log('Total after cards',size(all))
  const sheets=await evaluate('new Set(roster.map(cardSheet).filter(Boolean)).size')
  assert.equal(art(all).length,3+sheets)
  assert.ok(size(all)<2100000,'all cards budget')
  await click('#settings');await pause(190);await shot('courts')
  assert.ok(await evaluate('Array.from(document.querySelectorAll(".courts .thumbnail")).every(b=>getComputedStyle(b).backgroundImage.includes("data:image/webp"))'))
  await click('[data-venue="1"]');await click('#done');await click('#tipOff')
  await until('mode==="play"&&courtReady()&&venue===1')
  const transferred=await resources()
  assert.equal(art(transferred).length,4+sheets)
  assert.deepEqual(transferred.filter(r=>r.status>=400),[],'no missing resources on a clean visit')
  assert.deepEqual(errors,[])
  console.log('PASS · startup, first game, all cards and court change')
  if(!live){await slowAssets(url);await missingAssets(url)}
}
measure().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
  release()
  await close()
  server.close()
})
