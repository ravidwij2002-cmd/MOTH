import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {TAU,PI,A,mechanism,chord} from './model.mjs'
const {cos,sin}=Math
export function world(host) {
 const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 r.setPixelRatio(Math.min(window.devicePixelRatio,1.7))
 host.prepend(r.domElement)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-225,225,150,-150,1,6800)
 const controls=new OrbitControls(camera,r.domElement)
 controls.enablePan=false;controls.minZoom=.42;controls.maxZoom=3.5
function group(p){const a=new T.Group();p.add(a);return a}
function mt(c,m=0,rough=.44,opacity=1){
 return new T.MeshStandardMaterial({color:c,metalness:m,roughness:rough,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide})
}
function make(p,geo,col,x=0,y=0,z=0){
 const a=new T.Mesh(geo,col.isMaterial?col:mt(col));p.add(a);a.position.set(x,y,z);return a
}
const box=(p,c,x,y,z,w,h,d)=>make(p,new T.BoxGeometry(w,h,d),c,x,y,z)
function round(p,c,x,y,z,w,h,d){
 const a=make(p,new T.SphereGeometry(1,48,32),c,x,y,z);a.scale.set(w,h,d);return a
}
function disk(p,c,x,y,z,rad,h){
 const a=make(p,new T.CylinderGeometry(rad,rad,h,40),c,x,y,z);a.rotation.x=Math.PI/2;return a
}
function tube(p,c,points,width=.3){
 const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
 return make(p,new T.TubeGeometry(path,34,width,8,false),c)
}
const gold=mt(0xd4a15b,.52),steel=mt(0xa7bab8,.52),carbon=mt(0x16292e,.25),visor=mt(0x102e33,.32,.21),glass=mt(0x184258,.35,.13),green=mt(0x73ffc4)
green.emissive.set(0x208556)
scene.add(new T.HemisphereLight(0xfffcf6,0xb5c9c4,1.87))
for(const [x,y,z,l] of [[-60,80,70,2.1],[70,20,-90,2.3],[90,-60,0,.7]]){
 const a=new T.DirectionalLight(0xfff8ec,l);a.position.set(x,y,z);scene.add(a)
}
const bird=group(scene),cover=group(bird)
const [rx,ry,rz]=[29.92,25.52,37.4]
round(cover,mt(0xffe6c6,.18),0,0,0,rx,rz,ry)
round(cover,gold,0,4,16,24,17,11.4)
round(cover,visor,0,4,16.9,23.5,16.1,11.3)
for(let sign of [-1,1]){
 round(cover,green,sign*9.2,0,27,2.35,5.3,1.1)
 round(cover,carbon,sign*10,-34,1,6,5,7)
 round(cover,gold,sign*23,20,0,6,6,6)
 round(cover,carbon,sign*23,20,4,4,4,3)
 for(let i=0;i<3;i++)round(cover,carbon,sign*(3+i*2.7),-20,21-i*.4,.65,1.5,.6)
}
disk(cover,steel,0,10,27.7,3.8,1)
disk(cover,glass,0,10,28.5,2.9,.8)
box(cover,carbon,0,-13,24,9,3.6,1)
for(let s of [-1,1])disk(cover,glass,s*2,-13,24.7,1,.6)
const V=(x,y,z)=>new T.Vector3(x,y,z)
function path(p,count,col,alpha=1){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
 const line=new T.Line(geo,new T.LineBasicMaterial({color:col,opacity:alpha,transparent:alpha<1}))
 p.add(line);line.frustumCulled=false
 return f=>{let pos=geo.attributes.position;for(let i=0;i<count;i++){const a=f(i/(count-1));pos.setXYZ(i,a.x,a.y,a.z)}pos.needsUpdate=true}
}
const trails=group(bird),flow=group(bird),arrows=group(bird)
const up=new T.ArrowHelper(V(0,1,0),V(-35,3,13),67,0x098575,11,7)
const down=new T.ArrowHelper(V(0,-1,0),V(35,0,13),67,0xc45d27,11,7)
arrows.add(up,down)
const wings=[]
const n=36,m=10
for(const sign of [-1,1]){
 const geo=new T.PlaneGeometry(1,1,n,m),colors=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const c=new T.Color().setHSL(.46+.31*Math.sin(i*.27+j*.51),.6,.72)
  colors.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const wing=make(bird,geo,new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.77,side:T.DoubleSide,depthWrite:false,shininess:85}))
 wing.frustumCulled=false
 let veins=[0,.21,.56,1,2,3,4].map(v=>({v,put:path(bird,38,v===0?0x183835:0x916943,v===0?1:.73)}))
 const spars=Array.from({length:12},()=>make(bird,new T.CylinderGeometry(.76,.84,1,7),gold))
 const guide=path(trails,97,0x128678,.66)
 const tip=round(bird,gold,0,0,0,2.4,2.4,2.4),latch=round(bird,carbon,0,0,0,2,2,2)
 // A reference fold path. Pitch and small out-of-plane motion are prescribed.
 function point(u,v,t,fold){
  const sweep=-A*cos(t)*(1-fold)-.54*fold
  const elev=(.285+.13*sin(2*t))*(1-fold)-1.12*fold
  const l=125.4*u,o=125.4*Math.max(u-.46,0)
  const radial=(l-o)*cos(elev)+o*cos(elev+fold*2.83)
  const y=(l-o)*sin(elev)+o*sin(elev+fold*2.83)
  const tw=1.02*Math.tanh(3.1*sin(t-.09*u))*(1-fold)+.32*fold
  const c=chord(u)*1000,f=v*c
  const trail=-f*sin(tw)
  const drop=-f*cos(tw)-.075*c*sin(PI*v)
  return V(sign*(24.2+radial*cos(sweep)-trail*sin(sweep)+fold*12*u),
   21.12+y+drop*cos(elev)-7*u*u*(1-fold),radial*sin(sweep)+trail*cos(sweep)-40*fold*u)
 }
 guide(t=>point(1,0,TAU*t,0))
 const dir=V(0,1,0)
 wings.push((t,fold)=>{
  const q=(u,v)=>point(u,v,t,fold)
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const p=q(i/n,j/m)
    geo.attributes.position.setXYZ(j*(n+1)+i,p.x,p.y,p.z)
  }
  geo.attributes.position.needsUpdate=true;geo.computeVertexNormals()
  for(let {v,put} of veins)put(a=>v<=1?q(a,v):q((v-1)*.2+a*.19,a))
  spars.forEach((s,i)=>{const a=q(i/12,0),b=q((i+1)/12,0);s.position.lerpVectors(a,b,.5);s.scale.y=b.distanceTo(a);s.quaternion.setFromUnitVectors(dir,b.sub(a).normalize())})
  tip.position.copy(q(1,0));latch.position.copy(q(.46,0))
 })
}
const jets=Array.from({length:40},()=>round(flow,mt(0x278e80,0,.7,.53),0,0,0,.9,5,.9))
// In the drive view the x-z plane is shown from above, nose toward bottom.
const drive=group(scene),slide=group(drive),rotor=group(drive)
const rings=[]
function hub(p,x,y,z,rad,h,c){return make(p,new T.CylinderGeometry(rad,rad,h,52),c,x,y,z)}
function ring(p,x,y,z,rad,w,col){
 const q=make(p,new T.TorusGeometry(rad,w,8,66),col,x,y,z);q.rotation.x=PI/2;return q
}
const dark=mt(0x143a37,.2),rust=mt(0xc16e34,.4)
box(drive,mt(0xbdd1c8,.2),0,-3,0,63,1,29)
hub(drive,0,-1,0,8,2,dark)
hub(rotor,0,.2,0,6.6,.7,gold)
ring(rotor,0,.6,0,5.22,.13,carbon)
hub(rotor,0,.66,0,.65,.3,carbon)
box(rotor,rust,0,1,2.61,1.0,.6,5.22)
hub(rotor,0,2.1,5.22,.67,3.8,carbon);hub(rotor,0,4.2,5.22,.54,.42,gold)
for(let s of [-1,1]){
 // slotted yoke, joined by crossbars to the two racks
 box(slide,mt(0x1b8c81,.28),0,2.45,s*1.35,13.8,1.3,1.0)
 box(slide,dark,s*12.1,2.45,0,10.6,1.32,3.7)
 box(slide,mt(0x16877a,.3),s*17.6,2.45,0,1.2,1.32,17)
 for(let k=-8;k<=8;k++)box(slide,steel,s*17.95,3.16,k,.48,.12,.19)
 for(let q of [-1,1])box(drive,dark,s*16.36,.1,q*9,2,.8,4)
 let g=group(drive);g.position.x=s*24.2
 hub(g,0,2.45,0,5.88,1.32,steel)
 ring(g,0,3.24,0,5.96,.12,gold)
 for(let i=0;i<8;i++)hub(g,4*cos(i*PI/4),3.16,4*sin(i*PI/4),.65,.24,dark)
 hub(g,0,3.6,0,2,1.05,carbon);hub(g,0,4.4,0,.75,.9,rust)
 box(g,gold,9*s,4.2,0,15,.72,1.35)
 round(g,rust,16.5*s,4.24,0,1,1,1)
 rings.push({g,s})
 const put=path(drive,40,0x13796c)
 put(u=>V(s*(24.2+16.5*cos(A*(2*u-1))),.1,16.5*sin(A*(2*u-1))))
}
// Model room in millimetres. Lower plane is a table rather than ground terrain.
const room=group(scene),wind=group(room)
function wood(){
 const c=document.createElement('canvas');c.width=1024;c.height=512
 const ctx=c.getContext('2d');ctx.fillStyle='#d5a779';ctx.fillRect(0,0,1024,512)
 for(let i=0;i<540;i++){
  ctx.beginPath();ctx.strokeStyle=i%3?'#83492516':'#fffce534'
  for(let j=0;j<=1024;j+=8)ctx.lineTo(j,i+2.3*sin(j*.015+i*.073)+1.4*sin(j*.027+i*.04))
  ctx.stroke()
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map:tex,roughness:.72})
}
const timber=wood()
box(room,timber,0,-23,0,2600,46,1580)
box(room,0xe2e6df,0,580,-1150,4800,3200,30)
box(room,0xaccdc4,0,-560,-550,5200,18,5200)
box(room,0xb7d2c8,-1750,520,0,32,2800,4700)
box(room,new T.MeshBasicMaterial({color:0xc9e7ef}),-390,870,-1110,1840,1460,19)
for(let i=0;i<14;i++){
 const x=-1300+i*135
 round(room,0x8cb4a5,x,212+73*sin(i*.4),-1085,100,202+70*cos(i*2.2),20)
}
for(let x of [-1310,-850,-390,70,530])box(room,0xfffcf1,x,870,-1040,32,1470,64)
for(let y of [140,880,1600])box(room,0xfff9e9,-390,y,-1040,1870,36,64)
box(room,timber,-390,117,-1000,1950,38,195)
for(let i=0;i<3;i++){
 const a=group(room);a.position.set(-720,21+i*44,-420);a.rotation.y=.05*i-.13
 box(a,[0x315e56,0xcc7740,0x416174][i],0,0,0,365,43,265)
 box(a,0xfff2d5,-6,0,2,349,32,265)
}
const pot=group(room);pot.position.set(755,0,-480)
make(pot,new T.CylinderGeometry(106,73,170,28),mt(0xb36a45),0,85,0)
hub(pot,0,170,0,99,5,0x422f23)
for(let i=0;i<19;i++){
 let ang=i*2.4,d=86+64*sin(i*4),h=250+140*(1+sin(i))
 const top=V(d*cos(ang),h,d*sin(ang))
 const branch=round(pot,[0x245e45,0x517949,0x73995a][i%3],top.x,h,top.z,33,102,18)
 branch.quaternion.setFromUnitVectors(V(0,1,0),V(top.x,120,top.z).normalize())
 tube(pot,0x286347,[[0,164,0],[top.x*.24,194,top.z*.35],top.toArray()],4)
}
hub(room,0,1,0,85,2,carbon);ring(room,0,2,0,76,2,gold)
for(let i=1;i<=6;i++)ring(room,0,1,0,100*i,.9,mt(0xfaf0d5,.1,.4,.7))
for(let s of [-1,1]){
 box(room,0x365957,s*610,605,-130,9,1210,9)
 for(let j=0;j<13;j++)box(room,j%2?0xd39954:0xfff7e4,s*610,100*j,-120,28,5,8)
}
const sh=document.createElement('canvas');sh.width=sh.height=96
const ct=sh.getContext('2d'),grad=ct.createRadialGradient(48,48,0,48,48,48)
grad.addColorStop(0,'#1c362eca');grad.addColorStop(1,'#1c362e00');ct.fillStyle=grad;ct.fillRect(0,0,96,96)
const shadow=make(room,new T.PlaneGeometry(320,130),new T.MeshBasicMaterial({map:new T.CanvasTexture(sh),transparent:true,depthWrite:false}),0,4,0);shadow.rotation.x=-PI/2
const streaks=Array.from({length:36},()=>box(wind,new T.MeshBasicMaterial({color:0xfffdec,transparent:true,opacity:.74}),0,0,0,76,3,3))
let mode=0,view=0
function resize(){
 let w=host.clientWidth,h=host.clientHeight
 if(!w||!h)return
 r.setSize(w,h,false)
 let aspect=w/h,scale=mode===1?Math.max(33,47/aspect):mode===3?Math.max(895,935/aspect):Math.max(139,174/aspect)
 Object.assign(camera,{top:scale,bottom:-scale,left:-scale*aspect,right:scale*aspect})
 camera.updateProjectionMatrix()
}
function perspective(i,j){
 mode=i;view=j
 const aim=mode===3?V(0,545,0):V(0,mode===1?0:10,0)
 const ray=[V(.39,.90,1),V(0,.01,1),V(0,1,.002),V(1,.04,.01)][j]
 camera.position.copy(aim).addScaledVector(ray.normalize(),mode===3?2800:580)
 camera.zoom=1;controls.target.copy(aim);controls.update();resize()
}
function draw({t,fold=0,m,p,windSpeed=0,tr=true,air=true,force=true,cycle=0}){
 drive.visible=mode===1;room.visible=mode===3
 bird.visible=!drive.visible;trails.visible=tr&&mode===0;flow.visible=air&&mode!==2&&m.f>0
 arrows.visible=force&&mode!==2
 if(mode===1){
  const kin=mechanism(t);rotor.rotation.y=t;slide.position.z=kin.slider
  for(const {g,s} of rings)g.rotation.y=-s*kin.sweep
 }else{
  const area=mode===3
  bird.position.set(area?p.x*1000:0,area?41+p.h*1000:0,0)
  const bank=mode===2?0:m.bank*PI/180
  bird.rotation.z=-bank;arrows.rotation.z=bank
  up.setDirection(V(sin(bank),cos(bank),0))
  const scale=area?2.45:1
  down.setLength(58*scale,10*scale,6*scale);up.visible=m.ratio>0
  up.setLength(Math.min(104,58*m.force/m.weight)*scale,10*scale,6*scale)
  for(let f of wings)f(t,fold)
  for(let i=0;i<jets.length;i++){
    let q=(i*.373+cycle*.78)%1
    jets[i].position.set((i%2?1:-1)*(51+63*((i*23%59)/59)+14*q),20-q*119,39*sin(i*153))
    jets[i].material.opacity=.55*sin(q*PI)
  }
  if(area){
    shadow.position.x=p.x*1000;shadow.material.opacity=.85/(1+p.h*3)
    wind.visible=air&&windSpeed!==0
    streaks.forEach((v,i)=>v.position.set((((i*.261+windSpeed*p.t*.53)%1+1)%1-.5)*1560,60+1200*(.731*i%1),230*sin(i*147)))
  }
 }
 r.render(scene,camera)
}
new ResizeObserver(resize).observe(host)
return {draw,perspective,controls,camera,resize,canvas:r.domElement,render:()=>r.render(scene,camera)}
}
