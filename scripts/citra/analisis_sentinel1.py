"""Perubahan radar Sentinel-1 (IW GRD, gamma0 terortorektifikasi) di satu titik rawan.
Masukan: dua GeoTIFF VV/VH 'Raw' (float32, EPSG:4326) yang diekspor dari Copernicus Browser
(Analytical > TIFF 32-bit float), satu tanggal sebelum dan satu sesudah, dari lintasan yang sama.
Hasil ditambahkan sebagai kunci `radar` pada titik itu di data/citra/sentinel2-titik-rawan.json.

python3 -I scripts/citra/analisis_sentinel1.py <repo> <id titik> <tgl_sebelum> <dir_sebelum> <tgl_sesudah> <dir_sesudah> "<lintasan>" ["<waktu sebelum>" "<waktu sesudah>" ["<catatan>"]]
Hasil = DUGAAN. Di lembah curam, bayangan radar dan layover membuat banyak piksel tak bisa dinilai."""
import sys, glob, json, numpy as np, rasterio
from rasterio.warp import reproject, Resampling, transform_bounds
from rasterio.transform import from_bounds as tfb
from scipy import ndimage
from pyproj import Transformer
from PIL import Image
REPO, PID, T0, D0, T1, D1, LINTASAN = sys.argv[1:8]
EPSG=32647; R=1250; PX=250
J=f"{REPO}/data/citra/sentinel2-titik-rawan.json"
data=json.load(open(J)); t=next(x for x in data['titik'] if x['id']==PID)
g=json.load(open(f"{REPO}/data/daerah-terisolasi.geojson"))
lon,lat=next(f for f in g['features'] if f['properties']['id']==PID)['geometry']['coordinates']
x,y=Transformer.from_crs(4326,EPSG,always_xy=True).transform(lon,lat)
dst_t=tfb(x-R,y-R,x+R,y+R,PX,PX)
def baca(d,pol):
    f=glob.glob(f"{d}/*_{pol}_(Raw).tif*"); assert len(f)==1,f
    with rasterio.open(f[0]) as s:
        assert s.crs.to_epsg()==4326
        out=np.full((PX,PX),np.nan,'float32')
        # rata-rata ke 10 m (meredam speckle dari piksel ±5 m)
        reproject(s.read(1),out,src_transform=s.transform,src_crs=s.crs,dst_transform=dst_t,dst_crs=EPSG,resampling=Resampling.average,src_nodata=0,dst_nodata=np.nan)
    return out
def db(a): 
    with np.errstate(divide='ignore',invalid='ignore'): return 10*np.log10(a)
def halus(a): return ndimage.uniform_filter(np.nan_to_num(a,nan=0),5)/np.maximum(ndimage.uniform_filter(np.isfinite(a).astype('f4'),5),1e-6)
vv0,vh0,vv1,vh1=[halus(baca(d,p)) for d,p in [(D0,'VV'),(D0,'VH'),(D1,'VV'),(D1,'VH')]]
ok=np.isfinite(baca(D0,'VV'))&np.isfinite(baca(D1,'VV'))
# layover (sangat terang) dan bayangan radar (sangat gelap) di salah satu tanggal: tidak dinilai
ok&=(db(vv0)<3)&(db(vv1)<3)&(db(vh0)>-26)&(db(vh1)>-26)
dvv,dvh=db(vv1)-db(vv0),db(vh1)-db(vh0)
turun=ok&(dvv<-3)&(dvh<-3)   # hamburan turun kuat di VV dan VH: dugaan genangan / permukaan halus baru
naik=ok&(dvv>3)&(dvh>3)      # naik kuat: dugaan puing, tanah teraduk, atau benda baru
def bersih(m):
    lab,n=ndimage.label(m)
    if n==0: return m
    u=ndimage.sum(m,lab,range(1,n+1)); return np.isin(lab,np.where(u>=10)[0]+1)
turun,naik=bersih(turun),bersih(naik)
yy,xx=np.mgrid[0:PX,0:PX]; r500=np.hypot((xx+0.5)*10-R,R-(yy+0.5)*10)<=500
w,s,e,n=transform_bounds(EPSG,4326,x-R,y-R,x+R,y+R); bnd=[[round(s,6),round(w,6)],[round(n,6),round(e,6)]]
wt=tfb(w,s,e,n,PX,PX)
def ke_wgs(a,mode):
    o=np.zeros_like(a); reproject(a,o,src_transform=dst_t,src_crs=EPSG,dst_transform=wt,dst_crs=4326,resampling=mode); return o
slug=PID.split('/',1)[1].replace('/','--')
# gambar abu-abu VV dB (sesudah dan sebelum), rentang -14..+2 dB
for tg,vv in [(T0,vv0),(T1,vv1)]:
    g8=np.clip((db(vv)+14)/16*255,0,255); g8[~np.isfinite(g8)]=0
    Image.fromarray(ke_wgs(g8.astype('uint8'),Resampling.bilinear)).save(f"{REPO}/data/citra/chip/{slug}--s1-{tg.replace('-','')}.jpg","JPEG",quality=60,optimize=True)
rgba=np.zeros((4,PX,PX),'uint8')
rgba[:,~ok]=np.array([255,255,255,55])[:,None]
rgba[:,turun]=np.array([30,120,255,230])[:,None]; rgba[:,naik]=np.array([245,150,20,230])[:,None]
rw=np.stack([ke_wgs(rgba[i],Resampling.nearest) for i in range(4)])
Image.fromarray(np.moveaxis(rw,0,-1),'RGBA').quantize(colors=4,method=Image.Quantize.FASTOCTREE).save(f"{REPO}/data/citra/chip/{slug}--s1-perubahan.png",optimize=True)
cek=lambda m:round(float(m.sum())*0.01,2)
t['radar']={'satelit':'Sentinel-1 IW GRD (VV+VH), gamma0 terortorektifikasi','lintasan':LINTASAN,
  'sebelum':{'tanggal':T0,'gambar':f"chip/{slug}--s1-{T0.replace('-','')}.jpg"},
  'sesudah':{'tanggal':T1,'gambar':f"chip/{slug}--s1-{T1.replace('-','')}.jpg"},
  'batas':bnd,'gambar_perubahan':f"chip/{slug}--s1-perubahan.png",
  'piksel_dinilai_persen_r500':round(100*float((ok&r500).sum())/float(r500.sum())),
  'piksel_dinilai_persen_kotak':round(100*float(ok.mean())),
  'turun_kuat_ha_kotak':cek(turun),'naik_kuat_ha_kotak':cek(naik),'turun_kuat_ha_r500':cek(turun&r500),'naik_kuat_ha_r500':cek(naik&r500),
  'median_dVV_db_r500':round(float(np.nanmedian(dvv[ok&r500])),2) if (ok&r500).any() else None,
  'metode':'rata-rata 10 m + filter 5x5; tidak dinilai: VV > 3 dB (layover) atau VH < -26 dB (bayangan); turun/naik kuat = VV dan VH berubah > 3 dB; gugus < 10 piksel dibuang',
  'sumber':'Ekspor Copernicus Browser (Sentinel Hub), akun pemilik proyek'}
if len(sys.argv)>8: t['radar']['sebelum']['waktu'],t['radar']['sesudah']['waktu']=sys.argv[8],sys.argv[9]
if len(sys.argv)>10: t['radar']['catatan']=sys.argv[10]
json.dump(data,open(J,'w'),ensure_ascii=False,indent=1)
print(json.dumps(t['radar'],ensure_ascii=False,indent=1))
