'use strict'

// Bind physical keys locally. Only canonical game actions travel over the court link.
const actions=[
  ['KeyA','Move left','ArrowLeft'],['KeyD','Move right','ArrowRight'],
  ['Space','Jump','ArrowUp'],['KeyS','Pump fake','ArrowDown'],
  ['KeyL','Shoot / steal','KeyX'],['KeyK','Pass / hands up','KeyJ'],
  ['ShiftLeft','Protect / guard','ShiftRight'],['KeyW','Spin / lob'],
  ['KeyZ','Super'],['KeyR','Practice reset'],['KeyE','Call screen'],
  ['Tab','Switch teammate']
]
const allowedActions=new Set(actions.map(([code])=>code).filter(code=>code!=='Tab'&&code!=='KeyR'))
const keyNames={
  Tab:'Tab',Space:'Space',ShiftLeft:'Shift',ShiftRight:'R Shift',
  ControlLeft:'Ctrl',ControlRight:'R Ctrl',AltLeft:'Alt',AltRight:'R Alt',
  ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',ArrowRight:'→',
  Comma:',',Period:'.',Slash:'/',Backslash:'\\',BracketLeft:'[',BracketRight:']',
  Semicolon:';',Quote:"'",Minus:'-',Equal:'=',Backquote:'`',Enter:'Enter',
  NumpadEnter:'N ↵',NumpadAdd:'N +',NumpadSubtract:'N -',NumpadMultiply:'N *',
  NumpadDivide:'N /',NumpadDecimal:'N .',CapsLock:'Caps',Backspace:'Backspace',
  Insert:'Insert',Delete:'Delete',Home:'Home',End:'End',PageUp:'Page Up',PageDown:'Page Down'
}
const validKey=code=>typeof code==='string'&&(/^(Key[A-Z]|Digit\d|Numpad\d|F(?:[1-9]|1[0-2]))$/.test(code)||Object.hasOwn(keyNames,code))
const keyName=code=>!code?'—':keyNames[code]||code.replace(/^(Key|Digit)/,'').replace('Numpad','N ')
const inputStore='rimrush.keys.v1'
const switchStore='rimrush.switch.v1'
let switching=false
try{switching=localStorage.getItem(switchStore)==='on'}catch{}
function updateSwitchHint(){
  $('#switchHint').hidden=!(switching&&doubles)
  $('#screenHint').hidden=!doubles
}
function defaults(){
  return actions.map(([primary,,alt])=>[primary,alt||''])
}
function loadBindings(){
  try{
    const saved=JSON.parse(localStorage.getItem(inputStore))
    // Keep older key layouts intact, including players who already assigned E.
    if(Array.isArray(saved)&&saved.length===10){
      const keys=saved.flat()
      const code=[...'EQCVBFGHIJMNOPTUYZXADKLRSW'].map(k=>'Key'+k).find(k=>!keys.includes(k))
      saved.push([code,''])
    }
    if(Array.isArray(saved)&&saved.length===11)saved.push(['Tab',''])
    const used=new Set()
    if(Array.isArray(saved)&&saved.length===actions.length&&saved.every(row=>
      Array.isArray(row)&&row.length===2&&row.every((code,i)=>
        (i&&code==='')||(validKey(code)&&!used.has(code)&&used.add(code)))))return saved
  }catch{}
  return defaults()
}
let bindings=loadBindings(),bindingEdit=null
const physicalKeys=new Map()
const keyFor=action=>keyName(bindings[actions.findIndex(([code])=>code===action)][0])
const keyText=str=>str.replace(/\b(Tab|Space|Shift|SPACE|SHIFT|[ADSWLKZRE])\b/g,t=>
  keyFor(t.length===1?'Key'+t:t==='Tab'?'Tab':t.toUpperCase()==='SHIFT'?'ShiftLeft':'Space'))
