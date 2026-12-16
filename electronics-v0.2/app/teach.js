const $=s=>document.getElementById(s)
const names=['Rest','Left wink','Right wink','Both eyes']
const d2=(a,b)=>a.reduce((s,n,i)=>s+(n-b[i])**2,0)
const pose=(x,y)=>{
 const a=Math.sin(x*Math.PI/180),b=Math.sin(y*Math.PI/180)
 return [a,b,Math.sqrt(Math.max(0,1-a*a-b*b))]
}
const defaults=()=>[[0,0],[-16,0],[16,0],[0,16]].map(p=>pose(...p))
let centers=defaults(),info='Starter examples loaded',port=null,stream=null,serial=false,token=0,stamp=0,ready=false
function enable(enabled){
 for(const b of $('teach').children)b.disabled=!enabled
}
function display(bits,label,data){
 $('result').textContent=label
 $('readout').textContent=data
 ;[...$('eyes').children].forEach((el,i)=>el.classList.toggle('on',!!(bits&(1<<i))))
}
function simulate(i=-1){
 if(serial)return
 const x=+$('tx').value,y=+$('ty').value
 $('vx').textContent=x+'°';$('vy').textContent=y+'°'
 const p=pose(x,y)
 if(i===4){centers=[null,null,null,null];info='Cleared'}
 else if(i>=0){
  if(p[2]<=.90631)info='Too far from level'
  else if(centers.some((c,j)=>i!==j && c && d2(c,p)<.0324))info='Too similar. Move farther from the other poses.'
  else{centers[i]=p;info='Saved '+names[i]}
 }
 let k=-1,best=.0121
 if(p[2]>.90631&&centers.every(Boolean))centers.forEach((v,j)=>{if(d2(p,v)<best){best=d2(p,v);k=j}})
 const saved=centers.map((s,i)=>s?names[i]:'—').join(' / ')
 display(Math.max(0,k),p[2]<=.90631?'Tilt limit':k<0?'Unknown pose':names[k],info+'\n'+saved+'\nGravity   '+p.map(v=>v.toFixed(2)).join('  ')+' g')
}
function mode(usb){
 serial=usb;ready=false;stamp=0
 $('demo').hidden=usb;$('usb').classList.toggle('active',usb);$('sim').classList.toggle('active',!usb)
 $('usb').disabled=usb
 $('live').textContent=usb?'Device telemetry':'Simulated eye output'
 $('usbmsg').textContent=usb?'Choose a board running MOTH 0.2.':'Simulated IMU · no device required'
 enable(!usb)
 if(usb)display(0,'Waiting','Waiting for device data')
 else simulate()
}
function disconnect(){token++;if(stream)stream.cancel().catch(()=>{});mode(false)}
$('sim').onclick=disconnect
$('usb').onclick=async()=>{
 if(port)return
 const n=++token;mode(true)
 let device,reader
 try{
  if(!navigator.serial)throw Error('Use desktop Chrome over localhost for USB.')
  device=await navigator.serial.requestPort()
  if(n!==token)return
  port=device
  await device.open({baudRate:115200})
  if(n!==token)return
  reader=stream=device.readable.getReader()
  const decoder=new TextDecoder()
  let text='',prev
  while(n===token){
   const {value,done}=await reader.read()
   if(done||n!==token)break
   text+=decoder.decode(value,{stream:true})
   let pieces=text.split('\n');text=pieces.pop()
   if(text.length>1024)text=''
   for(let line of pieces){
    let p
    try{p=JSON.parse(line)}catch{continue}
    if(!p||p.v!==1||!Number.isInteger(p.t)||p.t===prev||!Number.isInteger(p.eyes)||p.eyes<0||p.eyes>3||
      !Number.isInteger(p.mask)||p.mask<0||p.mask>15||!Number.isInteger(p.cue)||p.cue< -1||p.cue>3||
      typeof p.train!=='string'||typeof p.pet!=='string')continue
    stamp=performance.now();prev=p.t;ready=true
    enable(p.train!=='SAMPLING')
    $('usbmsg').textContent='Live board · Simulator disconnects USB. Training writes one character per click.'
    display(p.eyes,p.pet==='IDLE'?(names[p.cue]||'No learned match'):p.pet,
     'Training   '+p.train+'\n'+names.map((s,j)=>p.mask&(1<<j)?s:'—').join(' / ')+'\nCue   '+(names[p.cue]||'—')+'\nEye bits   '+p.eyes)
   }
  }
  if(n===token)throw Error('Stream closed. Select Simulator, then reconnect.')
 }catch(err){
  if(n===token){mode(false);$('usbmsg').textContent=err.message+' Simulator selected.'}
 }finally{
  if(reader){reader.releaseLock();if(stream===reader)stream=null}
  if(device&&device===port){try{await device.close()}catch{}port=null}
 }
}
setInterval(()=>{
 if(serial&&ready&&performance.now()-stamp>500){ready=false;enable(false);display(0,'No fresh packet','Display paused. Physical LED state unknown.')}
},120)
async function teach(i){
 if(!serial)return simulate(i)
 if(!port?.writable||!ready)return
 let writer
 try{
  writer=port.writable.getWriter()
  await writer.write(new TextEncoder().encode(i===4?'x':String(i)))
 }catch{ $('usbmsg').textContent='Could not send. Reconnect USB.' }
 finally{writer?.releaseLock()}
}
;[...$('teach').children].forEach((b,i)=>b.onclick=()=>teach(i))
$('tx').oninput=$('ty').oninput=()=>simulate()
$('flat').onclick=()=>{$('tx').value=$('ty').value=0;simulate()}
$('example').onclick=()=>{centers=defaults();info='Starter examples loaded';$('tx').value=-16;$('ty').value=0;simulate()}
window.addEventListener('pagehide',disconnect)
simulate()
