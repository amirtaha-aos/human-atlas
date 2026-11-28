// Teaching groups over the reference model's named parcels, not new segmentations.
// A shared landmark may occur in two chapters. Each parcel has exactly one
// family within a chapter; its left/right instances retain their original IDs.
const chapters=[
  ['frontal','لوب پیشانی','Frontal lobe','1–3',[
    ['precentral','پیش‌مرکزی و پاراسنترال','Precentral & paracentral','Precentral gyrus|Precentral sulcus (inferior part)|Precentral sulcus (Superior part)|Paracentral gyrus and sulcus|Paracentral sulcus'],
    ['dorsal','پیشانی فوقانی و میانی','Superior & middle frontal','Superior frontal gyrus|Middle frontal gyrus|Superior frontal sulcus|Inferior frontal sulcus'],
    ['inferior','پیشانی تحتانی و شاخه‌های شیار جانبی','Inferior frontal & lateral sulcus branches','Opercular part of inferior frontal gyrus|Triangular part of inferior frontal gyrus|Orbital part of inferior frontal gyrus|Lat Fis-ant-Horizont|Lat Fis-ant-Vertical'],
    ['orbital','سطح حدقه‌ای','Orbital surface','Orbital gyri|Orbital sulci (H-shaped orbital sulci)|Orbital sulci (Lateral Orbital sulcus)|Straight gyrus (Gyrus rectus)|Olfactory sulcus'],
    ['polar','قطب و لبهٔ پیشانی','Frontal pole & margin','Transverse frontopolar gyrus and sulcus|Orbital gyri (Frontomarginal gyrus and sulcus)']
  ]],
  ['parietal','لوب آهیانه','Parietal lobe','3–5',[
    ['central','پس‌مرکزی و پاراسنترال','Postcentral & paracentral','Postcentral gyrus|Central sulcus|Postcentral sulcus|Paracentral gyrus and sulcus|Paracentral sulcus'],
    ['superior','لوبول فوقانی و شیار داخل‌آهیانه‌ای','Superior lobule & intraparietal sulcus','Superior parietal lobule|Intraparietal sulcus'],
    ['inferior','لوبول آهیانه‌ای تحتانی','Inferior parietal lobule','Angular gyrus|Supramarginal gyrus|Sulcus interm prim-Jensen'],
    ['medial','سطح داخلی','Medial surface','Precuneus|Subparietal sulcus|Parieto-occipital sulcus']
  ]],
  ['temporal','لوب گیجگاهی','Temporal lobe','5–6',[
    ['lateral','سطح جانبی','Lateral surface','Superior temporal gyrus (Lateral part)|Superior temporal sulcus|Middle temporal gyrus|Inferior temporal sulcus|Inferior temporal gyrus'],
    ['plane','صفحهٔ گیجگاهی و شیار جانبی','Temporal plane & lateral sulcus','Transverse temporal gyri|Temporal plane|Lat Fis-post'],
    ['basal','سطح قاعده‌ای و داخلی','Basal & medial surface','Lateral occipitotemporal gyrus|Occipitotemporal sulcus (Lateral part)|Medial occipitotemporal gyrus (Parahippocampal)|Collateral sulcus'],
    ['pole','قطب گیجگاهی','Temporal pole','Temporal pole']
  ]],
  ['occipital','لوب پس‌سری','Occipital lobe','7–8',[
    ['calcarine','اطراف شیار کالکارین','Calcarine region','Calcarine sulcus|Cuneus|Lingual gyrus'],
    ['convexity','شکنج‌های سطح خارجی','Convexity gyri','Superior occipital gyri|Lateral occipital gyrus (Middle occipital gyrus)|Inferior occipital gyrus and sulcus'],
    ['sulci','شیارها و مرزها','Sulci & boundaries','Anterior occipital sulcus|Lunate sulcus|Transverse occipital sulcus|Posterior transverse collateral sulcus|Parieto-occipital sulcus'],
    ['pole','قطب پس‌سری','Occipital pole','Occipital pole']
  ]],
  ['insula','قشر اینسولا','Insular cortex','8–9',[
    ['surface','سطح اینسولا (قطعهٔ ترکیبی)','Insular surface (combined parcel)','Insula (Subcentral gyrus and ant. and post. sulci)'],
    ['boundary','شیار پیرامونی','Peri-insular boundary','Circular sulcus of insula']
  ]],
  ['cingulate','قشر سینگولیت','Cingulate cortex','9',[
    ['middle','قطعات میانی','Middle parcels','Cingulate gyrus and sulcus (Middle anterior part)|Cingulate gyrus and sulcus (Middle posterior part)'],
    ['posterior','قطعات خلفی','Posterior parcels','Cingulate gyrus and sulcus (Posterior dorsal part)|Cingulate gyrus (Posteroventral part)'],
    ['marginal','شاخهٔ حاشیه‌ای شیار','Marginal sulcal branch','Cingulate sulcus (Marginal part)']
  ]],
  ['limbic','سامانهٔ لیمبیک','Limbic system','10–11',[
    ['hippocampal','هیپوکامپ و پاراهیپوکامپ','Hippocampal region','Hippocampus|Medial occipitotemporal gyrus (Parahippocampal)'],
    ['amygdala','هسته‌های آمیگدالا','Amygdalar nuclei','Basolateral complex|Lateral nucleus|Central nucleus|Corticomedial group'],
    ['forebrain','اکومبنس و هسته‌های سپتال','Accumbens & septal nuclei','Nucleus accumbens|Septal nuclei'],
    ['diencephalic','ساختارهای دیانسفال','Diencephalic structures','Mamillary body|Anterior nuclei of thalamus|Mediodorsal nucleus|Habenula'],
    ['pathways','راه‌های ارتباطی','Connecting pathways','Fornix|Stria terminalis|Uncinate fasciculus']
  ]]
];
const hues=[18,169,262,49,211];
// One hue family per subgroup, a stable shade per named structure, the same
// shade for homologous structures. Hex works in CSS and Three's sRGB input.
function swatch(h,s,l){
  const color=n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');};
  return '#'+[0,8,4].map(color).join('');
}
export function brainChapters(records){
  const labels=new Map();
  for(const r of records){if(!labels.has(r.label))labels.set(r.label,[]);labels.get(r.label).push(r);}
  return chapters.map(([id,fa,en,pages,groups])=>{
    const byPart=new Map();
    const families=groups.map(([key,fa,en,names],i)=>{
      const hue=hues[i],color=swatch(hue,.59,.65);
      const parts=names.split('|').flatMap((label,j)=>{
        const tone=swatch((hue+[0,12,-12,6,-6][j%5]+360)%360,.57,[.64,.75,.57,.57,.73][j%5]);
        return (labels.get(label)||[]).map(record=>{
          const part={id:record.id,record,family:key,color:tone};
          byPart.set(part.id,part);return part;
        });
      });
      return {key,fa,en,color,parts};
    });
    return {id,fa,en,pages,ids:[...byPart.keys()],byPart,families};
  });
}
export function benchHref(chapter,family=null,part=null){
  const q=new URLSearchParams({chapter:chapter.id});
  if(family&&chapter.families.some(g=>g.key===family))q.set('family',family);
  if(part!=null&&chapter.byPart.has(part))q.set('part',part);
  return 'dissection.html?'+q;
}
