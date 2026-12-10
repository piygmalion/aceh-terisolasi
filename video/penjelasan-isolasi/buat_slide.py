import json, html
A='/tmp/at/data/'
g=json.load(open(A+'daerah-terisolasi.geojson'))['features']
bt=json.load(open(A+'rujukan/batas-desa-terisolasi.geojson'))['features']
W,H=1080,1920
LA0,LA1,LO0,LO1=3.76,4.95,96.42,97.64
MX,MY,MW,MH=40,300,1000,1300
import math
k=min(MW/(LO1-LO0), MH/(LA1-LA0))
ox=MX+(MW-(LO1-LO0)*k)/2; oy=MY+(MH-(LA1-LA0)*k)/2
def P(lo,la): return ox+(lo-LO0)*k, oy+(LA1-la)*k
WARNA={'terputus':'#e5384f','terbatas':'#f2a900','pulih':'#2fb36d','belum_diketahui':'#8a94a6'}
CSS='''*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:#0e1726;color:#f4f6fa;font-family:Inter,sans-serif;overflow:hidden;position:relative}
.top{position:absolute;top:70px;left:70px;right:70px}.kicker{font-size:34px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#ff6b7d}
h1{font-size:84px;line-height:1.05;font-weight:800;margin-top:24px}h2{font-size:60px;line-height:1.1;font-weight:800;margin-top:18px}
.mid{position:absolute;left:70px;right:70px;top:50%;transform:translateY(-50%)}.big{font-size:300px;font-weight:900;line-height:.95;letter-spacing:-.03em}
.sub{font-size:46px;line-height:1.3;color:#c9d2e0;margin-top:26px}.foot{position:absolute;left:70px;right:70px;bottom:80px;font-size:28px;color:#8a97ad;line-height:1.4}
.row{display:flex;align-items:center;gap:26px;margin-top:34px}.lbl{font-size:44px;font-weight:700;width:330px}.bar{height:64px;border-radius:14px}.n{font-size:56px;font-weight:800}
.chip{display:inline-block;font-size:34px;font-weight:700;padding:12px 24px;border-radius:40px;margin:8px 10px 0 0}
.cols{display:flex;gap:40px;margin-top:30px}.col{flex:1}.col h3{font-size:36px;color:#ff6b7d;margin-bottom:12px}.col p{font-size:33px;line-height:1.42;color:#e3e8f0}
.k{font-size:30px;color:#8a97ad;font-weight:600}'''
def page(body): return f'<!doctype html><html><head><meta charset=utf-8><style>{CSS}</style></head><body>{body}</body></html>'
FOOT='<div class="foot">Data per 9 Desember 2026 · BPBD, BNPB, media lokal · dihimpun di peta operasi daerah terisolasi</div>'
S={}
S['01-judul']=page(f'''<div class="mid"><div class="kicker">Aceh · Desember 2026</div><h1 style="font-size:104px">Desa-desa yang kembali terisolasi</h1>
<div class="sub">Hujan deras 4–8 Desember memutus jalan dan jembatan di Aceh Tengah, Bener Meriah, dan Gayo Lues.</div></div>{FOOT}''')
# map
poly=''
for f in bt:
    gm=f['geometry'];rings=gm['coordinates'] if gm['type']=='Polygon' else [r for p in gm['coordinates'] for r in p]
    for r in rings[:1] if gm['type']=='Polygon' else rings:
        pts=' '.join('%.1f,%.1f'%P(x,y) for x,y in r[::3])
        poly+=f'<polygon points="{pts}" fill="#e5384f" fill-opacity=".16" stroke="#e5384f" stroke-opacity=".35" stroke-width="1.5"/>'
dots=''
for f in sorted(g,key=lambda f:f['properties']['status_akses']=='terputus'):
    q=f['properties'];x,y=P(*f['geometry']['coordinates']);c=WARNA[q['status_akses']]
    if q['jenis']=='desa': dots+=f'<circle cx="{x:.1f}" cy="{y:.1f}" r="17" fill="{c}" stroke="#0e1726" stroke-width="4"/>'
    else: dots+=f'<rect x="{x-15:.1f}" y="{y-15:.1f}" width="30" height="30" transform="rotate(45 {x:.1f} {y:.1f})" fill="{c}" stroke="#0e1726" stroke-width="4"/>'
