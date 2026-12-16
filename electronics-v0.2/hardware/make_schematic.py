"""Generate KiCad 8+ schematic and its local library. Coordinates use a 1.27 mm grid."""
from pathlib import Path
import uuid
here=Path(__file__).parent
def uid():return str(uuid.uuid4())
def mm(k):return str(round(k*1.27,3))
def xy(x,y):return mm(x)+' '+mm(y)
def fx(size=1.27,j='',hide=False):return f'(effects (font (size {size} {size})) '+(f'(justify {j})' if j else '')+(' (hide yes)' if hide else '')+')'
def prop(k,v,x,y,hidden=False):return f'(property "{k}" "{v}" (at {xy(x,y)} 0) {fx(1.4 if k=="Reference" else 1.27,hide=hidden)})'
def pn(name,num,kind,x,y,angle):return f'(pin {kind} line (at {xy(x,y)} {angle}) (length 5.08) (name "{name}" {fx()}) (number "{num}" {fx(1)}))'
stroke='(stroke (width 0) (type default))'
def poly(points,fill='none'):return '(polyline (pts '+''.join(f'(xy {xy(x,y)})' for x,y in points)+') '+stroke+' (fill (type '+fill+')))'
def text(x,y,s,sz=1.4):objs.append(f'(text "{s}" (exclude_from_sim no) (at {xy(x,y)} 0) {fx(sz,"left")} (uuid {uid()}))')
def wire(x,y,a,b):objs.append(f'(wire (pts (xy {xy(x,y)}) (xy {xy(a,b)})) {stroke} (uuid {uid()}))')
def dot(x,y):objs.append(f'(junction (at {xy(x,y)}) (diameter 0) (color 0 0 0 0) (uuid {uid()}))')
def lab(x,y,name):objs.append(f'(label "{name}" (at {xy(x,y)} 0) {fx(1.27,"left bottom")} (uuid {uid()}))')
root=uid();libs={};objs=[];nets={}
def part(ref,typ,val,x,y,pins=None,sign=1,desc=''):
 if pins:
  w=21;h=2*len(pins)+2
  body=f'(rectangle (start {xy(-w,h)}) (end {xy(w,-h)}) {stroke} (fill (type background)))'
  if desc:body+=f'(text "{desc}" (at {xy(-sign*10,0)} 0) {fx(1.27)})'
  pos=[(sign*25,2*(len(pins)-1)-4*k,180 if sign==1 else 0) for k in range(len(pins))]
  pin= ''.join(pn(a,b,c,*q) for (a,b,c,net),q in zip(pins,pos))
  for (a,b,c,net),(px,py,_) in zip(pins,pos):nets.setdefault(net,[]).append((ref,b,x+px,y-py))
 else:
  h=1.5
  if ref[0]=='R':
   body=poly([(-3,-.8),(-3,.8),(3,.8),(3,-.8),(-3,-.8)])
   pins=[('~','1'),('~','2')];pin=pn('~','1','passive',-7,0,0)+pn('~','2','passive',7,0,180)
  else:
   body=poly([(-1.5,-1.5),(-1.5,1.5),(1.5,0),(-1.5,-1.5)],'outline')+poly([(1.5,-1.5),(1.5,1.5)])
   for xx in [0,1.6]:
    body+=poly([(xx,1.2),(xx+1.6,2.8),(xx+1.4,2.1),(xx+1.6,2.8),(xx+.9,2.6)])
   pins=[('A','2'),('K','1')];pin=pn('A','2','passive',-5.5,0,0)+pn('K','1','passive',5.5,0,180)
 hide='(pin_numbers hide) (pin_names hide)' if not pins or ref[0]!='U' else '(pin_names (offset 1.2)) (pin_numbers hide)'
 lib='Moth:'+typ
 libs[typ]=f'(symbol "{lib}" {hide} (exclude_from_sim no) (in_bom yes) (on_board yes) '+prop('Reference',ref[0],0,h+3)+prop('Value',typ,0,-h-3)+f'(symbol "{typ}_0_1" {body}) (symbol "{typ}_1_1" {pin}))'
 attrs=prop('Reference',ref,x,y-h-2.6)+prop('Value',val,x,y+h+2.6)+prop('Footprint','',x,y,True)+prop('Datasheet','',x,y,True)
 objs.append(f'(symbol (lib_id "{lib}") (at {xy(x,y)} 0) (unit 1) (exclude_from_sim no) (in_bom yes) (on_board yes) (dnp no) (uuid {uid()}) '+attrs+''.join(f'(pin "{pin[1]}" (uuid {uid()}))' for pin in pins)+f'(instances (project "MOTH" (path "/{root}" (reference "{ref}") (unit 1)))))')
