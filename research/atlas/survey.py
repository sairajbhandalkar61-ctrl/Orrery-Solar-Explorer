"""Rebuild the angular sample from SDSS DR8 (via astroML) and DR7."""
import gzip,struct,json,urllib.request
from pathlib import Path
def catalog(file,url):
    if not Path(file).is_file():
        urllib.request.urlretrieve(url,file)
    return gzip.open(file)
def header(f):
    fields={}
    while True:
        block=f.read(2880)
        assert len(block)==2880
        for k in range(0,2880,80):
            c=block[k:k+80].decode()
            if c[:8].strip()=='END':return fields
            if c[8]=='=':fields[c[:8].strip()]=c[10:].split('/')[0].strip().strip("'").strip()
def record(bank,ra,dec,z):
    if 120<=ra<=240 and 10<=dec<=20 and z>0:
        bank.append([round(ra,5),round(dec,5),round(z,7)])
g,q=[],[]
for i in (1,2):
    with catalog(f'dr8.{i}.gz',f'https://raw.githubusercontent.com/astroML/astroML-data/main/datasets/SDSSspecgalsDR8_{i}.fit.gz') as f:
        header(f)
        h=header(f)
        assert [h['TFORM'+str(i)] for i in range(1,7)]==list('DDJIIE')
        assert h['TTYPE6']=='z'
        n=int(h['NAXIS1'])
        for _ in range(int(h['NAXIS2'])):
            record(g,*struct.unpack_from('>dd8xf',f.read(n)))
with catalog('dr7.gz','https://das.sdss.org/va/qsocat/dr7qso.dat.gz') as f:
    for row in f:
        if row[:6].isdigit():record(q,float(row[18:29]),float(row[29:40]),float(row[40:47]))
for a in (g,q):
    a.sort(key=lambda v:v[2])
    print(len(a),a[0],a[-1])
Path('slice.json').write_text(json.dumps(dict(galaxies=g,quasars=q),separators=(',',':')))

