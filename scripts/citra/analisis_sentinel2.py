"""Analisis perubahan Sentinel-2 L2A sebelum/sesudah 7 Des 2026 di sekitar titik rawan.
Mengikuti gerbang skill geopandas (Agent Scientifik): CRS eksplisit (UTM 47N, EPSG:32647) untuk
semua jarak/buffer, provenance per adegan, kardinalitas join dicatat. Graf jalan memakai networkx
(skill networkx): apakah ruas yang bertanda perubahan adalah 'jembatan graf' (tanpa jalur pengganti).
Keluaran adalah DUGAAN dari citra, bukan konfirmasi kerusakan."""
import json, sys, os, re, io, hashlib, numpy as np, rasterio, networkx as nx, geopandas as gpd
from rasterio.windows import from_bounds
from rasterio.warp import reproject, Resampling, transform_bounds
from rasterio.transform import from_bounds as tfb
from scipy import ndimage
from shapely.geometry import Point, LineString
from PIL import Image
B="https://sentinel-cogs.s3.us-west-2.amazonaws.com/"
REPO, OUT = sys.argv[1], sys.argv[2]
EPSG=32647; R=1250; PX=250   # kotak 2,5 km, 10 m/piksel
CLEAR=[4,5,6,7]
g=json.load(open(f"{REPO}/data/daerah-terisolasi.geojson"))
pts={f['properties']['id']:f for f in g['features'] if f['properties']['id'].startswith('ruas/')}
saring=json.load(open(sys.argv[3]))
osm=json.load(open(f"{REPO}/data/jaringan/jalan-osm.json"))
hasil=json.load(open(f"{REPO}/data/jaringan/hasil-analisis.json"))
pot={p['id']:p for p in hasil['potongan']}

# --- graf jalan (networkx): simpul OSM, sisi = ruas
G=nx.MultiGraph()
for r in osm['ruas']: G.add_edge(r['a'],r['b'],key=r['id'],m=r['m'])
Gs=nx.Graph(G)  # multigraf->graf: sisi paralel berarti ada pengganti
paralel={}
for u,v,k in G.edges(keys=True): paralel[(min(u,v),max(u,v))]=paralel.get((min(u,v),max(u,v)),0)+1
jembatan_graf=set()
for u,v in nx.bridges(Gs):
    if paralel[(min(u,v),max(u,v))]==1: jembatan_graf.add((min(u,v),max(u,v)))
ruas_gdf=gpd.GeoDataFrame([{'id':r['id'],'kelas':r['kelas'],'a':r['a'],'b':r['b']} for r in osm['ruas']],
    geometry=[LineString(r['g']) for r in osm['ruas']],crs=4326).to_crs(EPSG)
assert ruas_gdf.crs.to_epsg()==EPSG and not ruas_gdf.crs.is_geographic

def ndi(a,b):
    with np.errstate(divide='ignore',invalid='ignore'): return (a-b)/(a+b)
def baca(scene,x,y):
    t=scene.split('_')[1][3:]; d=scene.split('_')[2]
    pre=f"sentinel-s2-l2a-cogs/47/N/{t}/{d[:4]}/{int(d[4:6])}/{scene}/"
    out={}
    for b,res in [("B02",10),("B03",10),("B04",10),("B08",10),("B11",20),("SCL",20),("TCI",10)]:
        with rasterio.open("/vsicurl/"+B+pre+b+".tif") as s:
            assert s.crs.to_epsg()==EPSG
            w=from_bounds(x-R,y-R,x+R,y+R,s.transform)
            a=s.read(window=w,out_shape=(s.count,PX,PX),resampling=Resampling.nearest)
            if b=="TCI": out[b]=a
            elif b=="SCL": out[b]=a[0]
            else:  # DN -> pantulan BOA. earthsearch:boa_offset_applied=True: DN sudah diharmonisasi (persentil 5 B04 ~80), jadi cukup x 1e-4
                v=a[0].astype('float32'); v[v==0]=np.nan; out[b]=v*1e-4
    return out,B+pre
def ke_wgs(arr,x,y,mode):
    """Proyeksi ulang potongan UTM ke grid lat/lon agar pas di Leaflet imageOverlay."""
    src_t=tfb(x-R,y-R,x+R,y+R,PX,PX)
    w,s,e,n=transform_bounds(EPSG,4326,x-R,y-R,x+R,y+R)
    dst_t=tfb(w,s,e,n,PX,PX)
    bands=arr if arr.ndim==3 else arr[None]
    dst=np.zeros_like(bands)
    for i in range(bands.shape[0]):
        reproject(bands[i],dst[i],src_transform=src_t,src_crs=EPSG,dst_transform=dst_t,dst_crs=4326,resampling=mode)
    return dst,[[round(s,6),round(w,6)],[round(n,6),round(e,6)]]
