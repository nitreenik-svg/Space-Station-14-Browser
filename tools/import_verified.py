"""Write verified ZIP members to an isolated Git ref, preserving bytes and executable bits."""
import hashlib
import os
from pathlib import Path, PurePosixPath
import subprocess
import sys
import zipfile

game = 'original/space-station-14/'
engine = game + 'RobustToolbox/'
sources = [
    (game, 'b99a375be8c7b69f9dcc119ee753e03f751ae853', 42972, '50265cf53e9a7ca3fdd710aa04aac3f9a1288fa8dcc7ec48d673a369b3bc953e'),
    (engine, 'df4fc30b8f2e6bbf6b3ad5bc01c97f4767db5da7', 2708, '74a58286da18017a2387ea155f6014067eb9221cc97725a705e1e608a4f44703'),
]
deps = [
    ('Lidgren.Network/Lidgren.Network','lidgren-network-gen3','4a111ba2e392bc0adcf2b724999c40cbbaae4662'),
    ('XamlX','XamlX','8d9b5a8c670cf410308f85e3914373d848ccf698'),
    ('Robust.LoaderApi','Robust.LoaderApi','2b6a7db8d85166b345302e446a8492a213fc92aa'),
    ('cefglue','cefglue','f8f5135dbcb6d1c1638043966d7a7c620676b5f8'),
]
expected = {}
def emit(s):
    stream.write(s.encode())

def entry(path, data, mode='100644'):
    if path in expected or any(c in path for c in '\r\n\\'):
        raise ValueError(path)
    raw = path.encode()
    expected[raw] = (mode.encode(), hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest().encode())
    emit(f'M {mode} inline {path}\ndata {len(data)}\n')
    stream.write(data)
    emit('\n')

with Path(sys.argv[3]).open('wb') as stream:
    emit('commit refs/heads/verified-input\n')
    emit(f'committer github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com> {int(os.environ.get("STAMP","1790000000"))} +0000\n')
    emit('data <<END\nImport verified vanilla SS14 and RobustToolbox archives with license files\nEND\ndeleteall\n')
    for (prefix,rev,count,digest), archive in zip(sources,sys.argv[1:3]):
        h=hashlib.sha256()
        n=0
        with zipfile.ZipFile(archive) as z:
            if z.comment.decode()!=rev:
                raise ValueError('Unexpected archive revision')
            for member in sorted(z.infolist(), key=lambda m:m.filename):
                if member.is_dir():
                    continue
                name=member.filename.split('/',1)[1]
                if not name or name.startswith('/') or any(x.casefold() in ('.git','..','_skilltrees','skilltrees') for x in PurePosixPath(name).parts):
                    raise ValueError(name)
                data=z.read(member)
                h.update(name.encode()+b'\0'+hashlib.sha256(data).digest())
                entry(prefix+name,data,'100755' if member.external_attr>>16 & 0o111 else '100644')
                n+=1
        if n!=count or h.hexdigest()!=digest:
            raise ValueError(f'Archive mismatch {n} {h.hexdigest()}')
        print(prefix,n,h.hexdigest())
    modules=''
    for path,repo,sha in deps:
        path=engine+path
        modules+=f'[submodule "{path}"]\n\tpath = {path}\n\turl = https://github.com/space-wizards/{repo}.git\n'
        emit(f'M 160000 {sha} {path}\n')
        expected[path.encode()]=(b'160000',sha.encode())
    entry('.gitmodules',modules.encode())
    entry('README.md',('''# Vanilla Space Station 14 source snapshot

The [game](original/space-station-14) and [RobustToolbox](original/space-station-14/RobustToolbox)
are stored directly in this branch. Four engine dependencies remain pinned Git submodules.
Use a recursive checkout to include them. The browser work is on the
[original-ui-port branch](https://github.com/nitreenik-svg/Space-Station-14-Browser/tree/original-ui-port).

All upstream notices and resource attribution files are preserved in place.
See the [game license](original/space-station-14/LICENSE.TXT) and the engine license files.
Asset licenses vary by resource. This snapshot contains no local SkillTrees changes.

Each digest below hashes the concatenation, in sorted relative path order, of
the UTF-8 path, a NUL byte and the binary SHA-256 of the member contents.

''' + ''.join(f'- {rev} ({count} files) `{digest}`\n' for _,rev,count,digest in sources)).encode())
    emit('\ndone\n')
with Path(sys.argv[3]).open('rb') as stream:
    subprocess.run(['git','fast-import','--quiet','--done'],stdin=stream,check=True)
actual={}
for line in subprocess.check_output(['git','ls-tree','-rz','verified-input']).split(b'\0'):
    if line:
        meta,name=line.split(b'\t',1)
        mode,kind,sha=meta.split()
        actual[name]=(mode,sha)
if actual!=expected:
    raise ValueError('Staged tree differs from verified files')
print('Verified Git objects:',len(actual))
