// Private DevTools pipe to an isolated Chrome or Edge profile. No network listener.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe'
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
// CHROME_PATH overrides the Windows defaults, so the checks also run on macOS and Linux.
const browser=[process.env.CHROME_PATH,chrome,edge,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(file=>file&&fs.existsSync(file))||edge
const sandbox=process.platform==='linux'&&process.getuid?.()===0?['--no-sandbox']:[]
const page=pathToFileURL(path.resolve('index.html')).href
function browserSession(){
  const root=fs.realpathSync('.')
  const dir=fs.mkdtempSync(path.join(root,'court-test-'))
  const app=cp.spawn(browser,[...sandbox,'--headless','--no-first-run','--no-default-browser-check',
    '--disable-extensions','--disable-background-networking','--disable-gpu','--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding',
    '--user-data-dir='+dir,'--remote-debugging-pipe','--window-size=1200,800','about:blank'],
    {stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true})
  const pending=new Map(),errors=[]
  let session,serial=0,buffer=''
  const exited=new Promise(resolve=>app.once('exit',resolve))
  function send(method,params={},sessionId=session){
    return new Promise((resolve,reject)=>{
      const id=++serial
      const timeout=setTimeout(()=>{pending.delete(id);reject(Error('Timeout '+method))},method==='Page.navigate'?30000:10000)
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
      if(reply.method==='Runtime.exceptionThrown')errors.push(reply.params.exceptionDetails.exception?.description||reply.params.exceptionDetails.text)
      const waiter=pending.get(reply.id)
      if(!waiter)continue
      clearTimeout(waiter.timeout);pending.delete(reply.id)
      if(reply.error)waiter.reject(Error(reply.error.message))
      else waiter.resolve(reply.result)
    }
  })
  async function evaluate(expression){
    const out=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true})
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
  async function key(code,key){
    const value=key==='Tab'?9:key==='Escape'?27:key===' '?32:key==='ArrowRight'?39:key.charCodeAt(0)
    const params={code,key,windowsVirtualKeyCode:value}
    await send('Input.dispatchKeyEvent',{type:'rawKeyDown',...params})
    await send('Input.dispatchKeyEvent',{type:'keyUp',...params})
  }
  async function open(url=page){
    if(!session){
      const {targetInfos}=await send('Target.getTargets')
      const target=targetInfos.find(t=>t.type==='page')
      session=(await send('Target.attachToTarget',{targetId:target.targetId,flatten:true})).sessionId
      await send('Runtime.enable')
    }
    await send('Page.navigate',{url})
    if(url==='about:blank')return
    for(let i=0;i<300;i++){
      if(await evaluate('document.readyState==="complete" && !!document.querySelector("#teams")'))return
      await pause(80)
    }
    throw Error('The game page did not finish loading')
  }
  async function close(){
    if(app.exitCode===null){
      session=undefined
      const stop=setTimeout(()=>app.kill(),3500)
      await Promise.race([send('Browser.close'),exited]).catch(()=>{})
      await exited;clearTimeout(stop)
    }
    for(const task of pending.values())clearTimeout(task.timeout)
    if(path.dirname(fs.realpathSync(dir))===root&&path.basename(dir).startsWith('court-test-')){
      fs.rmSync(dir,{recursive:true,force:true,maxRetries:5})
    }
  }
  return {open,send,evaluate,center,click,mouse,touch,key,close,errors}
}
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
module.exports={browserSession,pause,page,browser,sandbox}
