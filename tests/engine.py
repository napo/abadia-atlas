"""Optional differential test against the pinned upstream Java predicate."""
import hashlib,sys,subprocess
from pathlib import Path
sys.path.insert(0,'.')
from tools.routes import admissible
p=Path('work/BuscadorRutas.java')
assert hashlib.sha256(p.read_bytes()).hexdigest()=='de6078369c1be1e6678f32d4d765e712124f714469af6426320152bedbca5572'
method='\n'.join(p.read_text().splitlines()[752:820])
Path('work/ProbeRoute.java').write_text('''class ProbeRoute {
    byte[][] bufAlturas=new byte[2][2];
    ProbeRoute rejilla=this;
    void push(int x,int y){throw new AssertionError();}
    public static void main(String[] args) throws Exception {
        ProbeRoute r=new ProbeRoute();
        for(int i=0;i<65536;i++){
            int h=i&15;
            r.bufAlturas[1][1]=(byte)h;
            r.bufAlturas[1][0]=(byte)((i>>4)&15);
            r.bufAlturas[0][1]=(byte)((i>>8)&15);
            r.bufAlturas[0][0]=(byte)(i>>12);
            System.out.write(r.esPosicionDestino(1,1,h,h,false)?1:0);
        }
        System.out.flush();
    }
'''+method+'\n}')
out=subprocess.check_output(['java','work/ProbeRoute.java'])
assert len(out)==65536
for i,b in enumerate(out):
    vals=[(i>>s)&15 for s in (0,4,8,12)]
    if max(vals)<14:assert bool(b)==admissible(*vals),vals
print('Java footprint comparison passed',14**4)
