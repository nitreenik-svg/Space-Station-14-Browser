"""Read original resources from an SS14 launcher cache without changing it.

Usage by import_ui.py: --cache PATH --zstd PATH [--version ID]
The launcher and native zstd.dll must be from the user's existing SS14 install.
"""
import argparse,ctypes,os,pathlib,sqlite3

parser=argparse.ArgumentParser()
parser.add_argument('--cache',type=pathlib.Path,default=pathlib.Path(os.environ.get('LOCALAPPDATA',''))/'Space Station 14/launcher/content.db')
parser.add_argument('--zstd',type=pathlib.Path,default=pathlib.Path(os.environ.get('ProgramFiles(x86)',r'C:\Program Files (x86)'))/'Steam/steamapps/common/Space Station 14 Playtest/bin_x64/zstd.dll')
parser.add_argument('--version',type=int)
args,extra_args=parser.parse_known_args()
if not args.cache.is_file():raise FileNotFoundError('SS14 launcher cache not found; supply --cache')
c=sqlite3.connect(args.cache.resolve().as_uri()+'?mode=ro&immutable=1',uri=True)
VERSION=args.version
if VERSION is None:
 row=c.execute("select Id from ContentVersion where ForkId='wizards' order by LastUsed desc limit 1").fetchone()
 if row is None:raise ValueError('No official wizards content version cached; supply a verified --version')
 VERSION=row[0]
z=ctypes.CDLL(str(args.zstd.resolve()))
z.ZSTD_decompress.argtypes=[ctypes.c_void_p,ctypes.c_size_t,ctypes.c_void_p,ctypes.c_size_t]
z.ZSTD_decompress.restype=ctypes.c_size_t
def get(path):
 row=c.execute('select Compression,Size,Data from ContentManifest m join Content c on c.Id=m.ContentId where VersionId=? and Path=?',(VERSION,path)).fetchone()
 if row is None:raise KeyError(path)
 comp,size,data=row
 if comp==0:return data
 if comp!=2:raise ValueError('Unsupported cache compression '+str(comp))
 if not 0<=size<=256*1024*1024:raise ValueError('Resource exceeds extraction limit')
 output=ctypes.create_string_buffer(size)
 n=z.ZSTD_decompress(output,size,data,len(data))
 if n!=size:raise ValueError('Resource decompression failed for '+path)
 return output.raw
