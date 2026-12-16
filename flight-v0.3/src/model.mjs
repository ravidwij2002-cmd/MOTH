// SI units in mechanics. Geometry renderer uses mm. All targets are replaceable.
export const PI=Math.PI,TAU=2*PI,R=.1254,A=.87,g=9.81
export const chord=u=>.044*(.07+1.08*Math.sin(PI*u)**.68)
export function geometry(n=4096){
 let area=0,I=0
 for(let j=0;j<n;j++){
  const u=(j+.5)/n,da=2*chord(u)*R/n
  area+=da;I+=da*(u*R)**2
 }
 return {area,I,re:Math.sqrt(I/area)}
}
export const geo=geometry()
export const shell=4*PI/3000*(29.92*25.52*37.4-28.42*24.02*35.9)*1.24
export const masses=[
 ['U1 · XIAO Sense + camera',4,'Published · no antenna'],
 ['U2 · Adafruit 4438 IMU',1.7,'Published'],
 ['U3 + U4 · Pololu 3415 pair',1,'Published · no headers'],
 ['Eyes, resistors and carriers',.3,'Allowance'],
 ['Wiring and connectors',.8,'Allowance'],
 ['Power conversion and motor driver',1.2,'Allowance'],
 ['Flight sensing and control reserve',1,'Allowance'],
 ['Battery',5,'Allowance'],
 ['Drive motor',4,'Allowance'],
 ['Transmission and yoke',2.5,'Allowance'],
 ['Two membrane wings and spars',2.6,'Allowance'],
 ['Hinges, pitch flexures and locks',1.4,'Allowance'],
 ['Frame, mounts and feet',2.5,'Allowance'],
 ['Light outer skin',1.5,'Allowance'],
 ['Adhesives and small hardware',.5,'Allowance']
]
export const initial=()=>masses.map(a=>a[1])
export const sum=a=>a.reduce((x,y)=>x+y,0)
export function model({mass=30,f=24,rho=1.2,C=1.30,bank=0}={}){
 const b=bank*PI/180,omega=TAU*f*A,tip=omega*R
 const weight=mass*g/1000,q=rho*omega**2*geo.I/4,force=C*q
 const up=force*Math.cos(b),lateral=force*Math.sin(b)
 return {mass,f,rho,C,bank,q,tip,force,up,lateral,weight,ratio:up/weight,
  required:q>0?weight/(q*Math.cos(b)):Infinity,a0:1000*(up-weight)/mass}
}
export const reset=()=>({x:0,h:.25,vx:0,vy:0,t:0,stop:''})
// Two translational axes, a prescribed bank, fixed mean wing force and
// an assumed body drag area. Stops at the edge of a notional test volume.
export function step(p,m,air,dt){
 if(p.stop)return
 const k=.5*m.rho*.003*1000/m.mass
 const u=air-p.vx, v=-p.vy, rel=Math.hypot(u,v)
 p.vx+=(1000*m.lateral/m.mass+k*rel*u)*dt
 p.vy+=(m.a0+k*rel*v)*dt
 p.x+=dt*p.vx;p.h+=dt*p.vy;p.t+=dt
 if(p.h<=0){p.stop='Floor contact';p.h=0}
 else if(p.h>=1.2){p.stop='Upper limit';p.h=1.2}
 else if(Math.abs(p.x)>=.6){p.stop='Side limit';p.x=Math.sign(p.x)*.6}
 else if(p.t>=4-1e-8){p.stop='Four seconds';p.t=4}
}
export const mechanism=t=>({sweep:-A*Math.cos(t),slider:6*A*Math.cos(t),pinX:6*A*Math.sin(t),twist:1.02*Math.tanh(3.1*Math.sin(t))})
