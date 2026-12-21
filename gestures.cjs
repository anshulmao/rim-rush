// Exercise native pointer capture, touch swipes and keyboard selection on the local file.
// The pipe is private to this headless browser instance and has no network listener.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe'
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const browser=fs.existsSync(chrome)?chrome:edge
const page=pathToFileURL(path.resolve('index.html')).href
const root=fs.realpathSync('.')
const dir=fs.mkdtempSync(path.join(root,'gestures-'))
const app=cp.spawn(browser,['--headless','--no-first-run','--no-default-browser-check',
  '--disable-extensions','--disable-background-networking','--disable-gpu',
  '--user-data-dir='+dir,'--remote-debugging-pipe','--window-size=1200,800','about:blank'],
  {stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true})
const pending=new Map(),errors=[]
let session,serial=0,buffer=''
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const exited=new Promise(resolve=>app.once('exit',resolve))
function send(method,params={},sessionId=session){
  return new Promise((resolve,reject)=>{
    const id=++serial
    const timeout=setTimeout(()=>{pending.delete(id);reject(Error('Timeout '+method))},10000)
    pending.set(id,{resolve,reject,timeout})
    app.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')
  })
}
app.stdio[4].setEncoding('utf8')
app.stdio[4].on('data',chunk=>{
  buffer+=chunk
  let split
  while((split=buffer.indexOf('\0'))>=0){
    const reply=JSON.parse(buffer.slice(0,split))
    buffer=buffer.slice(split+1)
    if(reply.method==='Runtime.exceptionThrown')errors.push(reply.params.exceptionDetails.text)
    const waiter=pending.get(reply.id)
    if(!waiter)continue
    clearTimeout(waiter.timeout);pending.delete(reply.id)
    if(reply.error)waiter.reject(Error(reply.error.message))
    else waiter.resolve(reply.result)
  }
})
async function evaluate(expression){
  const out=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if(out.exceptionDetails)throw Error(out.exceptionDetails.exception?.description||out.exceptionDetails.text)
  return out.result.value
}
async function center(selector){
  const [x,y]=await evaluate('(()=>{const r=document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()')
  assert(x&&y,selector+' is visible')
  return {x,y}
}
const mouse=(type,pos,buttons)=>send('Input.dispatchMouseEvent',{type,...pos,button:'left',buttons,clickCount:1})
async function click(selector){
  const pos=await center(selector)
  await mouse('mousePressed',pos,1);await mouse('mouseReleased',pos,0)
}
const touch=(type,pos)=>send('Input.dispatchTouchEvent',{type,touchPoints:pos?[pos]:[]})
const readCard=()=>evaluate('document.querySelector("[data-distance=\'0\']").dataset.player')
async function key(code,key){
  const value=key===' '?32:key==='ArrowRight'?39:key.charCodeAt(0)
  const params={code,key,windowsVirtualKeyCode:value}
  await send('Input.dispatchKeyEvent',{type:'rawKeyDown',...params})
  await send('Input.dispatchKeyEvent',{type:'keyUp',...params})
}
async function test(){
  const {targetInfos}=await send('Target.getTargets')
  const target=targetInfos.find(t=>t.type==='page')
  session=(await send('Target.attachToTarget',{targetId:target.targetId,flatten:true})).sessionId
  await send('Runtime.enable')
  await send('Page.navigate',{url:page})
  for(let i=0;i<100;i++){
    if(await evaluate('document.readyState==="complete" && !!document.querySelector("#teams")'))break
    await pause(80)
  }
  await click('#teams')
  await pause(360)
  assert.equal(await readCard(),'0')
  const pos=await center('#bench')
  await mouse('mousePressed',pos,1)
  for(const dx of [12,63,105,146])await mouse('mouseMoved',{x:pos.x-dx,y:pos.y},1)
  await mouse('mouseReleased',{x:pos.x-146,y:pos.y},0)
  await pause(275)
  assert.equal(await readCard(),'1','drag left')
  assert.equal(await evaluate('document.querySelector("#slots [aria-pressed=true] b").textContent'),'Volt','drag does not draft')
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
  await touch('touchStart',pos)
  for(const dx of [11,50,112,170])await touch('touchMove',{x:pos.x+dx,y:pos.y})
  await touch('touchEnd')
  await pause(360)
  assert.equal(await readCard(),'0','swipe right')
  await send('Emulation.setTouchEmulationEnabled',{enabled:false})
  await key('ArrowRight','ArrowRight');await key('ArrowRight','ArrowRight')
  await pause(330)
  assert.equal(await readCard(),'2','keyboard rotation')
  await key('Space',' ')
  assert.equal(await evaluate('document.querySelector("#slots [data-slot=\'0\'] b").textContent'),'Jet')
  assert.equal(await readCard(),'0','slot swap')
  await click('#next');await pause(300)
  await click('.collectible[data-distance="0"]')
  assert.equal(await evaluate('document.querySelector("#slots [data-slot=\'2\'] b").textContent'),'Blaze')
  await click('#lineupDrill')
  await key('Space',' ');await pause(240)
  await key('KeyL','l')
  assert.equal(await evaluate('document.querySelector("#pause").hidden'),false,'practice active')
  await click('#pause')
  assert.equal(await evaluate('document.querySelector("#break h2").textContent'),'Paused')
  assert.deepEqual(errors,[])
  console.log('PASS · local file, native mouse drag, touch swipe, keyboard swap, center-card pick, practice and pause')
}
test().catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{
  if(app.exitCode===null){
    session=undefined
    const stop=setTimeout(()=>app.kill(),3500)
    await Promise.race([send('Browser.close'),exited]).catch(()=>{})
    await exited;clearTimeout(stop)
  }
  for(const task of pending.values())clearTimeout(task.timeout)
  if(path.dirname(fs.realpathSync(dir))===root&&path.basename(dir).startsWith('gestures-')){
    fs.rmSync(dir,{recursive:true,force:true,maxRetries:5})
  }
})