function actionFor(code){
  if(!code)return null
  const i=bindings.findIndex(row=>row.includes(code))
  return i===-1?null:actions[i][0]
}
function pressKey(code){
  const action=actionFor(code)
  if(!action||physicalKeys.has(code))return
  const first=![...physicalKeys.values()].includes(action)
  physicalKeys.set(code,action)
  if(first)return action
}
function releaseKey(code){
  const action=physicalKeys.get(code)
  physicalKeys.delete(code)
  if(action&&![...physicalKeys.values()].includes(action))return action
}
function updateLabels(){
  for(const k of document.querySelectorAll('[data-bind]'))k.textContent=keyFor(k.dataset.bind)
  if(mode==='lineup')scout(roster[focusId])
}
function controlsPanel(){
  return '<section id="controlsPanel" hidden>'+
    '<button id="switchPlayer" role="switch" aria-checked="'+switching+'"><kbd data-bind="Tab">'+keyFor('Tab')+'</kbd>'+
    '<span>Switch teammate<small>Take control of your partner in 2v2. Set the key below.</small></span>'+
    '<b>'+(switching?'On':'Off')+'</b><i></i></button><div class="bindingGrid">'+
    actions.map(([,name],i)=>'<div class="bindingRow"><strong>'+name+'</strong>'+
      [0,1].map(j=>'<button data-key="'+i+'" data-alt="'+j+'" aria-label="'+name+
        (j?' alternate':' primary')+'"></button>').join('')+'</div>').join('')+
    '</div><div class="row bindingHelp"><p id="bindingHint" role="status"></p>'+
    '<button id="restoreKeys">Restore defaults</button></div></section>'
}
function showBindings(message='Click a key, then press any key, including Ctrl, Alt, Shift or F1–F12. Used keys swap places.'){
  bindingEdit=null
  for(const b of info.querySelectorAll('[data-key]')){
    b.textContent=keyName(bindings[b.dataset.key][b.dataset.alt])
    b.setAttribute('aria-pressed',false)
  }
  $('#bindingHint').textContent=message
}
function saveBindings(){
  let message='Saved on this device.'
  try{localStorage.setItem(inputStore,JSON.stringify(bindings))}
  catch{message='Keys changed for this session. Browser storage is unavailable.'}
  showBindings(message)
  updateLabels()
  for(const [key,,description] of attackOptions){
    for(const b of info.querySelectorAll('[data-play="'+key+'"]'))b.querySelector('small').textContent=playDescription(+b.dataset.team,key,description)
  }
}
function bindControls(){
  showBindings()
  const toggle=$('#switchPlayer')
  toggle.onclick=()=>{
    switching=!switching
    toggle.setAttribute('aria-checked',switching)
    toggle.querySelector('b').textContent=switching?'On':'Off'
    if(!switching)requestSwitch(true)
    updateSwitchHint()
    try{localStorage.setItem(switchStore,switching?'on':'off')}
    catch{$('#bindingHint').textContent='Switching preference saved for this session.'}
  }
  for(const b of info.querySelectorAll('[data-key]'))b.onclick=()=>{
    const i=+b.dataset.key,j=+b.dataset.alt
    showBindings('Press any key for '+actions[i][1]+', including Ctrl, Alt, Shift or F1–F12. Esc cancels.'+(j?' Backspace clears.':''))
    bindingEdit=[i,j]
    b.setAttribute('aria-pressed',true)
    b.textContent='…'
  }
  $('#restoreKeys').onclick=()=>{bindings=defaults();saveBindings()}
}
function captureKey(e){
  e.preventDefault()
  if(e.repeat)return
  const [i,j]=bindingEdit,code=e.code
  if(code==='Escape'){showBindings();return}
  if(j&&code==='Backspace'){bindings[i][j]='';saveBindings();return}
  if(!validKey(code)||code==='Escape'){
    $('#bindingHint').textContent='Try a letter, number, function, modifier, arrow, punctuation or Space.'
    return
  }
  const old=bindings[i][j]
  const prev=bindings.findIndex(row=>row.includes(code))
  if(prev!==-1){
    const slot=bindings[prev].indexOf(code)
    if(!old&&!slot){
      $('#bindingHint').textContent='That is a primary key. Reassign it first or use a free key.'
      return
    }
    bindings[prev][slot]=old
  }
  bindings[i][j]=code
  saveBindings()
}
