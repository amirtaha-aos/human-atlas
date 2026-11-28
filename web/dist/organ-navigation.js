import {tissueTemplate} from './tissue-anatomy.js?v=20261027g';
export function scopeFromQuery(query, manifest, catalog) {
  const organId = query.get('organ'), structureId = query.get('structure');
  if (organId) {
    const organ = catalog.organs.find(item => item.id === organId);
    if (!organ) throw new Error('UNKNOWN_ORGAN');
    return {...organ, members: new Set(organ.partIds), surfaces: new Set(organ.surfaceIds)};
  }
  if (structureId) {
    const record = manifest.nodes.find(item => item.id === structureId);
    if (!record) throw new Error('UNKNOWN_STRUCTURE');
    const tissue=tissueTemplate(record);
    return {
      id: structureId, kind: 'structure', fa: record.label, en: record.label,
      partIds: [record.id], members: new Set([record.id]), surfaceIds: [], surfaces: new Set(),
      count: 1, systems: [record.system], tree: tissue?.tree||[], sources: tissue?.sources||[], region: record.region,
      summaryFa: 'این ساختار در دادهٔ فعلی به صورت یک قطعه مدل شده است؛ اجزای داخلی آن هندسهٔ جداگانه ندارند.',
      summaryEn: 'This structure is represented by one mesh in the current dataset; its internal substructures have no separate geometry.'
    };
  }
  return null;
}

export function destinationForRecord(record, catalog) {
  const organ = catalog.organs.find(item => item.id === catalog.recordToOrgan[record.id]);
  if (['brain','eye'].includes(organ?.viewer)) return organDestination(organ);
  if (!organ || organ.kind === 'region') return 'organ.html?' + new URLSearchParams({structure: record.id});
  return 'organ.html?' + new URLSearchParams({organ: organ.id, part: record.id});
}

export function organDestination(organ) {
  return 'organ.html?' + new URLSearchParams({organ: organ.id});
}

export function flattenComposition(tree) {
  return tree.flatMap(node => [node, ...flattenComposition(node.children || [])]);
}
