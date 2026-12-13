"""Pack audio/<key>.ogg files into a few files (each <= 20 MB, the transfer limit is 25 MB):
python -I pack_audio.py <ogg_dir> <audio_out_dir>
Writes pack0.bin, pack1.bin, ..., pack.json ({key:[file_no, offset, length]}) and index.json (list of keys).
In the installed app these files live in resources/audio (electron-builder extraResources); server.js also looks in static/audio."""
import json, os, sys, glob
src, dst = sys.argv[1], sys.argv[2]
if len(sys.argv) > 3 and sys.argv[3] == '--append':
    # 1.9.1: старые pack*.bin не трогаем, новые записи — в новый pack<N>.bin (ставить на ПК нужно только его + pack.json + index.json)
    idx = json.load(open(os.path.join(dst, 'pack.json')))
    n = max(v[0] for v in idx.values()) + 1
    new = [f for f in sorted(os.listdir(src)) if f.endswith('.ogg') and f[:-4] not in idx]
    LIMIT = 20 * 1024 * 1024
    out, off = None, 0
    for f in new:
        b = open(os.path.join(src, f), 'rb').read()
        if out is None or off + len(b) > LIMIT:
            if out: out.close(); n += 1
            out = open(os.path.join(dst, f'pack{n}.bin'), 'wb'); off = 0
        out.write(b); idx[f[:-4]] = [n, off, len(b)]; off += len(b)
    if out: out.close()
    json.dump(idx, open(os.path.join(dst, 'pack.json'), 'w'), separators=(',', ':'))
    json.dump(sorted(idx), open(os.path.join(dst, 'index.json'), 'w'))
    print('appended', len(new), 'total', len(idx))
    sys.exit(0)
os.makedirs(dst, exist_ok=True)
for old in glob.glob(os.path.join(dst, 'pack*.bin')): os.remove(old)
LIMIT = 20 * 1024 * 1024
idx, n, off, out = {}, 0, 0, None
for f in sorted(os.listdir(src)):
    if not f.endswith('.ogg'): continue
    b = open(os.path.join(src, f), 'rb').read()
    if out is None or off + len(b) > LIMIT:
        if out: out.close(); n += 1
        out = open(os.path.join(dst, f'pack{n}.bin'), 'wb'); off = 0
    out.write(b); idx[f[:-4]] = [n, off, len(b)]; off += len(b)
if out: out.close()
json.dump(idx, open(os.path.join(dst, 'pack.json'), 'w'), separators=(',', ':'))
json.dump(sorted(idx), open(os.path.join(dst, 'index.json'), 'w'))
print('packed', len(idx), 'files', n + 1)
