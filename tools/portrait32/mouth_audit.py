"""Audit closed-mouth geometry before and after V2; not animated contact."""
import json
import numpy as np
curves=json.load(open('curves32.json'))
P=np.fromfile('original.bin','d').reshape(-1,3)
A=np.fromfile('runtime32.bin','d').reshape(-1,3)
idx=json.load(open('landmarks32.json'))
for label,s in [('original',P),('fitted',A)]:
    l,r=s[[idx['ch_L'],idx['ch_R']]]
    print(label,'mouth corner width',round(abs(l[0]-r[0]),3),
          'corner y mean',round((l[1]+r[1])/2,3))
    for stem in ('ic','sinir'):
        u=s[curves['dudak_ust_'+stem]];v=s[curves['dudak_alt_'+stem]]
        assert u.shape==v.shape and len(u)>2
        # Reverse only if endpoints are not in the same left-right order.
        if np.linalg.norm(u[0]-v[-1])<np.linalg.norm(u[0]-v[0]):v=v[::-1]
        gap=u[:,1]-v[:,1];mid=len(gap)//2
        print(label,stem,'vertical separation center/min/max',
              [round(float(x),3) for x in (gap[mid],gap.min(),gap.max())])
        assert np.isfinite(gap).all()