def simpan_jpg(tci,path):
    im=Image.fromarray(np.moveaxis(tci[:3],0,-1).astype('uint8'))
    im.save(path,"JPEG",quality=62,optimize=True,progressive=True)
def pilih(lst,sebelum):
    if not sebelum:
        c=[s for s in lst if s['tanggal']>="20261207" and s['cerah']>=0.3]
        return max(c,key=lambda s:(s['cerah'],s['tanggal'])) if c else None
    # sebelum: utamakan 10 Nov–6 Des bila ada yang >= 80% cerah; bila tidak, yang paling cerah sejak 1 Okt
    for awal,min_c in (("20261110",0.8),("20261001",0.3)):
        c=[s for s in lst if awal<=s['tanggal']<"20261207" and s['cerah']>=min_c]
        if c: return max(c,key=lambda s:(s['cerah'],s['tanggal']))
    return None

hasil_titik=[]
os.makedirs(f"{OUT}/chip",exist_ok=True)
from pyproj import Transformer
tr=Transformer.from_crs(4326,EPSG,always_xy=True)
for pid,f in pts.items():
    p=f['properties']; lon,lat=f['geometry']['coordinates']; x,y=tr.transform(lon,lat)
    slug=pid.split('/',1)[1].replace('/','--')
    tgl_kejadian=(p.get('tanggal_kejadian') or '')
    sc=saring.get(pid,[])
    sb,ss=pilih(sc,True),pilih(sc,False)
    rec={'id':pid,'nama':p['nama'],'jenis':p['jenis'],'presisi_lokasi':p.get('presisi_lokasi'),
         'tanggal_kejadian':tgl_kejadian or None,
         'adegan_diperiksa':len(sc),'sebelum':None,'sesudah':None,'perubahan':None,'kualitas':None}
    if tgl_kejadian and tgl_kejadian<"2026-12-07" and sb and sb['tanggal']>tgl_kejadian.replace('-',''):
        rec['catatan_waktu']="Kejadian dilaporkan sebelum citra 'sebelum'; perubahan mungkin sudah terjadi di citra pertama."
    data={}
    for kunci,s in [('sebelum',sb),('sesudah',ss)]:
        if not s: continue
        d,url=baca(s['adegan'],x,y); data[kunci]=d
        tci,bnd=ke_wgs(d['TCI'],x,y,Resampling.bilinear)
        fn=f"chip/{slug}--{s['tanggal']}.jpg"; simpan_jpg(tci,f"{OUT}/{fn}")
        rec[kunci]={'tanggal':f"{s['tanggal'][:4]}-{s['tanggal'][4:6]}-{s['tanggal'][6:]}",'adegan':s['adegan'],
                    'cerah_persen':round(s['cerah']*100),'gambar':fn,'batas':bnd,'sumber':url}
    if 'sebelum' in data and 'sesudah' in data:
        a,b=data['sebelum'],data['sesudah']
        def cerah(d):
            # SCL sering melewatkan awan kumulus kecil di Aceh: tambah uji sendiri
            awan=(d['B02']>0.10)&(d['B04']<1.15*d['B02'])&(d['B08']>0.15)  # terang dan putih (tanah/pasir sungai lebih merah)
            mw=ndi(d['B03'],d['B11'])
            bayang=(d['B08']<0.12)&(mw<0)                         # gelap di NIR tetapi bukan air
            return np.isin(d['SCL'],CLEAR)&~awan&~bayang&np.isfinite(d['B08'])
        ca,cb=cerah(a),cerah(b)
        ok=ca&cb
        # tepi awan/bayangan sering lolos dari SCL: buang 80 m di sekitar piksel tidak cerah
        ok&=~ndimage.binary_dilation(~ok,iterations=8)
        nv0,nv1=ndi(a['B08'],a['B04']),ndi(b['B08'],b['B04'])
        mw0,mw1=ndi(a['B03'],a['B11']),ndi(b['B03'],b['B11'])   # MNDWI
        dn=nv1-nv0
        tanah=ok&(nv0>0.45)&(nv1<0.30)&(dn<-0.25)&(mw1<0)          # vegetasi hilang -> tanah terbuka (dugaan longsor/erosi)
        air=ok&(mw0<-0.05)&(mw1>0.10)                                # tergenang/air baru (dugaan banjir/sungai melebar)
        def bersih(m):  # buang gugus < 5 piksel (500 m2)
            lab,n=ndimage.label(m); 
            if n==0: return m
            ukuran=ndimage.sum(m,lab,range(1,n+1)); keep=np.isin(lab,np.where(ukuran>=5)[0]+1); return keep
        tanah,air=bersih(tanah),bersih(air)
        # keyakinan: piksel >= 200 m dari awan/bayangan di kedua adegan dianggap lebih dapat dipercaya
        jauh=~ndimage.binary_dilation(~(ca&cb),iterations=20)
        # kabut tipis: beda median pantulan biru (B02) di piksel cerah bersama > 0,02
        kabut=None
        if ok.sum()>100:
            db=float(np.median(a['B02'][ok])-np.median(b['B02'][ok]))
            kabut='sebelum' if db>0.02 else 'sesudah' if db<-0.02 else None
        yy,xx=np.mgrid[0:PX,0:PX]; cx=(xx+0.5)*10-R; cy=R-(yy+0.5)*10; dist=np.hypot(cx,cy)
        r500=dist<=500
        # buffer ruas OSM 25 m dalam CRS meter
        dekat=ruas_gdf[ruas_gdf.intersects(Point(x,y).buffer(R))].copy()
        ruas_info=[]
        for _,rr in dekat.iterrows():
            seg=rr.geometry.intersection(Point(x,y).buffer(R))
            if seg.is_empty: continue
            pts_l=[seg.interpolate(t) for t in np.arange(0,seg.length,10)]
            ij=[(int((R-(q.y-y))//10),int((q.x-x+R)//10)) for q in pts_l]
            ij=[(i,j) for i,j in ij if 0<=i<PX and 0<=j<PX]
            if not ij: continue
            I=np.array(ij); 
            # piksel sepanjang ruas + tetangga 1 piksel (≈ buffer 15–25 m)
            m=np.zeros((PX,PX),bool); m[I[:,0],I[:,1]]=True; m=ndimage.binary_dilation(m,iterations=2)
            nok=(m&ok).sum(); 
            if nok<10: continue
            frac=float(((tanah|air)&m).sum()/nok); frac_j=float(((tanah|air)&m&jauh).sum()/nok)
            if frac>0:
                kunci=(min(rr.a,rr.b),max(rr.a,rr.b))
                ruas_info.append({'ruas':rr.id,'kelas':rr.kelas,'persen_piksel_berubah':round(frac*100,1),'persen_jauh_awan':round(frac_j*100,1),
                                  'tanpa_jalur_pengganti':kunci in jembatan_graf,
                                  'ruas_putus_model':rr.id in (pot.get(pid,{}).get('ruas_osm') or [])})
        ruas_info.sort(key=lambda r:-r['persen_piksel_berubah'])
        n_ok=int((ok&r500).sum()); n_tot=int(r500.sum())
        rec['perubahan']={'piksel_cerah_bersama_persen':round(100*n_ok/n_tot),
            'tanah_terbuka_baru_ha':round(float((tanah&r500).sum())*0.01,2),
            'air_baru_ha':round(float((air&r500).sum())*0.01,2),
            'tanah_terbuka_baru_ha_kotak':round(float(tanah.sum())*0.01,2),'air_baru_ha_kotak':round(float(air.sum())*0.01,2),
            'tanah_terbuka_baru_ha_jauh_awan':round(float((tanah&jauh).sum())*0.01,2),'air_baru_ha_jauh_awan':round(float((air&jauh).sum())*0.01,2),
            'kabut_tipis':kabut,
            'median_dNDVI_r500':round(float(np.nanmedian(dn[ok&r500])),3) if n_ok else None,
            'ruas_osm_bertanda':ruas_info[:6]}
        # lapisan tanda perubahan (PNG transparan): merah=tanah terbuka baru, biru=air baru, abu tipis=tertutup awan
        rgba=np.zeros((4,PX,PX),'uint8')
        rgba[:,tanah]=np.array([230,40,40,120])[:,None]; rgba[:,air]=np.array([30,120,255,120])[:,None]
        rgba[:,tanah&jauh]=np.array([230,40,40,235])[:,None]; rgba[:,air&jauh]=np.array([30,120,255,235])[:,None]
        rgba[:,~ok]=np.array([255,255,255,55])[:,None]
        rgba_w,bnd=ke_wgs(rgba,x,y,Resampling.nearest)
        fn=f"chip/{slug}--perubahan.png"
        Image.fromarray(np.moveaxis(rgba_w,0,-1),'RGBA').quantize(colors=6,method=Image.Quantize.FASTOCTREE).save(f"{OUT}/{fn}",optimize=True)
        rec['perubahan']['gambar']=fn
        cov=n_ok/n_tot
        rec['kualitas']='baik' if (cov>=0.6 and not kabut) else 'terbatas'
    else:
        rec['kualitas']='tidak_ada_citra_cerah'
    hasil_titik.append(rec)
    print(pid, rec['kualitas'], rec['perubahan'] and (rec['perubahan']['tanah_terbuka_baru_ha'],rec['perubahan']['air_baru_ha'],len(rec['perubahan']['ruas_osm_bertanda'])),file=sys.stderr)
import datetime
def tautan(lat,lon,ds,layer,a,b):
    return (f"https://browser.dataspace.copernicus.eu/?zoom=15&lat={lat}&lng={lon}&datasetId={ds}&layerId={layer}"
            f"&fromTime={a}T00%3A00%3A00.000Z&toTime={b}T23%3A59%3A59.999Z&dateMode=SINGLE")
for rec in hasil_titik:
    lon,lat=pts[rec['id']]['geometry']['coordinates']
    rec['tautan']={'sentinel2':tautan(lat,lon,'S2_L2A_CDAS','1_TRUE_COLOR','2026-12-07','2026-12-09'),
                   'sentinel1_radar':tautan(lat,lon,'S1_CDAS_IW_VVVH','8_RGB-RATIO','2026-12-07','2026-12-12')}
keluaran={'metadata':{
  'dibuat':datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
  'sumber':'Sentinel-2 L2A (ESA/Copernicus), salinan COG publik di AWS Open Data (bucket sentinel-cogs, Element 84)',
  'kredit':'Contains modified Copernicus Sentinel data 2026',
  'lisensi':'Data Sentinel Copernicus: bebas dan terbuka (Legal Notice on the use of Copernicus Sentinel Data and Service Information)',
  'jendela':'sebelum = adegan paling cerah 10 Nov–6 Des bila ada yang >= 80% cerah; bila tidak, yang paling cerah sejak 1 Okt; sesudah = adegan paling cerah 7–9 Des 2026',
  'kotak_m':2*R,'resolusi_m':10,'crs_analisis':'EPSG:32647 (UTM 47N)',
  'metode':{'cerah':'SCL kelas 4–7 di kedua adegan DAN lolos uji sendiri (awan = B02 > 0,10, B04 < 1,15 x B02, B08 > 0,15; bukan gelap NIR < 0,12 di darat), dikurangi 80 m di sekitar awan/bayangan; pantulan = DN x 1e-4 (offset BOA sudah diterapkan earthsearch)',
            'tanah_terbuka_baru':'NDVI sebelum > 0,45, NDVI sesudah < 0,30, turun > 0,25, MNDWI sesudah < 0; gugus >= 5 piksel',
            'air_baru':'MNDWI (B03,B11) sebelum < -0,05 dan sesudah > 0,10; gugus >= 5 piksel',
            'jauh_awan':'tanda >= 200 m dari awan/bayangan di kedua adegan digambar pekat; yang lebih dekat digambar pucat (lebih mungkin salah)',
            'kabut_tipis':'beda median pantulan biru (B02) antar-adegan > 0,02 menandakan salah satu adegan berkabut tipis; titik itu dinilai terbatas',
            'ruas_bertanda':'piksel berubah di koridor ±20 m ruas OSM (jalan-osm.json) dalam kotak',
            'tanpa_jalur_pengganti':'ruas adalah jembatan graf (networkx.bridges) pada graf jalan OSM: bila putus, jaringan terbelah'},
  'peringatan':'Hasil ini DUGAAN dari citra satelit, bukan konfirmasi kerusakan. Awan, kabut tipis, bayangan, panen/tebang, dan sungai keruh bisa memberi tanda palsu; longsor kecil di bawah tajuk pohon atau jembatan sempit (<10 m) bisa tidak terlihat. Pastikan dengan laporan lapangan/BPBD.'},
  'titik':hasil_titik}
json.dump(keluaran,open(f"{OUT}/sentinel2-titik-rawan.json","w"),ensure_ascii=False,indent=1)
