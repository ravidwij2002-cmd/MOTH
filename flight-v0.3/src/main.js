import {world} from './world.js'
import {PI,TAU,model,mechanism,geo,step,reset,masses,initial,sum,shell} from './model.mjs'
const $=s=>document.getElementById(s)
const stages=[
 ['Sweep and twist','Watch from above. Each spar sweeps almost 100° in a full stroke. The flexible membrane turns around the spar near each reversal. Green shows assumed mean wing force, orange shows weight.'],
 ['From spin to sweep','A crank pin runs in a slot. Its sliding yoke carries two toothed bars. These turn the two shoulder gears in opposite directions. The gold arms represent wing roots. Pitch circles and rack marks are schematic.'],
 ['Open before flapping','The shoulders lift as the outer panels swing out around the dark joints, 46% along the spars. Locking, clearance and folding actuators still need a mechanical design. Switch to Wingbeat to flap.'],
 ['Release in a room','Start 25 cm above a tabletop with zero velocity. This is a fixed-bank force experiment. Drag affects the body. Wing aerodynamics in a gust, trim and stabilization remain unmodeled. Change any input to restart.']
]
let mode=0,view=0,playing=true,cycle=.18,p=reset(),m,mm=initial(),air=0,simTime=0
const fields=[['freq','Beat · Hz',0,32,.5,24],['co','Effective C',.2,2,.01,1.30],['rho','Air · kg/m³',.9,1.3,.01,1.2],['bank','Bank · °',-15,15,1,0],['wind','Draft · m/s',-3,3,.1,0]]
fields.forEach(([id,label,a,b,k,d])=>{
 $('knobs').insertAdjacentHTML('beforeend','<label>'+label+'<output id="'+id+'N"></output><input type="range" min="'+a+'" max="'+b+'" step="'+k+'" value="'+d+'" id="'+id+'"></label>')
 $(id).oninput=()=>{update();if(mode===3)restart()}
})
masses.forEach(([label,a,s],i)=>{
 $('massPanel').insertAdjacentHTML('beforeend','<label><span>'+label+'<small>'+s+' · '+a.toFixed(2)+' g</small></span><input id="g'+i+'" aria-label="'+label+'" type="number" step=".01" min="0" max="200" value="'+a+'">g</label>')
 const field=$('g'+i)
 field.oninput=()=>{mm[i]=Math.min(200,Math.max(0,+field.value||0));update();if(mode===3)restart()}
 field.onchange=()=>field.value=mm[i]
})
const num=(v,n=2)=>Number.isFinite(v)?v.toFixed(n):'—'
function update(){
 const mass=sum(mm),electron=sum(mm.slice(0,7))
 for(let [id] of fields)$(id+'N').value=$(id).value
 air=+$('wind').value
 m=model({mass:mass||.01,f:+$('freq').value,C:+$('co').value,rho:+$('rho').value,bank:+$('bank').value})
 $('metrics').innerHTML=[['Total mass',num(mass)+' g'],['Electronics',num(electron)+' g'],['Weight',num(mass*.00981,4)+' N'],['Required C',mass?num(m.required,3):'—']].map(([l,v])=>'<div><small>'+l+'</small><b>'+v+'</b></div>').join('')
 const groups=[['Electronics',electron,'#106655'],['Battery',mm[7],'#b88843'],['Motor + drive',mm[8]+mm[9],'#456990'],['Wings + hinges',mm[10]+mm[11],'#916491'],['Body + fixings',sum(mm.slice(12)),'#955440']]
 $('breakdown').textContent='Sensor boards and controller '+num(sum(mm.slice(0,3)))+' g · Electronics with wiring, eyes, driver and control reserve '+num(electron)+' g.'
 $('bars').innerHTML=groups.map(([l,n,c])=>'<span style="background:'+c+';width:'+n/(mass||1)*100+'%"></span>').join('')
 $('legend').innerHTML=groups.map(([l,n,c])=>'<span class="key" style="border-left:4px solid '+c+'">'+l+' '+num(n)+' g</span>').join('')
 $('skin').textContent='If the 1.5 mm design allowance became a continuous PLA shell, it would add '+num(shell)+' g in place of the skin. With other current entries unchanged that gives '+num(mass-mm[13]+shell)+' g. No openings or visor cutouts are deducted.'
 $('notice').textContent=!mass?'Enter a nonzero mass to run the test.':mode===2?'No lift during deployment. The numbers below are open-wing targets.':mode===1?'Crank radius 5.22 mm. Gear pitch radius 6 mm. This layout needs 60.4 mm across the pitch circles. The body offers about 46 mm here. Packaging remains unresolved.':(m.ratio>=1?'Calculated vertical force meets weight under these assumptions.':'Calculated vertical force falls short of weight.')+' The coefficient is unknown. This is not a flight prediction.'
 const inertia=mm[10]/2000*geo.re**2
 const torque=inertia*.87*(TAU*m.f)**2,work=inertia*(.87*TAU*m.f)**2
 $('inertia').textContent='At '+num(m.f,1)+' Hz, the '+num(mm[10])+' g wing pair implies about '+num(torque,3)+' N·m peak inertial torque per root. If no wing kinetic energy is recovered between strokes, repeatedly accelerating the two wings would require '+num(2*m.f*work,2)+' W, before aerodynamic and transmission losses. This estimate assumes mass follows wing area. It is not motor or battery power measured on a rig.'
 if(!mass)playing=false
 dirty=true
}
function replaceMass(values){mm=values;mm.forEach((v,i)=>$('g'+i).value=v);update()}
function preset(k){
 fields.forEach(([id,,,,,d])=>$(id).value=d)
 if(k==='breeze')$('wind').value=2.4
 if(k==='thin')$('rho').value=1.05
 const v=initial()
 if(k==='heavy')v[13]=+shell.toFixed(2)
 replaceMass(v);restart()
}
for(let id of ['base','heavy','breeze','thin'])$(id).onclick=()=>preset(id)
$('restore').onclick=()=>{replaceMass(initial());restart()}
$('csv').onclick=()=>{
 const rows=[['Item','Current g','Starting g','Starting basis'],...masses.map(([l,g,b],i)=>[l,mm[i],g,b]),['Electronics subtotal',sum(mm.slice(0,7)).toFixed(3)],['All up mass',sum(mm).toFixed(3)],...fields.map(([id,l])=>[l,$(id).value])]
 const url=URL.createObjectURL(new Blob([rows.map(row=>row.map(s=>'"'+s+'"').join(',')).join('\n')],{type:'text/csv'}))
 const a=document.createElement('a');a.href=url;a.download='MOTH-mass.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
let dirty=true,stage
try{stage=world($('stage'))}catch(e){$('stage').insertAdjacentHTML('beforeend','<p>Enable WebGL 2 for the animated assembly. The mass and force calculator remains available.</p>')}
stage?.controls.addEventListener('change',()=>dirty=true)
new ResizeObserver(()=>dirty=true).observe($('stage'))
function perspective(i){
 view=i;stage?.perspective(mode,i)
 ;[...$('views').children].forEach((b,k)=>b.classList.toggle('active',i===k));dirty=true
}
function restart(){
 cycle=mode===0?.18:0;p=reset();simTime=0;playing=!!sum(mm);dirty=true
}
function select(i){
 mode=i
 ;[...$('modes').children].forEach((b,k)=>b.classList.toggle('active',i===k))
 $('number').textContent='0'+(i+1)+'   /   '+['Wing kinematics','Transmission study','Folding sequence','Environment'][i]
 $('title').textContent=stages[i][0];$('desc').textContent=stages[i][1]
 $('trails').parentElement.hidden=i!==0
 $('air').parentElement.hidden=$('forces').parentElement.hidden=i===1||i===2
 $('wind').parentElement.hidden=i!==3;$('breeze').hidden=i!==3
 $('bank').parentElement.hidden=i===2||i===1
 $('knobs').hidden=$('try').hidden=i===2
 perspective([0,2,0,1][i]);restart();update()
}
;[...$('modes').children].forEach((b,i)=>b.onclick=()=>select(i))
;[...$('views').children].forEach((b,i)=>b.onclick=()=>perspective(i))
$('restart').onclick=restart
$('play').onclick=()=>{if(mode===3&&p.stop||mode===2&&cycle>=1)restart();else if(sum(mm))playing=!playing;dirty=true}
for(let id of ['trails','air','forces'])$(id).onchange=()=>dirty=true
function toTime(t){
 if(t<p.t-1e-8)p=reset()
 while(!p.stop&&p.t+1/240<=t+1e-9)step(p,m,air,1/240)
 simTime=p.stop?p.t:t
 cycle=p.t*m.f/24
 if(p.stop)playing=false
}
$('seek').oninput=()=>{playing=false;dirty=true;if(mode===3&&sum(mm))toTime(4*+$('seek').value/1000);else cycle=+$('seek').value/1000}
function describe(){
 const t=cycle*TAU,u=cycle%1,kin=mechanism(t)
 const key=Math.abs(Math.sin(t))<.17?'Stroke reversal':u<.5?'Forward sweep':'Return sweep'
 const story=mode===0?[key, key==='Stroke reversal'?'The spar slows while the membrane rotates. Lift can vary sharply here.':'The leading spar moves first. The trailing film changes pitch to redirect air downward.']:
 mode===1?['One revolution = one wingbeat','Gold crank → sliding slot → two opposed racks → mirrored shoulders.']:
 mode===2?[u<.4&&cycle<1?'Raise shoulders':cycle<.95?'Extend panels':'Open position','Separate fold joints are illustrated. No flight forces are assumed here.']:
 [p.stop||'Free release','Green is wing force. Orange is gravity. Each mark on the uprights represents 10 cm.']
 $('phase').textContent=story[0];$('story').textContent=story[1]
 $('play').textContent=playing?'Pause':(mode===3&&p.stop||mode===2&&cycle>=1)?'Replay':'Play'
 $('seek').value=Math.round(1000*(mode===3?p.t/4:mode===2?cycle:u))
 let live=mode===0?'Sweep '+num(kin.sweep*180/PI,1)+'°  ·  Root twist '+num(kin.twist*180/PI,1)+'°\nPeak tip speed '+num(m.tip,1)+' m/s':
 mode===1?'Pin offset '+num(kin.slider)+' mm\nShaft '+num(m.f*60,0)+' rpm · arms ±49.85°':
 mode===2?'Panel joint · 57.7 mm from root\nOpen spar length · 125.4 mm':
 'Time '+num(p.t)+' s · clearance '+num(p.h*100,1)+' cm\nDrift '+num(p.x*100,1)+' cm · climb '+num(p.vy)+' m/s'
 if(mode!==2)live+='\nVertical '+num(m.up,3)+' N · '+num(m.ratio*100,1)+'% of weight'
 $('live').textContent=sum(mm)?live:'Enter mass below'
 const f=Math.min(1,Math.max(0,cycle)),smooth=f*f*(3-2*f)
 stage?.draw({t:mode===2?PI/2:t,fold:mode===2?1-smooth:0,m,p,windSpeed:air,tr:$('trails').checked,air:$('air').checked,force:$('forces').checked,cycle})
}
select(0)
let last=0
function animate(now){
 const dt=Math.max(0,Math.min(.07,(now-last)/1000))*+$('speed').value;last=now
 if(playing){
  if(mode===3)toTime(simTime+dt)
  else if(mode===2){cycle=Math.min(1,cycle+dt/4);if(cycle===1)playing=false}
  else cycle+=dt*(m.f/24)/2.4
  dirty=true
 }
 if(dirty){describe();dirty=false}
 requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
