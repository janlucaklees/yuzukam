import json,glob,sys
for f in sorted(glob.glob('out/*/*.jsonl')):
    print('==',f[4:-6])
    for l in open(f):
        m=json.loads(l); v=m['v']
        if m['k']=='stats': v=' | '.join(v['pairs']) or 'no pair; remote: '+str(v['remote'])
        print(f"  {m.get('t','')}s {m['k']}: {v}")
