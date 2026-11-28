#!/usr/bin/env python3
"""Lossless attribute repacking; no geometry simplification or coordinate quantization."""
import copy
import hashlib
import json
import pathlib
import struct

ROOT = pathlib.Path(__file__).resolve().parents[3]
SOURCE = ROOT / 'scripts/reference/eye/hra-eye-source.glb'
DEST = ROOT / 'dist/assets/eye/hra-eye.glb'
SIZE = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
data = SOURCE.read_bytes()
assert struct.unpack_from('<III', data) == (0x46546C67, 2, len(data))
json_len, json_type = struct.unpack_from('<II', data, 12)
assert json_type == 0x4E4F534A
doc = json.loads(data[20:20 + json_len])
bin_len, bin_type = struct.unpack_from('<II', data, 20 + json_len)
assert bin_type == 0x004E4942
binary = data[28 + json_len:28 + json_len + bin_len]
out = copy.deepcopy(doc)
out['accessors'], out['bufferViews'] = [], []
blob = bytearray()
stats = []

def rows(index):
    a = doc['accessors'][index]
    assert 'sparse' not in a
    v = doc['bufferViews'][a['bufferView']]
    size = SIZE[a['componentType']] * WIDTH[a['type']]
    stride = v.get('byteStride', size)
    offset = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return [binary[offset + i * stride:offset + i * stride + size] for i in range(a['count'])]

def accessor(source, raw, count, component=None, minmax=None, normalized=None):
    while len(blob) % 4:
        blob.append(0)
    vi = len(out['bufferViews'])
    out['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw)})
    blob.extend(raw)
    a = copy.deepcopy(doc['accessors'][source])
    a.update(bufferView=vi, byteOffset=0, count=count)
    if component is not None:
        a['componentType'] = component
    if normalized is not None:
        a['normalized'] = normalized
    if minmax is not None:
        a['min'], a['max'] = minmax
    out['accessors'].append(a)
    return len(out['accessors']) - 1

for mi, mesh in enumerate(doc['meshes']):
    for pi, prim in enumerate(mesh['primitives']):
        assert prim.get('mode', 4) == 4
        names = sorted(prim['attributes'])
        values = {k: rows(prim['attributes'][k]) for k in names}
        indices = [int.from_bytes(v, 'little') for v in rows(prim['indices'])]
        old_hash = hashlib.sha256()
        new_hash = hashlib.sha256()
        tuples, mapping, unique, remapped = {}, {}, [], []
        for i in indices:
            key = b''.join(values[k][i] for k in names)
            old_hash.update(key)
            if i not in mapping:
                if key not in tuples:
                    tuples[key] = len(unique)
                    unique.append(i)
                mapping[i] = tuples[key]
            remapped.append(mapping[i])
        for i in remapped:
            new_hash.update(b''.join(values[k][unique[i]] for k in names))
        assert old_hash.digest() == new_hash.digest(), 'Vertex attribute sequence changed'
        p = out['meshes'][mi]['primitives'][pi]
        p['attributes'] = {}
        for k in names:
            raw = b''.join(values[k][i] for i in unique)
            if k == 'COLOR_0':
                # Source colors are already exact float32 encodings of 8-bit RGBA.
                # Confirm every component decodes identically before compacting.
                colors = struct.unpack('<' + 'f' * (len(raw) // 4), raw)
                compact = bytes(round(v * 255) for v in colors)
                recovered = struct.pack('<' + 'f' * len(colors), *(v / 255 for v in compact))
                assert recovered == raw, 'Source color is not exactly representable as normalized uint8'
                p['attributes'][k] = accessor(prim['attributes'][k], compact, len(unique), 5121, normalized=True)
            else:
                p['attributes'][k] = accessor(prim['attributes'][k], raw, len(unique))
        comp, fmt = (5123, 'H') if len(unique) <= 65536 else (5125, 'I')
        p['indices'] = accessor(prim['indices'], struct.pack('<' + fmt * len(remapped), *remapped), len(remapped), comp, ([min(remapped)], [max(remapped)]))
        stats.append({'mesh': mesh.get('name'), 'originalVertices': len(values['POSITION']), 'deduplicatedVertices': len(unique), 'triangles': len(indices) // 3, 'triangleAttributeSha256': old_hash.hexdigest()})
while len(blob) % 4:
    blob.append(0)
out['buffers'] = [{'byteLength': len(blob)}]
out['asset']['extras'] = {'processing': 'Lossless attribute repacking. Original vertex colors are exact float32 encodings of normalized 8-bit RGBA, stored as normalized UINT8 and verified to decode bit-identically. No geometry, normal, topology or coordinate changes.'}
json_bytes = json.dumps(out, separators=(',', ':')).encode()
json_bytes += b' ' * (-len(json_bytes) % 4)
packed = struct.pack('<III', 0x46546C67, 2, 28 + len(json_bytes) + len(blob))
packed += struct.pack('<II', len(json_bytes), 0x4E4F534A) + json_bytes
packed += struct.pack('<II', len(blob), 0x004E4942) + blob
DEST.write_bytes(packed)
report = {'sourceBytes': len(data), 'outputBytes': len(packed), 'sourceSha256': hashlib.sha256(data).hexdigest(), 'outputSha256': hashlib.sha256(packed).hexdigest(), 'identicalTriangleAttributeSequences': True, 'vertexColorsDecodeBitIdenticallyToSourceFloat32': True, 'meshes': stats}
(SOURCE.parent / 'lossless-repack-validation.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({k: v for k, v in report.items() if k != 'meshes'}, indent=2))
