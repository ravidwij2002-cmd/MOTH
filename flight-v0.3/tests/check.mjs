import assert from 'node:assert/strict'
import {geo,geometry,initial,sum,shell,model,step,reset,mechanism,TAU} from '../src/model.mjs'
let close=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol)
close(geo.area,geometry(16384).area,1e-7)
close(geo.I,geometry(16384).I,1e-9)
close(sum(initial()),30);close(sum(initial().slice(0,3)),6.7);close(sum(initial().slice(0,7)),10)
close(shell,21.03613869)
let m=model();close(m.weight,.2943);close(m.ratio,1.0178,.001)
close(model({f:12}).up,m.up/4);close(model({rho:1}).up,m.up/1.2)
close(model({bank:12}).up,model({bank:-12}).up)
assert(model({mass:28.5+shell}).ratio<1)
for(let i=0;i<101;i++){let p=mechanism(TAU*i/100);close(p.sweep,-p.slider/6);close(Math.hypot(p.slider,p.pinX),5.22)}
let go=(opts,air=0)=>{let p=reset();for(let j=0;j<1000;j++)step(p,model(opts),air,1/240);return p}
close(go({C:m.required}).h,.25);assert(go({C:m.required},1).x>0)
assert.equal(go({f:0}).stop,'Floor contact');assert.equal(go({bank:10}).stop,'Side limit')
assert.equal(go({f:31}).stop,'Upper limit');assert.equal(go({C:m.required}).stop,'Four seconds')
console.log(geo,m,go({}),go({mass:28.5+shell}))
