"""Check actual KiCad XML output against an independent connection list."""
import xml.etree.ElementTree as ET
import pathlib
doc=ET.parse(pathlib.Path(__file__).parent.parent/'hardware'/'MOTH.xml')
nets=[{'%s.%s'%(n.get('ref'),n.get('pin')) for n in group} for group in doc.findall('./nets/net')]
expected=['U1.3V3 U2.VIN U3.VIN U4.VIN','U1.GND U2.GND U3.GND U4.GND D1.1 D2.1','U1.D4 U2.SDA U3.SDA U4.SDA','U1.D5 U2.SCL U3.SCL U4.SCL','U1.D0 U3.XSHUT','U1.D1 U4.XSHUT','U1.D3 R1.1','U1.D7 R2.1','R1.2 D1.2','R2.2 D2.2']
assert len(nets)==10 and all(set(e.split()) in nets for e in expected),nets
print('All 10 electrical nets matched.')
