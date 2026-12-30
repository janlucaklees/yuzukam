import json,sys,collections
g=collections.defaultdict(list)
for f in sys.argv[1:]:
  for l in open(f):
    d=json.loads(l); g[(d['label'],d['cam'],d['mon'],d['perm'],d['mode'])].append(d)
for k,v in sorted(g.items()):
  no=[d for d in v if d.get('connectedAt') is None]; ref=[d for d in v if d.get('connectedAt') is not None and d.get('provenCam') is None and d.get('provenMon') is None]
  ms=sorted(d['connectedAt'] for d in v if d.get('connectedAt') is not None)
  print(*k,'| n',len(v),'noconn',len(no),'refused',len(ref),'camProof',sum(d.get('provenCam') is not None for d in v),'monProof',sum(d.get('provenMon') is not None for d in v),'conn ms',ms[len(ms)//2] if ms else None, 'max',ms[-1] if ms else None)
