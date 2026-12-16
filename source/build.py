from pathlib import Path as P
import base64,subprocess
subprocess.run('node_modules/.bin/esbuild moth.js --bundle --minify --outfile=moth.min.js',shell=True,check=True)
P('PETRONE-Moth.html').write_text(P('index.in').read_text().replace('CODE',P('moth.min.js').read_text().replace('</script','<\\/script')).replace('IMAGE',base64.b64encode(P('../images/sequence.png').read_bytes()).decode(),1)+'<!--'+P('node_modules/three/LICENSE').read_text()+'-->')
