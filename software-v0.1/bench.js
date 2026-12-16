'use strict'
const $=id=>document.getElementById(id)
const video=document.querySelector('video'),canvas=document.querySelector('canvas')
const ctx=canvas.getContext('2d',{willReadFrequently:true})
const fields=[
 ['target','Red position (%)',-100,100,0],['frontCm','Front (cm)',0,200,75],
 ['downCm','Below (cm)',0,100,6],['tiltDeg','Tilt (°)',-90,90,0],
 ['charge','Charge (%)',0,100,80],['rpm','Crank (rpm)',0,2000,0],
 ['ageMs','Oldest sample (ms)',0,500,10],['seen','Manual card visible'],
 ['flowOK','Floor texture OK'],['link','Operator link OK']
]
for(const [id,title,a,b,d] of fields){
  const item=a===undefined?'<input type=checkbox checked id="'+id+'"> '+title:
   title+'<output id="'+id+'out"></output><input type=range id="'+id+'" min="'+a+'" max="'+b+'" value="'+d+'">'
  $('inputs').insertAdjacentHTML('beforeend','<label class="'+(id==='target'?'wide':'')+'">'+item+'</label>')
}
let kind='manual',historyList=[],camToken=0,usbToken=0,reader=null,port=null
let last,arrival,error,playIndex=0,screenMode=''
function stopCamera(){
  camToken++
  video.srcObject?.getTracks().forEach(t=>t.stop())
  video.srcObject=null;canvas.hidden=true;ctx.clearRect(0,0,160,120)
  $('stop').disabled=true;$('cam').disabled=false
  $('status').textContent='Manual target. Webcam runs locally without audio or recording.'
  $('target').disabled=$('seen').disabled=false
  $('source').textContent='SIMULATED INPUTS'
}
$('cam').onclick=async()=>{
  stopCamera()
  const n=camToken
  $('stop').disabled=false;$('cam').disabled=true
  $('status').textContent='Waiting for camera permission…'
  try{
    const stream=await navigator.mediaDevices.getUserMedia({video:true,audio:false})
    if(n!==camToken){stream.getTracks().forEach(t=>t.stop());return}
    video.srcObject=stream
    await video.play()
    if(n!==camToken)return
    canvas.hidden=false;$('target').disabled=$('seen').disabled=true
    $('status').textContent='Local webcam · Show one red card against a plain background.'
    $('source').textContent='WEBCAM + SIMULATED SENSORS'
  }catch{
    if(n===camToken){stopCamera();$('status').textContent='Camera unavailable. Using manual input. Check permission or use localhost.'}
  }
}
$('stop').onclick=stopCamera
function resetInputs(values={}){
  for(const [id,,,,d] of fields){
    if(d===undefined)$(id).checked=values[id]??true
    else $(id).value=values[id]??d
  }
}
for(const [label,values] of Object.entries({'Look left':{target:-65},'Near hand':{frontCm:17},'Low charge':{charge:12},'Stale data':{ageMs:340}})){
  const b=document.createElement('button');b.textContent=label
  b.onclick=()=>{stopCamera();resetInputs(values);render()}
  $('presets').append(b)
}
function simulated(){
  const s={}
  for(const [id,,a] of fields){
    if(a===undefined)s[id]=$(id).checked
    else $(id+'out').value=s[id]=Number($(id).value)
  }
  s.target=s.seen?s.target/100:null
  if(video.srcObject){
    s.target=null
    if(video.readyState>=2 && video.srcObject.active){
      ctx.drawImage(video,0,0,160,120)
      s.target=observe(ctx.getImageData(0,0,160,120).data,160,120)
    }else $('status').textContent='Camera feed interrupted. Stop and restart the camera.'
    $('targetout').value=s.target===null?'—':Math.round(100*s.target)
  }
  $('clock').textContent='SIM · '+s.ageMs+' ms'
  return decide(s)
}
function show(mode,why){
  if(mode!==screenMode){
    historyList.unshift(mode);historyList=historyList.slice(0,4)
    $('events').replaceChildren(...historyList.map(m=>{
      const tag=document.createElement('span');tag.textContent=m;return tag
    }))
    screenMode=mode
    $('mode').textContent=mode
    const dx=mode.endsWith('LEFT')?-10:mode.endsWith('RIGHT')?10:0
    const sy=['REST','BLINK','FAULT'].includes(mode)?.12:1
    $('eyes').setAttribute('transform','translate('+dx+' 135) scale(1 '+sy+') translate(0 -135)')
    $('body').setAttribute('transform','rotate('+(mode==='TILT'?10:dx*.45)+' 290 150)')
    $('lamp').setAttribute('fill',mode==='FAULT'?'#d43421':'#f69342')
  }
  if($('why').textContent!==why)$('why').textContent=why
}
function receive(line){
  try{
    last=parsePacket(line,last?.t);arrival=performance.now();error=''
    $('packet').textContent=line
  }catch(e){error=e instanceof SyntaxError?'Malformed serial data':e.message}
}
function deviceView(){
  const age=last?Math.round(performance.now()-arrival):null
  const stale=age!==null && age>450
  const {tilt,spin,g}=sensorStats(last)
  const val=(n,u,d=0)=>Number.isFinite(n)?n.toFixed(d)+' '+u:n==='err'?'Error':'—'
  const metrics=[
    ['Static tilt',val(tilt,'°',1)],['Acceleration',val(g,'g',2)],
    ['Angular speed',val(spin,'°/s',1)],['Front',val(last?.front,'mm')],
    ['Below',val(last?.down,'mm')],['Red position',last?.card==='none'?'No red':val(last?.card,'',2)]]
  $('metrics').replaceChildren(...metrics.map(([label,value])=>{
    const row=document.createElement('div'),num=document.createElement('b')
    row.className='row';row.textContent=label;num.textContent=value;row.append(num);return row
  }))
  $('clock').textContent=age===null?'WAITING':age+' ms since receipt'
  $('connection').textContent=kind==='demo'?'Synthetic loop · 15 seconds · No hardware':
    error|| (stale?'Stream paused. Last readings shown.':last?'USB · Last received readings':'Select a port and wait for MOTH data.')
  if(error||stale)return show('FAULT',error||'No fresh USB packet for over 450 ms.')
  if(!last)return show('WAITING','Waiting for the first device packet.')
  show(last.pet,petLabels[last.pet])
}
function render(){
  if(kind==='manual'){const r=simulated();show(r.mode,r.why)}
  else deviceView()
}
function switchTo(next){
  usbToken++
  if(reader)reader.cancel().catch(()=>{})
  stopCamera()
  kind=next;last=undefined;error='';historyList=[];screenMode='';playIndex=0
  $('packet').textContent='—'
  $('source').textContent={manual:'SIMULATED INPUTS',demo:'SYNTHETIC REPLAY',usb:'USB · BOARD ONLY'}[kind]
  for(const id of ['manual','usb','demo']){
    $(id).classList.toggle('selected',kind===id)
    $(id).setAttribute('aria-pressed',String(kind===id))
  }
  $('sim').hidden=kind!=='manual';$('device').hidden=kind==='manual'
  $('reset').hidden=kind!=='manual'
  if(kind==='demo')receive(JSON.stringify(sampleAt(playIndex++)))
  render()
}
$('usb').onclick=async()=>{
  if(port){error='Close the current USB connection first.';render();return}
  switchTo('usb')
  const ticket=usbToken
  let chosen,stream
  try{
    if(!navigator.serial)throw Error('Use desktop Chrome or Edge on localhost for Web Serial.')
    chosen=await navigator.serial.requestPort()
    if(ticket!==usbToken)return
    port=chosen
    await chosen.open({baudRate:115200})
    if(ticket!==usbToken)return
    reader=stream=chosen.readable.getReader()
    const decoder=new TextDecoder()
    const feed=lineReceiver(receive,msg=>{error=msg})
    while(ticket===usbToken){
      const {value,done}=await stream.read()
      if(done||ticket!==usbToken)break
      feed(decoder.decode(value,{stream:true}))
    }
    if(ticket===usbToken)error='USB stream closed. Reconnect to continue.'
  }catch(e){
    if(ticket===usbToken)error=e.name==='NotFoundError'?'No port selected. Connect again or exit.':'USB · '+e.message
  }finally{
    if(stream){stream.releaseLock();if(reader===stream)reader=null}
    if(chosen && port===chosen){
      try{await chosen.close()}catch{}
      port=null
    }
  }
}
$('demo').onclick=()=>switchTo('demo')
$('manual').onclick=$('disconnect').onclick=()=>switchTo('manual')
$('reset').onclick=()=>{resetInputs();switchTo('manual')}
window.addEventListener('pagehide',()=>switchTo('manual'))
setInterval(()=>{
  if(kind==='demo')receive(JSON.stringify(sampleAt(playIndex++)))
  render()
},100)
const parts=[
  ['Vision',180,55,'Color camera · forehead','Use a laptop webcam first. Later, the XIAO Sense camera can find a red card locally. It reports a horizontal coordinate and has no depth measurement.','Optional firmware feature'],
  ['Front',221,105,'Front range · visor edge','One VL53L1X measures a narrow forward region. Give it a clear optical opening. Check for reflections from the shell and wings. A single reading cannot cover an entire room.','Optional pair · D0 shutdown'],
  ['IMU',167,154,'Motion · rigid central frame','Mount the LSM6DSOX flat with Z pointing up. It measures acceleration and rotation. Tilt from gravity only makes sense while the body is nearly still.','First physical test · I²C'],
  ['Below',180,216,'Down range · belly','A second VL53L1X looks down through a separate aperture. Test on a stand over a flat surface. A later PMW3901 can sense floor motion if the texture and lighting are suitable.','Range pair · D1 shutdown / flow planned'],
  ['Wing',129,96,'Crank and fold joints','A Hall sensor could count a magnet passing once per crank revolution. Add a separate position switch at each folding joint to observe both sides. A pulse alone cannot prove the wings unfolded.','Planned · simulated rpm only'],
  ['Power',210,185,'Power · close to the center','Use USB for the current prototype. For a later rig, log bus voltage and current with a calibrated shunt monitor. Choose the battery after measuring power, mass and lift.','Planned · simulated charge only']
]
function choose(i){
  const [,,,title,desc,state]=parts[i]
  $('partTitle').textContent=title;$('partText').textContent=desc;$('partStatus').textContent=state
  for(const id of ['pins','parts'])Array.from($(id).children).forEach((b,j)=>{
    b.classList.toggle('selected',i===j);b.setAttribute('aria-pressed',String(i===j))
  })
}
parts.forEach(([label,x,y],i)=>{
  for(const id of ['pins','parts']){
    const b=document.createElement('button');b.onclick=()=>choose(i)
    b.textContent=id==='pins'?i+1:(i+1)+' · '+label
    if(id==='pins'){
      b.style.left=x/3.6+'%';b.style.top=y/2.6+'%';b.setAttribute('aria-label',label)
    }
    $(id).append(b)
  }
})
choose(0);switchTo('manual')
