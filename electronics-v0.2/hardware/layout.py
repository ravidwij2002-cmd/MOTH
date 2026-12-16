"""Generate nominal placement STEP solids and the app's geometry table. Requires CadQuery 2.7."""
import csv, json, math, itertools
from pathlib import Path
import cadquery as cq
base=Path(__file__).parent
rows=[
 ('U1','XIAO ESP32S3 Sense + camera',(0,-10,6),(17.8,15,21),'forward, USB up',0x337168),
 ('U2','Adafruit 4438 LSM6DSOX',(0,9,0),(25.6,17.8,4.6),'level, +Z up',0x347996),
 ('U3','Pololu 3415 VL53L1X front',(0,-16,-13),(18,2,13),'forward',0x714986),
 ('U4','Pololu 3415 VL53L1X floor',(0,0,-28),(18,13,2),'down',0x714986),
 ('D1','Left eye + R1 carrier',(-9.2,-19.8,0),(5,2,6),'forward',0xcc8539),
 ('D2','Right eye + R2 carrier',(9.2,-19.8,0),(5,2,6),'forward',0xcc8539),
 ('J1','Crank sensing study',(0,3,22),(8,5,5),'proposed only',0x8c9c96),
 ('J2','Left hinge sensing study',(-18,3,19),(5,4,5),'proposed only',0x8c9c96),
 ('J3','Right hinge sensing study',(18,3,19),(5,4,5),'proposed only',0x8c9c96)]
radii=[29.92,25.52,37.4]
inner=[r-1.5 for r in radii]
a=cq.Assembly(name="MOTH_volume_study")
with (base/'centers-mm.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['ref','envelope','x','y','z','size_x','size_y','size_z','orientation','max_inner_ellipsoid_score'])
 for ref,name,c,d,orient,color in rows:
  score=sum(((abs(x)+n/2)/r)**2 for x,n,r in zip(c,d,inner))
  print(ref,round(score,4))
  assert score<1
  w.writerow([ref,name,*c,*d,orient,round(score,5)])
  a.add(cq.Workplane('XY').box(*d).translate(c),name=ref+' '+name,color=cq.Color(*[int(color>>i&255)/255 for i in [16,8,0]]))
for p,q in itertools.combinations(rows,2):
 gap=max(abs(m-n)-(u+v)/2 for m,n,u,v in zip(p[2],q[2],p[3],q[3]))
 assert gap>0,(p[0],q[0])
a.export(str(base/'MOTH-envelopes.step'))
(base/'layout.json').write_text(json.dumps(dict(r=radii,items=rows),indent=2))
