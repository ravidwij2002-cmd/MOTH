import {world} from '../src/world.js'
import {PI,TAU,model,step,reset,mechanism} from '../src/model.mjs'
let w=world(document.querySelector('#stage')),out=document.createElement('canvas'),W=1280,H=720,ctx=out.getContext('2d')
out.width=W;out.height=H
function label(text,x,y,font,color){ctx.fillStyle=color;ctx.font=font;ctx.fillText(text,x,y)}
let presets=[['Release the wings','Unlock each shoulder, then open the outer panels. Check both locks before flapping.'],['Turn one crank','The crank pin slides in a slot. The two racks turn the shoulder gears in opposite directions.'],['Sweep and reverse','The membrane twists near each reversal. Air streaks show the intended flow direction.'],['Redirect the force','Tilting the net force introduces sideways acceleration. A separate steering system is still needed.'],['Release in still air','The test starts 25 cm above a tabletop. Motion uses an assumed force coefficient of 1.30.'],['Add a crosswind','A 2.4 m/s draft acts on the body. The wings have no gust response or stabilizing controller.']]
window.frame=(s,u,noLabels=false)=>{
 const mode=[2,1,0,0,3,3,0,0,1][s]
 let t=TAU*([.25,u*1.6,u*2,u*1.6,u*2.35,u*2][s]),fold=s===0?1-u*u*(3-2*u):0
 let m=model({bank:s===3?11*Math.sin(PI*u):0}),p=reset(),air=s===5?2.4:0
 for(let j=0;j<Math.floor(u*(s===4?695:480));j++)step(p,m,air,1/240)
 w.perspective(mode,s===1?2:0)
 const camera=w.camera,controls=w.controls
 const orbit=(x,y,z,tx,ty,tz,zoom)=>{
   camera.position.set(x+tx,y+ty,z+tz);controls.target.set(tx,ty,tz);camera.zoom=zoom;camera.updateProjectionMatrix();controls.update()
 }
 if(s===0)orbit(199-238*u,162+60*u,490,0,7,0,1.13)
 if(s===1)orbit(0,440,14+110*u,0,0,0,1.07)
 if(s===2)orbit(94*Math.cos(PI*u),530,86+130*u,0,-2,0,.91)
 if(s===3)orbit(455-480*u,80+110*u,310,0,9,0,.98)
 if(s>=4){
   const zoom=s===4?3.5-1.6*u:2.08-0.8*u
   orbit(230-410*u,390,2600,p.x*700,30+p.h*960,0,zoom)
 }
 if(s===6){t=TAU*u;orbit(0,600,0.2,0,0,0,.96)}
 if(s===7){t=TAU*u;orbit(114,350,380,0,13,0,1.03)}
 if(s===8){t=TAU*u;orbit(0,600,.1,0,0,0,1.13)}
 w.draw({t,fold,m,p,tr:s===2,windSpeed:air,air:s>=2&&s<=5,force:s===3,cycle:t/TAU})
 const grad=ctx.createRadialGradient(640,310,100,640,360,760)
 grad.addColorStop(0,'#fffef9');grad.addColorStop(1,'#d7e5df');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H)
 ctx.drawImage(w.canvas,0,0,W,H)
 if(!noLabels){
 ctx.fillStyle='#103532';ctx.fillRect(0,0,W,55);ctx.fillRect(0,H-103,W,103)
 label('P E T R O N E    /    M O T H',36,36,'bold 19px sans-serif','#fcf8ec')
 label('FLIGHT STUDY    /    0'+(s+1)+'   OF   06',921,35,'bold 17px monospace','#acd7c5')
 label(presets[s][0],34,660,'36px serif','#faf6e9')
 label(presets[s][1],36,697,'19px sans-serif','#daeee3')
 let text=['POSE STUDY    /    NO LIFT','CRANK    '+mechanism(t).slider.toFixed(2)+' mm','SLOW MOTION    /    24 Hz SCENARIO','PRESCRIBED BANK    '+m.bank.toFixed(1)+'°','GAP    '+(p.h*100).toFixed(0)+' cm','DRIFT    '+(p.x*100).toFixed(0)+' cm'][s]
 ctx.textAlign='right';label(text,W-36,656,'bold 17px monospace','#efd1a1');ctx.textAlign='left'
 ctx.fillStyle='#c48c4d';ctx.fillRect(0,613,W*((s+u)/6),4)
 }
 return out.toDataURL('image/jpeg',.944).split(',')[1]
}
