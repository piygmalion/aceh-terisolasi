"""Saring adegan Sentinel-2 L2A per titik rawan: fraksi piksel cerah (SCL) di kotak ±1.5 km."""
import json, sys, re, urllib.request, numpy as np, rasterio
from rasterio.windows import from_bounds
from pyproj import Transformer
B="https://sentinel-cogs.s3.us-west-2.amazonaws.com/"
def lst(prefix):
    x=urllib.request.urlopen(B+"?list-type=2&delimiter=/&prefix="+prefix,timeout=60).read().decode()
    return re.findall(r"<Prefix>([^<]*)</Prefix>",x)[1:]
g=json.load(open(sys.argv[1]))
pts=[(f['properties']['id'],*f['geometry']['coordinates']) for f in g['features'] if f['properties']['id'].startswith('ruas/')]
tr=Transformer.from_crs(4326,32647,always_xy=True)
scenes=[]
for t in ["KE","KF","LE","LF"]:  # petak MGRS yang mencakup Aceh Tengah, Bener Meriah, Gayo Lues
    for mo in ["10","11","12"]:
        for p in lst(f"sentinel-s2-l2a-cogs/47/N/{t}/2026/{mo}/"):
            d=re.search(r"_(\d{8})_",p).group(1)
            if d>="20261001": scenes.append((t,d,p))
CLEAR={4,5,6,7}
res={}
for t,d,p in scenes:
    with rasterio.open("/vsicurl/"+B+p+"SCL.tif") as src:
        assert src.crs.to_epsg()==32647
        for pid,lon,lat in pts:
            x,y=tr.transform(lon,lat)
            b=src.bounds
            if not (b.left+1500<x<b.right-1500 and b.bottom+1500<y<b.top-1500): continue
            w=from_bounds(x-1500,y-1500,x+1500,y+1500,src.transform)
            a=src.read(1,window=w)
            n=a.size; nod=(a==0).sum()
            if nod>0.5*n: continue
            clr=np.isin(a,list(CLEAR)).sum()/max(1,n-nod)
            res.setdefault(pid,[]).append({"adegan":p.rstrip('/').split('/')[-1],"tanggal":d,"cerah":round(float(clr),3),"nodata":round(float(nod/n),3)})
    print(t,d,file=sys.stderr)
json.dump(res,open(sys.argv[2],"w"),indent=1)
