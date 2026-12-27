"""Retrieve and validate planet-system barycenter reference vectors from NASA/JPL Horizons."""
import json,urllib.request,urllib.parse,time,sys
from pathlib import Path
NAMES=['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune']
def url(i):
    params=dict(COMMAND=i,CENTER='500@10',OBJ_DATA='NO',MAKE_EPHEM='YES',
        EPHEM_TYPE='VECTORS',START_TIME='2025-01-16 12:00',STOP_TIME='2049-11-30 12:00',
        STEP_SIZE='1 mo',OUT_UNITS='AU-D',VEC_TABLE=1,VEC_CORR='NONE',CSV_FORMAT='YES',
        VEC_LABELS='NO',REF_PLANE='ECLIPTIC',REF_SYSTEM='ICRF',TIME_TYPE='TDB')
    return 'https://ssd.jpl.nasa.gov/api/horizons.api?'+urllib.parse.urlencode(
        {'format':'json',**{k:"'"+str(v)+"'" for k,v in params.items()}})
def fetch(i):
    p=Path('midmonth-'+str(i)+'.json')
    if not p.exists():
        data=urllib.request.urlopen(url(i),timeout=25).read()
        p.write_bytes(data)
    js=json.loads(p.read_text())
    if 'error' in js: raise ValueError(js['error'])
    doc=js['result']
    for label in ['Ecliptic of J2000.0','GEOMETRIC cartesian states','AU-D','TDB','Sun (10)','DE441']:
        assert label in doc, (i,label)
    target=doc.split('Target body name:')[1].split('{')[0].strip()
    print(NAMES[i-1],target)
    rows=[r.split(',') for r in doc.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()]
    assert len(rows)==299
    jd=[int(float(r[0])) for r in rows]
    vec=[[float(t) for t in r[2:5]] for r in rows]
    return target,jd,vec,js['signature']

def main():
    import datetime
    dates=[datetime.date(2025+m//12,m%12+1,16) for m in range(299)]
    expected=[2451545+(d-datetime.date(2000,1,1)).days for d in dates]
    output={'source':'NASA/JPL Horizons','ephemeris':'DE441','center':'Sun (10)','frame':'Ecliptic of J2000.0',
            'units':'AU','epoch':'12:00 TDB','dates':[str(d) for d in dates],'jd':expected,'bodies':[]}
    for i in range(1,9):
        name,jd,vec,signature=fetch(i)
        assert jd==expected
        output['bodies'].append(dict(planet=NAMES[i-1],target=name,url=url(i),signature=signature,xyz=vec))
    Path('midmonth.json').write_text(json.dumps(output,separators=(',',':'))+'\n')
if __name__=='__main__':main()
