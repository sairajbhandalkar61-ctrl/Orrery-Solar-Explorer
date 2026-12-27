"""Orrery pulse-display benchmark. Python 3.10+ and NumPy 1.24+.
Run python experiment.py [path/to/3PC_ProfileData_20250718.tgz] from an empty output directory.
If no file is specified the script retrieves the NASA public data file.
"""
import csv, hashlib, json, sys, tarfile, urllib.request
from pathlib import Path
import numpy as np

URL = 'https://fermi.gsfc.nasa.gov/ssc/data/access/lat/3rd_PSR_catalog/3PC_ProfileData_20250718.tgz'
CHECKSUM = 'd06276b7bca78ad06356d2e914208bda07492d8f9b8e561870e6b639af45e713'
OFFSETS = 64
BUDGETS = (15, 30, 60, 120)

def profiles(path):
    assert hashlib.sha256(path.read_bytes()).hexdigest() == CHECKSUM, 'Unexpected data release'
    result = {}
    with tarfile.open(path) as data:
        for member in data:
            if not member.name.endswith('.asc'): continue
            name = Path(member.name).name.split('_')[0]
            text = data.extractfile(member).read().decode('ascii')
            # The exact Intensity header identifies the fit. Norm_Intensity is radio.
            key = 'Ph_Min Ph_Max Intensity'
            if key not in text: continue
            rows = text.split(key)[1].split('Ph_Min')[0].strip().splitlines()
            fit = np.array([float(row.split()[3]) for row in rows])
            assert np.all(np.isfinite(fit)) and np.ptp(fit) > 0
            result[name] = (fit-fit.min()) / np.ptp(fit)
    assert len(result) == 236
    return dict(sorted(result.items()))

def allocate(width, budget, floor=None):
    if floor is None: floor = np.ceil(budget/2)
    weights = np.array(width)**(-.5)
    lo, hi = 0., budget*4.
    for _ in range(70):
        scale = (lo+hi)*.5
        raw = np.clip(scale*weights, floor, 2*budget)
        if raw.mean() < budget: lo = scale
        else: hi = scale
    frames = np.floor(raw).astype(int)
    n = budget*len(width) - int(sum(frames))
    frames[np.argsort(-(raw-frames), kind='stable')[:n]] += 1
    assert frames.sum() == budget*len(width)
    return frames

def measure(y, n, drop=False):
    # One uniform cycle; offset in [0,1) of a single sample interval.
    phi = (np.arange(n)[None,:]+(np.arange(OFFSETS)[:,None]+.5)/OFFSETS)/n
    if drop: phi = phi[:,np.arange(n)%10 != 9]
    p = phi*len(y)-.5
    j = np.floor(p).astype(int)
    u = p-j
    samples = y[j%len(y)]*(1-u)+y[(j+1)%len(y)]*u
    missed = 1-samples.max(axis=1)
    return np.array([missed.mean(), np.mean(missed>.2),
                     abs(samples.mean(axis=1)-y.mean()).mean()])

def guarded_floor(y, budget, candidate=None):
    # A separate phase grid screens frame reductions. Stop at the first unsafe count.
    def estimate(n):
        phases = (np.arange(n)[None,:]+np.arange(16)[:,None]/16)/n
        p = phases*len(y)-.5
        j = np.floor(p).astype(int)
        u = p-j
        values = (1-u)*y[j%len(y)] + u*y[(j+1)%len(y)]
        return 1-values.max(axis=1).mean()
    threshold = estimate(budget)+.005
    if candidate is not None:
        return estimate(candidate) <= threshold
    floor = budget
    while floor > (budget+1)//2 and estimate(floor-1) <= threshold:
        floor -= 1
    return floor

def main():
    path = Path(sys.argv[1]) if len(sys.argv)>1 else Path(URL.split('/')[-1])
    if not path.exists(): urllib.request.urlretrieve(URL, path)
    data = profiles(path)
    widths = np.array([np.mean(y>=.8) for y in data.values()])
    plots = {k: np.round(y,7).tolist() for k,y in data.items()}
    Path('profiles.json').write_text(json.dumps(plots,separators=(',',':')))
    summary = []
    resample = np.random.default_rng(1247).integers(0,len(data),(5000,len(data)))
    with open('results.csv','w',newline='') as f:
        wr = csv.writer(f)
        wr.writerow(['psr','bins','width80','budget','mode','frames','peak_loss','miss_rate','mean_error','stress_peak_loss'])
        for budget in BUDGETS:
            alloc = allocate(widths,budget)
            floors = np.array([guarded_floor(y,budget) for y in data.values()])
            safe = allocate(widths,budget,floors)
            assert np.all(safe >= floors)
            # Protect against added samples that align unfavorably with multiple peaks.
            checked = safe.copy()
            for i,y in enumerate(data.values()):
                if safe[i]>budget and not guarded_floor(y,budget,safe[i]): checked[i]=budget
            # Return rejected frames to the donors with the largest deficits first.
            for _ in range(int(sum(safe)-sum(checked))):
                checked[np.argmin(checked)] += 1
            assert np.all(checked>=floors) and checked.sum()==236*budget
            scores = []
            for idx,(name,y) in enumerate(data.items()):
                row = []
                for mode,n in [('uniform',budget),('adaptive',int(alloc[idx])),('guarded',int(safe[idx])),('checked',int(checked[idx]))]:
                    val = [*measure(y,n),measure(y,n,True)[0]]
                    wr.writerow([name,len(y),widths[idx],budget,mode,n,*val])
                    row.append(val)
                scores.append(row)
            scores = np.array(scores)
            diff = scores[:,0,0] - scores[:,1,0]
            ci = np.percentile(diff[resample].mean(axis=1),[2.5,97.5])
            ans = dict(budget=budget, frames=int(alloc.sum()),uniform=scores[:,0].mean(axis=0).tolist(),
                       adaptive=scores[:,1].mean(axis=0).tolist(),gain=float(diff.mean()),ci=ci.tolist(),
                       better=int(np.sum(diff>1e-10)),worse=int(np.sum(diff< -1e-10)),
                       unchanged=int(np.sum(abs(diff)<=1e-10)),allocation=alloc.tolist())
            ans["guarded"] = scores[:,2].mean(axis=0).tolist()
            ans["guardFrames"] = safe.tolist()
            ans["checked"] = scores[:,3].mean(axis=0).tolist()
            ans["checkFrames"] = checked.tolist()
            for n,method in [(1,"adaptive"), (2,"guarded"), (3,"checked")]:
                d = scores[:,0,0] - scores[:,n,0]
                ans[method+"Effect"] = dict(gain=d.mean(),ci=np.percentile(d[resample].mean(axis=1),[2.5,97.5]).tolist(),
                    better=int(sum(d>1e-10)),worse=int(sum(d< -1e-10)),unchanged=int(sum(abs(d)<=1e-10)),
                    above=int(sum(d<-.005)),worst=float(-d.min()))
            summary.append(ans)
            print(budget, ans['checked'],ans['checkedEffect'])
    Path('summary.json').write_text(json.dumps(summary,separators=(',',':')))
if __name__=='__main__': main()
