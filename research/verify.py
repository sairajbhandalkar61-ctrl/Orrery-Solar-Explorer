"""Independent periodic interpolation, dense offset sweep, and output checks."""
import csv,json,numpy as np
from pathlib import Path

fits = json.loads(Path("profiles.json").read_text())
summaries = json.loads(Path("summary.json").read_text())
with open("results.csv", newline="") as file:
    entries = list(csv.DictReader(file))
assert len(fits)==236 and len(entries)==3776
for panel in summaries:
    for method in ["uniform","adaptive","guarded","checked"]:
        rows = [r for r in entries if int(r["budget"])==panel["budget"] and r["mode"]==method]
        assert list(fits)==[r["psr"] for r in rows]
        assert sum(int(r["frames"]) for r in rows)==panel["frames"]==236*panel["budget"]
        assert np.allclose(panel[method], [np.mean([float(r[m]) for r in rows]) for m in ("peak_loss","miss_rate","mean_error","stress_peak_loss")])
        for row in rows:
            y = fits[row["psr"]]
            n = int(row["frames"])
            x = (np.arange(len(y))+.5)/len(y)
            t = (np.arange(n)[None,:]+(np.arange(64)[:,None]+.5)/64)/n
            loss = 1-np.interp(t,x,y,period=1).max(axis=1).mean()
            assert abs(float(row["peak_loss"])-loss)<1e-7
print("All 3,776 configurations and all frame totals checked.")
y = fits["J0908-4913"]
x = (np.arange(len(y))+.5)/len(y)
with open("offset-check.csv","w",newline="") as file:
    wr=csv.writer(file)
    wr.writerow(["frames","mean_peak_loss_8192_offsets"])
    for n in range(12,25):
        t=(np.arange(n)[None,:]+(np.arange(8192)[:,None]+.5)/8192)/n
        loss=1-np.interp(t,x,y,period=1).max(axis=1).mean()
        print(n,loss)
        wr.writerow([n,loss])
