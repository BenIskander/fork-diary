import json,math,statistics,csv
from pathlib import Path
import os
prefix=Path(os.environ['RESULTS'])
fields=['renderMs','layoutMs','heapUsedMiB','rssMiB','heapDeltaMiB']
for version in ['before','after']:
 a,b=[json.loads((prefix/f'bench-{version}{r}.json').read_text()) for r in [1,2]]
 assert a['method']==b['method']
 assert len(a['results'])==len(b['results'])==7
 a['method']['runs']='Two processes per version in order before, after, after, before. 21 paired timings and 21 separate memory samples per size per process. Summaries pool all 42 per metric in run order. Median averages the two central observations. p95 uses nearest rank.'
 for x,y in zip(a['results'],b['results']):
    for key in set(x)-set(fields)-{'samples'}:assert x[key]==y[key],(x['n'],key)
    x['samples'].extend(y['samples'])
    assert len(x['samples'])==42
    for key in fields:
        data=sorted(t[key] for t in x['samples'])
        x[key]={'median':statistics.median(data),'p95':data[math.ceil(.95*len(data))-1]}
 (prefix/f'bench-{version}.json').write_text(json.dumps(a,indent=2)+'\n',encoding='utf8',newline='\n')
p,q=[json.loads((prefix/f'bench-{v}.json').read_text()) for v in ('before','after')]
assert p['method']==q['method']
with (prefix/'performance.csv').open('w',encoding='utf8',newline='') as f:
 w=csv.writer(f,lineterminator='\n')
 w.writerow(['tasks','version','label_label','label_bar','rows','height_px']+[k+'_'+s for k in fields for s in ('median','p95')]+['render_median_change_pct','layout_median_change_pct'])
 for x,y in zip(p['results'],q['results']):
    assert x['sourceSha256']==y['sourceSha256'] and y['collisions']==0
    delta=lambda k:round(100*(y[k]['median']/x[k]['median']-1),1)
    for name,z in [('before',x),('after',y)]:
        w.writerow([x['n'],name,z['labelLabel'],z['labelBar'],z['rows'],z['height']]+[round(z[k][s],4) for k in fields for s in ('median','p95')]+([delta('renderMs'),delta('layoutMs')] if name=='after' else ['','']))
    print(x['n'],x['rows'],y['rows'],x['collisions'],*[round(z['renderMs']['median'],2) for z in [x,y]],delta('renderMs'),delta('layoutMs'))