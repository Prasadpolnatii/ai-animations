# raw Sentinel-2 (10 m near, 40 m wide) and Copernicus elevation, resampled to local east/north metres around Mount Lico
import os,numpy as np,rasterio
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MULTIRANGE='YES',VSI_CACHE='TRUE')
from rasterio.vrt import WarpedVRT; from rasterio.merge import merge; from rasterio.transform import from_origin; from rasterio.enums import Resampling as R
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
os.makedirs('data',exist_ok=True)
LAT,LON=-15.79083,37.36278
crs=f'+proj=aeqd +lat_0={LAT} +lon_0={LON} +R=6371000 +units=m'
B='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/37/L/CC/2023/6/'
def sat(name,half,n,scene='S2B_37LCC_20230609_0_L2A'):
    with rasterio.open(B+scene+'/TCI.tif') as d, WarpedVRT(d,crs=crs,transform=from_origin(-half,half,2*half/n,2*half/n),width=n,height=n,resampling=R.cubic) as v: a=v.read()
    Image.fromarray(a.transpose(1,2,0)).save(f'data/{name}.png',compress_level=1); return name,a.shape,float((a.sum(0)==0).mean())
def dem(name,half,n):
    out=np.full((n,n),np.nan,'f4')
    for la in range(14,18):
        for lo in range(36,39):
            u=f'https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_S{la:02d}_00_E{lo:03d}_00_DEM/Copernicus_DSM_COG_10_S{la:02d}_00_E{lo:03d}_00_DEM.tif'
            from math import cos,radians
            # skip tiles outside the window
            y1=(-la+1-LAT)*111195; y0=y1-111195; x0=(lo-LON)*111195*cos(radians(LAT)); x1=x0+111195
            if x0>half or x1<-half or y0>half or y1<-half: continue
            with rasterio.open(u) as d, WarpedVRT(d,crs=crs,transform=from_origin(-half,half,2*half/n,2*half/n),width=n,height=n,resampling=R.cubic,nodata=-9999) as v: a=v.read(1)
            m=(a>-9000)&np.isnan(out); out[m]=a[m]
    np.save(f'data/{name}.npy',np.nan_to_num(out,nan=600)); return name,float(np.isnan(out).mean()),float(np.nanmin(out)),float(np.nanmax(out))
with ThreadPoolExecutor(5) as ex:
    fs=[ex.submit(sat,'s_near',4096*2.5,2048),ex.submit(sat,'s_near2',4096*2.5,2048,'S2A_37LCC_20230614_0_L2A'),ex.submit(sat,'s_wide',40960,2048),ex.submit(dem,'d_near',7680,1024),ex.submit(dem,'d_wide',51200,1024)]
    for f in fs: print(f.result())
