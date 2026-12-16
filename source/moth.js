import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
const $=id=>document.getElementById(id),box=$('scene'),sc=new T.Scene(),cam=new T.PerspectiveCamera(33,1,.05,110),v=(...x)=>new T.Vector3(...x),pi=Math.PI,tau=2*pi,{sin,cos,sqrt}=Math;
let gl=new T.WebGLRenderer({alpha:true,antialias:true});gl.setPixelRatio(Math.min(2,devicePixelRatio));box.prepend(gl.domElement)
let orbit=new OrbitControls(cam,gl.domElement);orbit.enablePan=false;orbit.minDistance=2;orbit.maxDistance=32;orbit.enableDamping=true;
const group=(par=sc)=>{let g=new T.Group;par.add(g);return g},body=group(),mat=(color,metalness=.1,roughness=.38)=>new T.MeshStandardMaterial({color,metalness,roughness}),shell=mat(0xffebcc,.13),metal=mat(0x958271,.55),black=mat(0x112023,.12,.17),mint=new T.MeshBasicMaterial({color:0x83ffce}),gold=mat(0xecac62,.46),dark=mat(0x344144,.4)
function mesh(p,g,m,x=0,y=0,z=0){let a=new T.Mesh(g,m);p.add(a);a.position.set(x,y,z);return a}
function ball(p,m,x,y,z,a,b=a,c=a){let o=mesh(p,new T.SphereGeometry(1,48,32),m,x,y,z);o.scale.set(a,b,c);return o}
sc.add(new T.HemisphereLight(0xfffaf0,0x979e99,1.9));for(let [x,y,z,k] of [[4,7,5,2],[-4,3,-4,2.4]]){let l=new T.DirectionalLight(0xfff6df,k);l.position.set(x,y,z);sc.add(l)}
ball(body,shell,0,0,0,.68,.85,.58);ball(body,metal,0,.14,.351,.574,.419,.247);ball(body,black,0,.14,.365,.56,.4,.256)
let eyes=[],wings=[]
for(let s of [-1,1]){
 eyes.push(ball(body,mint,s*.211,.15,.604,.06,.139,.032));ball(body,dark,.24*s,-.797,.03,.127,.106,.16)
 ball(body,metal,.515*s,.464,0,.14,.136,.14);ball(body,dark,.525*s,.469,.10,.085,.085,.056);ball(body,gold,.525*s,.469,.149,.042,.042,.013)
 for(let j=0;j<3;j++)ball(body,dark,s*(.028+j*.054),-.475,.484-j*.008,.013,.028,.012)
}
ball(body,new T.MeshBasicMaterial({color:0xff9b28}),.564,.111,.331,.042)
let ring=mesh(body,new T.TorusGeometry(1,.006,8,90),metal,0,-.343,0);ring.scale.set(.624,.533,1);ring.rotation.x=pi/2
const tex=document.createElement('canvas');tex.width=tex.height=128;let ctx=tex.getContext('2d'),grad=ctx.createRadialGradient(64,64,1,64,64,64);grad.addColorStop(0,'#1b393ba0');grad.addColorStop(1,'#1b393b00');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
let shadow=mesh(sc,new T.PlaneGeometry(4,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(tex),transparent:true,depthWrite:false}),0,-1.34,0);shadow.rotation.x=-pi/2
let disc=mesh(sc,new T.CylinderGeometry(1.29,1.35,.105,72),mat(0xd0d8cf),0,-1.41,0);mesh(sc,new T.TorusGeometry(1.14,.015,8,80),gold,0,-1.349,0).rotation.x=pi/2
let mode=2,time=.12,running=true,preset=0,fold=0,ang=0,bank=0
function curve(par,n,col,opacity=1){let geo=new T.BufferGeometry;geo.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));let o=new T.Line(geo,new T.LineBasicMaterial({color:col,transparent:true,opacity}));o.frustumCulled=false;par.add(o);return o}
function drawLine(obj,fn){let a=obj.geometry.attributes.position;for(let i=0;i<a.count;i++){let p=fn(i/(a.count-1));a.setXYZ(i,p.x,p.y,p.z)}a.needsUpdate=true}
const nx=42,ny=12
for(let s of [-1,1]){
 let geo=new T.PlaneGeometry(1,1,nx,ny),colors=[]
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){let c=new T.Color().setHSL(.49+.17*sin(i*.27+j*.5)+.2*cos(i*.15),.53,.77);colors.push(c.r,c.g,c.b)}
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));let membrane=mesh(body,geo,new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.67,side:T.DoubleSide,depthWrite:false,specular:0xffffff,shininess:24}));membrane.frustumCulled=false
 let veins=[0,.27,.68,1,.4,.6,.8].map((x,i)=>curve(body,44,i===0?0x243b3d:i===3?0x9b7854:0xad8041,i<4?.91:.58))
 let path=curve(body,101,0x008b7d,.53),tip=ball(body,gold,0,0,0,.047)
 let spar=Array.from({length:16},()=>mesh(body,new T.CylinderGeometry(.017,.021,1,8),dark))
 wings.push({s,geo,veins,path,tip,spar})
}
function point(s,u,w,a,f){
 let sweep=-.87*cos(a)*(1-f)*(1+s*bank*.23)-.12*f,up=(.285+.13*sin(2*a))*(1-f)-1.38*f
 let r=u*2.85,rad=r*cos(up),height=r*sin(up)
 if(u>.46){let extra=(u-.46)*2.85;rad+=extra*(cos(up+2.99*f)-cos(up));height+=extra*(sin(up+2.99*f)-sin(up))}
 let flip=(1-f)*1.02*Math.tanh(3.1*sin(a-.09*u))+.27*f
 let width=(.07+1.08*Math.pow(Math.max(0,sin(pi*u)),.68))*(1-.63*f),q=w*width
 let tang=-q*sin(flip)-.075*u*u*sin(a)*(1-f),drop=q*cos(flip)-.12*width*sin(pi*w)
 return v(s*(.55+rad*cos(sweep)-tang*sin(sweep)+.29*f*q+.16*f*w),.48+height-drop-.16*u*u,-.02+rad*sin(sweep)+tang*cos(sweep)-.88*f*u)
}
let lift=new T.ArrowHelper(v(0,1,0),v(),1,0x008776,.16,.12),weight=new T.ArrowHelper(v(0,-1,0),v(),1,0xc95426,.16,.12);sc.add(lift,weight)
let wake=Array.from({length:44},(_,i)=>ball(sc,new T.MeshBasicMaterial({color:0x239c9c,transparent:true,opacity:.53}),0,0,0,.018,.062,.018))
const cards=[
['Rest','A folded cloak','On the desk, the wings tuck down and double back along the sides. The feet carry the weight.','The fold is a design target. It needs a second joint and a clearance check before fabrication.'],
['Open','Unlock the span','A proposed shoulder hinge swings each wing out. The outer panel unfolds before the first full beat.','The two sides would need to lock symmetrically. Folding and flapping are separate motions.'],
['Hover','Sweep and twist','Watch the gold tips from above. Each wing travels forward, rolls at the end of the stroke and sweeps back.','From the side, watch the membrane trail the dark spar. Its pitch reverses so both half-strokes can push air downward. Average upward force balances weight.'],
['Rise','Leave the perch','A stronger beat raises average upward force above weight. The robot accelerates upward, then reduces force to settle into hover.','More stroke amplitude or frequency could increase lift. The required power is unknown.'],
['Bank','Start a turn','A small left–right difference in wing sweep can roll the body. The tilted wing force then has a sideways component.','This shows bank and recovery in a tracking view. Holding height while banked requires extra force. Turning the nose also requires yaw control.'],
['Land','Touch down softly','Reduce support briefly to descend. Increase it before contact to slow the descent, then stop the wings once the feet carry the load.','Only after touchdown should the wings fold. The drawn path is programmed, not a landing controller.']]
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
let last=0
function render(now){
 let dt=Math.min(.12,(now-last)/1000);last=now
 if(running){time+=dt*Number($('speed').value)/[4,4,4,8,8,10][mode];if(time>=1){if([1,3,5].includes(mode)){running=false;time=1}else time%=1}}
 let t=time,fly=mode>=2?1:0;fold=mode===0?1:mode===1?1-smooth(t):mode===5?smooth((t-.76)/.24):0
 if(mode===5)fly=1-smooth((t-.63)/.12)
 ang=mode<2?pi/2:pi/2+tau*(mode===2?t-.25:mode===5?Math.min(t,.75)*4:t*3)
 bank=mode===4?sin(tau*t):0
 let alt=mode<2?0:mode===3?smooth(t):mode===5?1-smooth(t/.65):1
 body.position.y=-.444+alt*.66+.018*alt*fly*sin(ang*2);body.rotation.z=.24*bank;body.position.x=0;shadow.material.opacity=1-alt*.57
 eyes.forEach(e=>e.scale.y=.019+.12*(1-fold))
 for(let {s,geo,veins,path,tip,spar} of wings){
 let p=(u,w)=>point(s,u,w,ang,fold),at=geo.attributes.position
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){let a=p(i/nx,j/ny);at.setXYZ(j*(nx+1)+i,a.x,a.y,a.z)}at.needsUpdate=true;geo.computeVertexNormals()
 veins.forEach((l,i)=>drawLine(l,u=>i<4?p(u,[0,.27,.68,1][i]):p((i-3)*.21+u*.16,u)))
 spar.forEach((m,i)=>{let a=p(i/16,0),b=p((i+1)/16,0);m.position.lerpVectors(a,b,.5);m.scale.y=a.distanceTo(b)+.006;m.quaternion.setFromUnitVectors(v(0,1,0),b.sub(a).normalize())})
 path.visible=$('trail').checked&&fly>.5;if(path.visible)drawLine(path,u=>point(s,1,0,tau*u,0));tip.position.copy(p(1,0))
 }
 let dir=v(-sin(body.rotation.z),cos(body.rotation.z),0),mag=mode===3?1+.35*sin(tau*t):mode===5?1-.3*sin(tau*Math.min(1,t/.65)):1
 lift.visible=weight.visible=$('forces').checked&&fly>.1;lift.position.copy(body.position).addScaledVector(dir,.87);lift.setDirection(dir);lift.setLength(.89*mag*fly,.15,.105);weight.position.copy(body.position);weight.position.x+=.86;weight.position.y-=.14;weight.setLength(.89,.15,.105)
 wake.forEach((a,i)=>{a.visible=fly>.3&&$('air').checked;let y=((i*.618+t*4)%1)*2.4;a.position.set((i%2?1:-1)*(1+i%9*.19)-dir.x*y,body.position.y+.34-y,cos(i*13)*.75);a.rotation.z=body.rotation.z})
 let q=((ang/tau)%1);$('phase').textContent=mode<2||fly<.4?(fold>.92?'Folded':fold<.04?'Deployed':'Folding hinge'):q<.045||q>.955?'Rear reversal':q<.455?'Forward sweep':q<.545?'Front reversal':'Return sweep'
 $('seek').value=Math.round(t*1000);$('play').textContent=running?'Pause':'Play';orbit.update();gl.render(sc,cam);requestAnimationFrame(render)
}
function btn(id,label,fn){let b=document.createElement('button');b.textContent=label;b.onclick=fn;$(id).append(b);return b}
function mark(id,i){[...$(id).children].forEach((b,j)=>b.classList.toggle('on',i===j))}
function view(i){preset=i;let d=Math.max(9.8,13.4/cam.aspect);cam.position.copy([v(.38,.34,1),v(0,0,1),v(0,1,.0001),v(1,.04,.05)][i].normalize().multiplyScalar(d*(i===2?1.26:1)));orbit.target.set(0,0,0);orbit.update();mark('views',i)}
function choose(i){mode=i;let [a,b,c,d]=cards[i];$('title').textContent=b;$('desc').textContent=c;$('why').textContent=d;time=i===2?.14:0;running=i!==0;mark('modes',i);$('scale').textContent=i===2?'One wingbeat':i===0?'Rest posture':'Stage progress';view(i===4?1:0)}
cards.forEach(([a],i)=>btn('modes',a,()=>choose(i)));['Orbit','Front','Top','Side'].forEach((a,i)=>btn('views',a,()=>view(i)))
$('play').onclick=()=>{if(time>=1)time=0;running=!running};$('seek').oninput=e=>{running=false;time=e.target.value/1000};$('next').onclick=()=>choose((mode+1)%6)
;[0,1,3,2,4,5].forEach((i,j)=>{let a=document.createElement('article');a.innerHTML='<div class=pic style="background-position:'+j%3*50+'% '+(j>2?100:0)+'%"></div><div><button>0'+(j+1)+'　'+cards[i][0]+' ↗</button><p class=desk>'+cards[i][2]+'</p></div>';a.style.cursor='pointer';a.onclick=()=>{choose(i);box.scrollIntoView({block:'start'})};$('gallery').append(a)})
new ResizeObserver(()=>{let w=box.clientWidth,h=box.clientHeight;gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();view(preset)}).observe(box)
choose(2);requestAnimationFrame(render)