lab=''
for n,lo,la,dx in [('Takengon',96.849,4.624,1),('Blangkejeren',97.335,3.987,-1),('Danau Laut Tawar',96.93,4.61,1)]:
    x,y=P(lo,la);anc='start' if dx>0 else 'end'
    lab+=f'<circle cx="{x:.1f}" cy="{y:.1f}" r="7" fill="#fff"/><text x="{x+16*dx:.1f}" y="{y+10:.1f}" text-anchor="{anc}" font-size="30" fill="#fff" font-weight="600" paint-order="stroke" stroke="#0e1726" stroke-width="8">{n}</text>' if n!='Danau Laut Tawar' else ''
import collections
kc=collections.defaultdict(list)
for f in g:
    q=f['properties']
    if q['jenis']=='desa': kc[(q['kecamatan'],q['kabupaten'])].append(f['geometry']['coordinates'])
lab+='<text x="%.1f" y="%.1f" text-anchor="end" font-size="34" fill="#c9d2e0" font-weight="800">GUMPANG · GAYO LUES</text>'%(P(97.47,3.86));
for (n,kb),pts in kc.items():
    if len(pts)<3: continue
    lo=sum(p[0] for p in pts)/len(pts);la=max(p[1] for p in pts)
    x,y=P(lo,la);x-=110 if n=='Mesidah' else 0;y-=10 if n=='Mesidah' else 0;lab+=f'<text x="{x:.1f}" y="{y-34:.1f}" text-anchor="middle" font-size="34" fill="#c9d2e0" font-weight="800" paint-order="stroke" stroke="#0e1726" stroke-width="8">{n.upper()}</text><text x="{x:.1f}" y="{y-6:.1f}" text-anchor="middle" font-size="24" fill="#8a97ad" font-weight="600" paint-order="stroke" stroke="#0e1726" stroke-width="6">{kb}</text>'
leg='<div style="position:absolute;left:70px;bottom:170px;font-size:32px;line-height:1.7">'+''.join(f'<div><span style="display:inline-block;width:26px;height:26px;border-radius:50%;background:{c};vertical-align:-3px;margin-right:16px"></span>{t}</div>' for c,t in [('#e5384f','Terputus'),('#f2a900','Terbatas'),('#2fb36d','Sudah pulih')])+'<div><span style="display:inline-block;width:22px;height:22px;transform:rotate(45deg);border:3px solid #c9d2e0;vertical-align:-2px;margin:0 18px 0 3px"></span>Titik jalan / jembatan · ● desa</div></div>'
S['02-peta']=page(f'''<div class="top"><div class="kicker">Peta</div><h2>Desa dan ruas jalan terdampak</h2></div>
<svg width="1080" height="1920" style="position:absolute;left:0;top:0">{poly}{dots}{lab}</svg>{leg}<div class="foot">Titik = perkiraan pusat desa, bukan untuk navigasi · data per 9 Des 2026</div>''')
S['03-desa']=page(f'''<div class="mid"><div class="kicker">Desa terputus</div><div class="big" style="color:#ff6b7d">32</div><div class="sub" style="margin-top:0">desa masih tidak bisa dijangkau lewat darat</div>
<div class="row"><div class="lbl">Bener Meriah</div><div class="bar" style="width:{18*24}px;background:#e5384f"></div><div class="n">18</div></div>
<div class="row"><div class="lbl">Aceh Tengah</div><div class="bar" style="width:{14*24}px;background:#e5384f"></div><div class="n">14</div></div>
<div class="row"><div class="lbl">Gayo Lues</div><div class="bar" style="width:6px;background:#8a97ad"></div><div class="n" style="font-size:36px;color:#c9d2e0">belum ada daftar resmi</div></div></div>{FOOT}''')
byk={}
for f in g:
    q=f['properties']
    if q['jenis']=='desa' and q['status_akses']=='terputus': byk.setdefault((q['kabupaten'],q['kecamatan']),[]).append(q['nama'])
def col(kab):
    return ''.join(f'<p><b style="color:#fff">{kc}</b> <span class=k>({len(v)})</span><br>{", ".join(v)}</p><div style="height:22px"></div>' for (kb,kc),v in byk.items() if kb==kab)
