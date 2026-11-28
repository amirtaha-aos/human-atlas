// glTF mesh associations can be shared by mirrored instances. Source extras
// retain the anatomical identity on each node (or on a multi-primitive parent).
export function resolveAnatomyRecord(mesh, parser, lookup) {
  for (let node = mesh; node; node = node.parent) {
    if (node.userData?.za_name && lookup.has(node.userData.za_name)) {
      return lookup.get(node.userData.za_name);
    }
  }
  for (let node = mesh; node; node = node.parent) {
    const index = parser.associations.get(node)?.nodes;
    if (index === undefined) continue;
    const source = parser.json.nodes[index];
    const record = lookup.get(source.extras?.za_name) || lookup.get(source.name);
    if (record) return record;
  }
  return lookup.get(mesh.name);
}

export function registeredGeometry(mesh, center, scale = 1) {
  const geometry = mesh.geometry.clone();
  geometry.applyMatrix4(mesh.matrixWorld);
  // Baking a reflection removes the renderer's automatic winding correction.
  if (mesh.matrixWorld.determinant() < 0 && geometry.index) {
    const indices = geometry.index.array;
    for (let i = 0; i < indices.length; i += 3) {
      [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
    }
    geometry.index.needsUpdate = true;
  }
  if (center) geometry.translate(-center.x, -center.y, -center.z);
  geometry.scale(scale, scale, scale);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