parts=[('3V3','3V3','power_out','3V3'),('GND','GND','power_out','GND'),('D4/GPIO5 / SDA','D4','bidirectional','SDA'),('D5/GPIO6 / SCL','D5','output','SCL'),('D0/GPIO1','D0','output','XS_FRONT'),('D1/GPIO2','D1','output','XS_DOWN'),('D3/GPIO4','D3','output','EYE_L'),('D7/GPIO44','D7','output','EYE_R')]
part('U1','XIAO','XIAO ESP32S3 Sense',42,51,parts,1,'USB + RGB')
p=[('VIN','VIN','power_in','3V3'),('GND','GND','power_in','GND'),('SDA','SDA','bidirectional','SDA'),('SCL','SCL','input','SCL')]
part('U2','AccelGyro','Adafruit 4438 / LSM6DSOX',188,32,p,-1,'IMU')
for ref,y,sig,title in [('U3',68,'XS_FRONT','Forward'),('U4',104,'XS_DOWN','Downward')]:
 part(ref,'Range','Pololu 3415 / VL53L1X',188,y,p+[('XSHUT','XSHUT','input',sig)],-1,'ToF')
 text(142,y-11,title+(' • 0x30' if ref=='U3' else ' • 0x31'),1.55)
for i,(net,nodes) in enumerate(nets.items()):
 if i<6:
  xx=94+7*i
  for ref,num,x,y in nodes:
   wire(x,y,xx,y)
   if ref=='U1':lab(x+1,y,net)
  ys=sorted(pt[3] for pt in nodes)
  for a,b in zip(ys,ys[1:]):wire(xx,a,xx,b)
  for a in ys[1:-1]:dot(xx,a)
 else:
  _,_,x,y=nodes[0];wire(x,y,x+8,y);lab(x+8,y,net)
for i,y in enumerate([96,111]):
 part(f'R{i+1}','Series_R','560 Ω',48,y)
 part(f'D{i+1}','Eye_LED','APT2012LZGCK',73.5,y)
 wire(25,y,41,y);lab(25,y,'EYE_L' if not i else 'EYE_R')
 wire(55,y,68,y);wire(79,y,88,y);lab(88,y,'GND')
 text(16,y,('Left' if not i else 'Right'))
text(14,14,'PETRONE    /    MOTH     •     MODULE WIRING     /     02',2.45)
text(14,20,'One USB supply at U1. Connect the printed pin names shown. Symbol locations do not represent pad order.',1.4)
text(14,26,'USB CDC only. Do not connect a UART to D7. No motor outputs.',1.38)
text(141,20,'Rigid mount   •   0x6A or 0x6B',1.55)
text(16,82,'EYE OUTPUTS   /   front view',1.95)
text(16,87,'Anode to resistor. Cathode bar to GND. One resistor per LED.')
text(14,126,'ASSEMBLY NOTES',1.75)
for i,s in enumerate(['01   U2 alone first. Leave CS and address strap at board defaults.','02   Fit U3 and U4 together. Use 3V3 for all three breakout VIN pins.','03   XSHUT uses low or high impedance only. Do not drive high.','04   Use short wires. Verify combined pull-ups and line rise times.','05   Eye carriers use 0805 parts. Check polarity before power.','06   Unshown pins stay open. Labels identify electrical connections.']):
 text(14,132+i*4,s,1.34)
text(137,124,'0x29 at power-up   /   release U3 first, then U4',1.42)
text(137,128,'Address assignment repeats at each boot.',1.42)
lib=''.join(libs.values())
(here/'MOTH.kicad_sch').write_text(f'(kicad_sch (version 20231120) (generator "eeschema") (uuid {root}) (paper "A4") (title_block (title "MOTH  |  Desk module interconnect") (rev "0.2") (company "PETRONE     /     Ravi Dwij")) (lib_symbols {lib}) '+''.join(objs)+' (sheet_instances (path "/" (page "1"))))')
(here/'Moth.kicad_sym').write_text('(kicad_symbol_lib (version 20231120) (generator "kicad_symbol_editor") '+lib.replace('"Moth:','"')+')')
(here/'sym-lib-table').write_text('(sym_lib_table (version 7) (lib (name "Moth")(type "KiCad")(uri "${KIPRJMOD}/Moth.kicad_sym")(options "")(descr "Desk modules")))')
