import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import layout from '../hardware/layout.json'
import details from './parts.js'
import './teach.js'
const $=s=>document.getElementById(s)
const V=(x,y,z)=>new T.Vector3(x,z,-y)
const host=$('scene'), r=new T.WebGLRenderer({alpha:true,antialias:true})
host.prepend(r.domElement)
r.setPixelRatio(Math.min(window.devicePixelRatio,2))
r.outputColorSpace=T.SRGBColorSpace
const scene=new T.Scene(),camera=new T.OrthographicCamera(-60,60,55,-55,.1,1200)
const controls=new OrbitControls(camera,r.domElement)
controls.enablePan=false;controls.minZoom=.42;controls.maxZoom=3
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
const cover=group(scene),ghost=group(scene),wings=group(scene),face=group(scene)
const [rx,ry,rz]=layout.r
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
round(ghost,mt(0x6ab8b6,.12,.43,.075),0,0,0,rx,rz,ry)
for(let i=0;i<3;i++){
 const pts=[]
 for(let a=0;a<6.31;a+=.1)pts.push(i===0?[rx*Math.cos(a),rz*Math.sin(a),0]:i===1?[rx*Math.cos(a),0,ry*Math.sin(a)]:[0,rz*Math.cos(a),ry*Math.sin(a)])
 tube(ghost,mt(0x438780,0,.5,.5),pts,.105)
}
for(const s of [-1,1]){
 const root=new T.Vector3(s*22,19,0)
 const top=new T.CubicBezierCurve3(root,new T.Vector3(s*58,33,-5),new T.Vector3(s*102,47,-2),new T.Vector3(s*103,35,0))
 const lower=new T.CubicBezierCurve3(root,new T.Vector3(s*44,-8,2),new T.Vector3(s*80,-21,5),new T.Vector3(s*103,35,0))
 const point=(u,v)=>top.getPoint(u).lerp(lower.getPoint(u),v).add(new T.Vector3(0,0,Math.sin(v*Math.PI)*Math.sin(u*Math.PI)*4))
 const geom=new T.PlaneGeometry(1,1,44,12),colors=[]
 for(let j=0;j<=12;j++)for(let i=0;i<=44;i++){
  const p=point(i/44,j/12)
  geom.attributes.position.setXYZ(j*45+i,p.x,p.y,p.z)
  const c=new T.Color().setHSL(.46+.32*Math.sin(i*.22+j*.45),.56,.74)
  colors.push(c.r,c.g,c.b)
 }
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals()
 make(wings,geom,new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.48,side:T.DoubleSide,depthWrite:false,shininess:80}))
 for(let v of [0,.16,.41,.69,1])tube(wings,v===0?gold:mt(0x967451,.1,.51,.5),Array.from({length:26},(_,j)=>point(j/25,v).toArray()),v===0?.55:.18)
 for(let u of [.38,.62,.82])tube(wings,mt(0xc79862,.1,.51,.5),[0,.25,.5,.75,1].map(v=>point(u+.10*v,v).toArray()),.13)
}
const assemblies=[],spreads=[[0,-23,18],[17,21,6],[-8,-24,-10],[2,0,-29],[-32,-11,0],[32,-11,0],[0,9,21],[-9,9,17],[9,9,17]]
const raygroup=[],frames=[],bounds=[]
function board(p,c,w,h,d=1){
 box(p,c,0,0,0,w,h,d)
 for(const s of [-1,1])for(let i=0;i<6;i++) {
   let x=s*(w/2-1),y=(i-2.5)*(h-3)/5
   disk(p,gold,x,y,0,.66,d+.08);disk(p,carbon,x,y,0,.34,d+.12)
 }
 for(let i=0;i<6;i++){
   const x=(i-2.5)*1.62
   box(p,gold,x,-h*.31,d/2+.24,.8,1,.3)
   box(p,0xcac8a7,x,-h*.31,d/2+.41,.8,.54,.24)
 }
}
layout.items.forEach(([ref,title,center,size,facing,color],i)=>{
 const a=group(scene);assemblies.push(a);a.position.copy(V(...center))
 const b=group(a);b.userData.key=i
 const [w,d,h]=size
 const edges=new T.EdgesGeometry(new T.BoxGeometry(w+.5,h+.5,d+.5))
 const frame=new T.LineSegments(edges,new T.LineBasicMaterial({color:0xb46625,transparent:true,opacity:.85}))
 a.add(frame);frames.push(frame)
 const bb=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w,h,d)),new T.LineBasicMaterial({color:0x26665a,transparent:true,opacity:.7}))
 a.add(bb);bounds.push(bb)
 if(i===0){
   const back=group(b);board(back,0x114f49,w,h,1.3);back.position.z=-4.5
   box(b,steel,0,0,-5.7,13,13,2.1)
   box(b,steel,0,8,-5.7,9,5,3.2)
   box(b,carbon,0,10.55,-5.7,7,.2,1.8)
   const f=group(b);board(f,0x194847,w-1,h-1);f.position.z=.2
   for(const s of [-1,1])box(b,carbon,s*5,0,-2.2,2,13,4)
   box(b,gold,0,-2,1,6,11,.4);box(b,carbon,0,3.2,2.4,9,9,3)
   disk(b,carbon,0,3.2,5,4.2,3.5);disk(b,steel,0,3.2,6.83,3.74,.45)
   disk(b,carbon,0,3.2,7.1,3.35,.24);disk(b,glass,0,3.2,7.32,2.55,.18)
   disk(b,0x9de8e5,-.88,4.12,7.44,.55,.09)
   box(b,steel,-4,-5,1.4,2.2,2.8,1.1);disk(b,carbon,-4,-5,2,.5,.1)
 }else if(i===1){
   b.rotation.x=-Math.PI/2
   board(b,color,w,d,1.25)
   box(b,carbon,0,0,1.15,3.4,2.7,.98);disk(b,gold,-.95,.68,1.7,.26,.1)
   for(let s of [-1,1]){box(b,0xfbf6df,s*10,0,1.43,5,6.2,1.55)
    box(b,carbon,s*12.6,0,1.45,.2,4.4,1)
    box(b,carbon,s*5,0,1.25,2.2,3.6,1.1)}
 }else if(i<4){
   if(i===3)b.rotation.x=Math.PI/2
   board(b,color,18,13,.75);b.position[i===3?'y':'z']=i===3?.5:-.5
   box(b,carbon,0,1.2,.92,6,3,1)
   for(let s of [-1,1])disk(b,glass,1.68*s,1.2,1.47,1,.16)
 }else if(i<6){
   box(b,carbon,0,0,-.52,5,6,.83);box(b,green,0,.7,.39,2,1.25,.84)
   box(b,gold,0,-1.45,.11,2,1.2,.38);box(b,0x584734,0,-1.45,.37,1.32,1.2,.38)
 }else{
   box(b,mt(0xac9270,.34,.47,.77),0,0,0,w,h,d)
   box(b,carbon,0,0,d*.5,w*.55,2,.45)
 }
 if([0,2,3].includes(i)){
  const axis=group(b);axis.position.set(0,i===0?3.2:1.2,i===0?7.5:1.64)
  const cone=make(axis,new T.CylinderGeometry(i===0?13:7,.6,30,40,1,true),mt(i===0?0x4384bc:0xf79c39,0,.7,.28),0,0,15)
  cone.rotation.x=Math.PI/2;raygroup.push(axis)
 }
})
const letters=['Brain','IMU','Front','Floor','Left','Right','Crank','Fold L','Fold R']
let selected=0,exterior=false,scheduled=false,view=0
const labels=[],lines=[]
for(let i=0;i<9;i++){
 const id=layout.items[i][0]
 const b=document.createElement('button');b.innerHTML='<b>'+id+'</b><span>'+letters[i]+'</span>'
 b.onclick=()=>choose(i);$('tags').append(b);labels.push(b)
 const p=document.createElementNS('http://www.w3.org/2000/svg','path');$('leaders').append(p);lines.push(p)
 const k=document.createElement('button');k.textContent=id+' · '+details[i][0];k.onclick=()=>choose(i);$('list').append(k)
}
function choose(i){
 selected=i
 if(exterior)perspective(0)
 const row=layout.items[i],info=details[i]
 $('name').textContent=info[1];$('desc').textContent=info[2];$('place').textContent=info[3];$('conn').textContent=info[4]
 $('badge').textContent=row[0]+'   /   '+(i<2?'CORE ASSEMBLY':i<4?'OPTIONAL PAIR':i<6?'OUTPUT':'FUTURE · UNWIRED')
 $('center').textContent=row[2].join(' , ');$('dims').textContent=row[3].join(' × ')
 for(let j=0;j<9;j++)for(const b of [labels[j],$('list').children[j]])b.setAttribute('aria-pressed',String(i===j))
 request()
}
function perspective(i){
 view=i;exterior=i===4
 camera.position.set(...[[132,70,214],[0,0,260],[260,0,0],[0,-258,6],[66,28,260]][i])
 camera.zoom=1;controls.target.set(0,0,0);controls.update()
 for(let j=0;j<5;j++)$('views').children[j].classList.toggle('active',i===j)
 $('spread').disabled=exterior
 resize()
}
function resize(){
 let w=host.clientWidth,h=host.clientHeight
 if(!w||!h)return
 r.setSize(w,h,false)
 let aspect=w/h,scale=exterior?Math.max(58,115/aspect):Math.max(68,80/aspect)
 Object.assign(camera,{top:scale,bottom:-scale,left:-scale*aspect,right:scale*aspect})
 camera.updateProjectionMatrix();request()
}
function request(){if(!scheduled){scheduled=true;requestAnimationFrame(draw)}}
function draw(){
 scheduled=false
 let w=host.clientWidth,h=host.clientHeight
 if(!w||!h)return
 cover.visible=exterior;ghost.visible=!exterior
 const factor=Number($('spread').value)/100
 for(let [i,a] of assemblies.entries()){
  a.visible=!exterior
  a.position.copy(V(...layout.items[i][2])).addScaledVector(V(...spreads[i]),factor)
  frames[i].visible=i===selected;bounds[i].visible=$('boxes').checked
 }
 raygroup.forEach(a=>a.visible=$('zones').checked)
 wings.scale.setScalar(exterior?1:.92)
 $('scaleLabel').textContent=exterior?'Concept shell':factor===0?'Packed · mm':'Exploded '+Math.round(100*factor)+'%'
 r.render(scene,camera)
 const hide=exterior||!$('labels').checked
 $('tags').hidden=hide;$('leaders').style.display=hide?'none':''
 if(hide)return
 const P=assemblies.map(a=>a.position.clone().project(camera))
 const order=P.map((_,i)=>i).sort((a,b)=>P[a].x-P[b].x)
 for(const side of [0,1]){
  const ids=(side?order.slice(4):order.slice(0,4)).sort((a,b)=>P[b].y-P[a].y)
  ids.forEach((i,j)=>{
    let b=labels[i],x=side?w-b.offsetWidth-13:13,y=65+(h-107)*(j+.5)/ids.length
    b.style.left=x+'px';b.style.top=y+'px'
    const start=side?x:x+b.offsetWidth,tx=(P[i].x+1)*w/2,ty=(1-P[i].y)*h/2
    lines[i].setAttribute('d','M'+start+' '+y+' L'+(start+(side?-12:12))+' '+y+' L'+tx+' '+ty)
    lines[i].style.stroke=i===selected?'#c16b2d':'#4a776e';lines[i].style.strokeWidth=i===selected?1.9:.93
  })
 }
}
const ptr=new T.Vector2(),ray=new T.Raycaster()
let begin
r.domElement.onpointerdown=e=>begin=[e.clientX,e.clientY]
r.domElement.onpointerup=e=>{
 if(!begin||exterior||Math.hypot(e.clientX-begin[0],e.clientY-begin[1])>5)return
 const rect=host.getBoundingClientRect()
 ptr.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
 ray.setFromCamera(ptr,camera)
 const hit=ray.intersectObjects(assemblies.map(a=>a.children[0]),true).find(h=>h.object.visible&&h.object.parent.visible)
 if(hit){let a=hit.object;while(a&&a.userData.key===undefined)a=a.parent;if(a)choose(a.userData.key)}
}
Array.from($('views').children).forEach((b,i)=>b.onclick=()=>perspective(i))
for(const k of ['spread','zones','labels','boxes'])$(k).oninput=request
$('reset').onclick=()=>{$('spread').value=65;$('zones').checked=$('boxes').checked=false;$('labels').checked=true;perspective(0);choose(0)}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{
 for(const t of document.querySelectorAll('nav button')){
  $(t.dataset.tab).hidden=t!==b;t.classList.toggle('active',t===b)
 }
 resize()
}
controls.addEventListener('change',request)
new ResizeObserver(resize).observe(host)
perspective(0);choose(0)
