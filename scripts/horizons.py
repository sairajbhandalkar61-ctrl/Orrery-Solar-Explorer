"""One controlled Horizons job at a time. All dates here are calendar TDB."""
from datetime import datetime, timezone
from pathlib import Path
import json,sys,time,urllib.request,urllib.parse,urllib.error,math,re
JOBS={'voyager':('-31','Voyager 1','1979-03-04','1979-03-06','30 m'),
      'clipper':('-159','Europa Clipper','2026-12-02','2026-12-04','30 m')}
for key,num,name in [('artemis','-1024','Artemis'),('earth','399','Earth'),('moon','301','Moon')]:
    JOBS[key]=(num,name,'2026-04-02 02:00' if key=='artemis' else '2026-04-02','2026-04-10','20 m')
for key in ['clipper','voyager']:
    JOBS[key+'Earth']=('399','Earth',*JOBS[key][2:])
JOBS['jupiter']=('599','Jupiter',*JOBS['voyager'][2:])
EXTRA={'clipper':[('2026-12-03 16:00','2026-12-04','2 m')],
       'voyager':[('1979-03-05','1979-03-06','10 m')],
       'artemis':[('2026-04-02 21:00','2026-04-03 03:00','1 m'),('2026-04-05 14:00','2026-04-05 16:00','1 m'),('2026-04-06 16:00','2026-04-07 04:00','5 m')]}
endpoint='https://ssd.jpl.nasa.gov/api/horizons.api'
def parse(data,name,begin,end):
    if data.get('error') or data.get('signature',{}).get('version') not in {'1.2','1.3'}:
        raise ValueError(data.get('error','Unexpected API version'))
    text=data['result']
    header=text.split('$$SOE')[0]
    if not all(k.lower() in header.lower() for k in (name,'KM-S','Ecliptic of J2000','JDTDB')) or not re.search(r'Center body name:\s*Sun\s*\(10\)',header):
        raise ValueError('Unexpected target, units, centre, plane or time scale')
    if '$$EOE' not in text: raise ValueError('No vectors')
    rows=[]
    for line in text.split('$$SOE',1)[1].split('$$EOE',1)[0].strip().splitlines():
        fields=line.split(',')
        row=list(map(float,[fields[0],*fields[2:8]]))
        if len(row)!=7 or not all(map(math.isfinite,row)) or (rows and row[0]<=rows[-1][0]): raise ValueError('Invalid vector')
        rows.append(row)
    jd=lambda day:(datetime.fromisoformat(day)-datetime(2000,1,1,12)).total_seconds()/86400+2451545
    if not rows or abs(rows[0][0]-jd(begin))>1e-6 or abs(rows[-1][0]-jd(end))>1e-6: raise ValueError('Missing coverage')
    return rows

def fetch(num,name,begin,end,stride):
    q=dict(COMMAND=num,EPHEM_TYPE='VECTORS',CENTER='500@10',START_TIME=begin,STOP_TIME=end,STEP_SIZE=stride,REF_PLANE='ECLIPTIC',REF_SYSTEM='ICRF',TIME_TYPE='TDB',OUT_UNITS='KM-S',VEC_TABLE='2',CSV_FORMAT='YES',VEC_CORR='NONE')
    url=endpoint+'?format=json&'+urllib.parse.urlencode({k:"'"+v+"'" for k,v in q.items()})
    req=urllib.request.Request(url,headers={'User-Agent':'Orrery-Solar-Explorer/2.0 (educational offline trajectory import)'})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req,timeout=28) as f: data=json.load(f)
            break
        except urllib.error.HTTPError as e:
            if e.code not in [429,503] or attempt==2: raise
            time.sleep(max(int(e.headers.get('Retry-After','0')),5*2**attempt))
    print(next((line for line in data.get('result','').splitlines() if 'Target body name:' in line),data.get('error','Missing target')))
    rows=parse(data,name,begin,end)
    result=dict(target=name,source=url,signature=data['signature'],retrieved=datetime.now(timezone.utc).isoformat(),frame='Sun / J2000 ecliptic',units='JD TDB, km, km/s',coverage=[begin,end],rows=rows)
    return result

def run(key):
    path=Path(__file__).resolve().parents[1]/'js/data/missions'/(key+'.json')
    if path.exists():
        print('Cached',path)
        return
    result=fetch(*JOBS[key])
    rows={row[0]:row for row in result['rows']}
    result['supplements']=[]
    for sub in EXTRA.get(key,[]):
        time.sleep(1)
        data=fetch(*JOBS[key][:2],*sub)
        rows.update({row[0]:row for row in data.pop('rows')})
        result['supplements'].append(data)
    result['rows']=[rows[jd] for jd in sorted(rows)]
    path.write_text(json.dumps(result,separators=(',',':'))+'\n')
    print(path,len(rows))
if __name__=='__main__': run(sys.argv[1])