S['04-nama']=page(f'''<div class="top"><div class="kicker">Di mana saja</div><h2>Terbanyak di Syiah Utama, Ketol, dan Mesidah</h2>
<div class="cols"><div class="col"><h3>Bener Meriah</h3>{col("Bener Meriah")}</div><div class="col"><h3>Aceh Tengah</h3>{col("Aceh Tengah")}</div></div></div>{FOOT}''')
S['05-jalan']=page(f'''<div class="mid"><div class="kicker">Jalan dan jembatan</div>
<div style="display:flex;gap:60px;align-items:flex-end"><div><div class="big" style="color:#ff6b7d">15</div><div class="sub" style="margin-top:0">putus total</div></div>
<div><div class="big" style="color:#f2a900;font-size:220px">11</div><div class="sub" style="margin-top:0">bisa dilalui terbatas</div></div></div>
<div class="sub" style="margin-top:60px">Jembatan bailey di Ketol hanyut 8 Desember. Jalan nasional Blangkejeren–Kutacane amblas di Gumpang Lempuh, Gayo Lues.</div>
<div class="sub" style="font-size:34px;color:#8a97ad">BPBD Bener Meriah mencatat 22 ruas jalan putus; hanya yang disebut namanya yang dipetakan.</div></div>{FOOT}''')
S['06-warga']=page(f'''<div class="mid"><div class="kicker">Warga</div><div class="big" style="color:#7fb0ff;font-size:200px">±15.000</div>
<div class="sub" style="margin-top:0">warga terdaftar di 35 desa yang terdampak</div>
<div style="margin-top:50px"><span class="chip" style="background:#1d3157;color:#a9c8ff">894 bayi & balita</span><span class="chip" style="background:#1d3157;color:#a9c8ff">2.062 anak</span><span class="chip" style="background:#1d3157;color:#a9c8ff">798 lansia</span><span class="chip" style="background:#1d3157;color:#a9c8ff">38 penyandang disabilitas</span></div>
<div class="sub" style="font-size:36px;color:#f2a900;margin-top:50px">Estimasi penduduk terdaftar dari profil desa, bukan hitungan warga yang terjebak.</div></div>{FOOT}''')
S['07-bangunan']=page(f'''<div class="mid"><div class="kicker">Bangunan publik</div><div class="big">50</div><div class="sub" style="margin-top:0">bangunan publik di desa terisolasi perlu dicek kondisinya</div>
<div class="row"><div class="lbl">Sekolah</div><div class="bar" style="width:{38*13}px;background:#7fb0ff"></div><div class="n">38</div></div>
<div class="row"><div class="lbl">Masjid & meunasah</div><div class="bar" style="width:{6*13}px;background:#7fb0ff"></div><div class="n">6</div></div>
<div class="row"><div class="lbl">Puskesmas</div><div class="bar" style="width:{2*13}px;background:#7fb0ff"></div><div class="n">2</div></div>
<div class="row"><div class="lbl">Lainnya</div><div class="bar" style="width:{4*13}px;background:#7fb0ff"></div><div class="n">4</div></div></div><div class="foot">Sumber lokasi: OpenStreetMap & data desa · data per 9 Des 2026</div>''')
items=[('Buka akses','jalan & jembatan, termasuk jembatan bailey Ketol dan jalan nasional Bireuen–Takengon'),('Pangan','warga di Karang Ampar, Bergang, Pantan Reduk sulit mendapat kebutuhan pokok'),('BBM','kendala utama distribusi di Bener Meriah'),('Air bersih','23 titik sarana air bersih & PDAM rusak di Bener Meriah')]
S['08-kebutuhan']=page('<div class="mid"><div class="kicker">Kebutuhan mendesak</div><h2 style="margin-bottom:30px">Yang paling dibutuhkan sekarang</h2>'+''.join(f'<div style="margin-top:40px;border-left:10px solid #e5384f;padding-left:30px"><div style="font-size:54px;font-weight:800">{a}</div><div class="sub" style="margin-top:8px;font-size:36px">{b}</div></div>' for a,b in items)+'</div>'+FOOT)
S['09-ajakan']=page('''<div class="mid"><div class="kicker">Lihat & lapor</div><h2>Peta operasi diperbarui terus</h2>
<div class="sub">Peta daerah terisolasi + peringatan hujan BMKG per desa:</div><div style="font-size:46px;font-weight:800;color:#7fb0ff;margin-top:16px">piygmalion.github.io/aceh-terisolasi</div>
<div class="sub" style="margin-top:60px">Kirim foto atau video kondisi di daerahmu:</div><div style="font-size:46px;font-weight:800;color:#7fb0ff;margin-top:16px">thedryingmemories.id/lapor</div>
<div class="sub" style="font-size:32px;color:#8a97ad;margin-top:80px">Bukan situs resmi pemerintah. Untuk evakuasi, ikuti BPBD dan BMKG setempat.<br>Narasi suara dibuat dengan AI.</div></div>''')
for n,h in S.items(): open(f'/tmp/vid/out/{n}.html','w').write(h)
print(list(S))
