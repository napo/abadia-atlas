"""Write a local engineering grid without assigning a terrestrial location."""
from pathlib import Path
import subprocess
def export():
    out=Path('docs/Atlas.gpkg')
    out.unlink(missing_ok=True)
    for name in ['Spaces','Nodes','Links']:
        subprocess.run(['ogr2ogr','--config','OGR_CURRENT_DATE','2026-12-14T00:00:00.000Z','-f','GPKG',
            *(['-update'] if out.exists() else []),str(out),'docs/'+name+'.geojson','-nln',name,
            '-a_srs','LOCAL_CS["Atlas CPC",LOCAL_DATUM["Grid",0],UNIT["cell",1],AXIS["X",EAST],AXIS["Y",NORTH]]'],check=True)
if __name__=='__main__':export()
