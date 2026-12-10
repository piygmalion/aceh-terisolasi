import json,math
A='/tmp/at/data/'
d=json.load(open(A+'jaringan/hasil-analisis.json'))
seg={f['properties'].get('id'):f['geometry']['coordinates'] for f in json.load(open(A+'jaringan/lapisan-peta.geojson'))['features'] if f['geometry']['type']=='LineString'}
TKG=(96.849,4.624)
def dist(a,b): return math.hypot(a[0]-b[0],a[1]-b[1])
def chain(ids):
    pts=[];brk=None
    for i,s in enumerate(ids):
        c=seg[s]
        if pts:
            e=pts[-1]
            if dist(c[-1],e)<dist(c[0],e): c=c[::-1]
        elif i+1<len(ids):
            n=seg[ids[1]]
            if min(dist(c[0],n[0]),dist(c[0],n[-1]))<min(dist(c[-1],n[0]),dist(c[-1],n[-1])): c=c[::-1]
        if s=='w667278086:0': brk=len(pts)
        pts+=c
    if dist(pts[0],TKG)>dist(pts[-1],TKG):
        pts=pts[::-1]; brk=None if brk is None else len(pts)-brk
    return pts,brk
out={}
for x in d['desa']:
    if x['nama'] in ('Bergang','Karang Ampar','Arul Pertik','Mekar Maju','Bah') and x['rute_normal']:
        p,b=chain(x['rute_normal']); out[x['nama']]={'pts':[[q[1],q[0]] for q in p],'putus':b}
        print(x['nama'],len(p),b,p[0],p[-1])
json.dump(out,open('/tmp/vid/anim/rute.json','w'))
