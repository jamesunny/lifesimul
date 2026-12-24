import json, math
from matplotlib.path import Path
d=json.load(open('tools/ne_110m.geojson'))
polys=[]
for f in d['features']:
    name=f['properties'].get('ADMIN','')
    if 'Antarctica' in name: continue
    g=f['geometry']
    if g['type']=='Polygon': coords=[g['coordinates']]
    else: coords=g['coordinates']
    for poly in coords:
        ring=poly[0]
        xs=[p[0] for p in ring]; ys=[p[1] for p in ring]
        if max(xs)-min(xs) > 300: continue  # skip antimeridian-crossing weirdness
        polys.append((Path(ring), min(xs), max(xs), min(ys), max(ys)))
COLS, ROWS = 96, 44
TOP, BOT = 82.0, -58.0
rows=[]
for r in range(ROWS):
    lat = TOP - (TOP-BOT)*(r+0.5)/ROWS
    line=[]
    for c in range(COLS):
        lon = -180 + 360*(c+0.5)/COLS
        land=False
        for p,x0,x1,y0,y1 in polys:
            if x0<=lon<=x1 and y0<=lat<=y1 and p.contains_point((lon,lat)):
                land=True; break
        line.append('#' if land else '.')
    rows.append(''.join(line))
print('\n'.join(rows))
print('---')
# compact: run length encode? just join with | 
open('tools/worldmask.txt','w').write('|'.join(rows))
print('chars', len('|'.join(rows)))
