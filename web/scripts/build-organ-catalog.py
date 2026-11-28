"""Bind organ pages to actual source meshes; absent anatomy stays text-only."""
import json,re,runpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
manifest=json.loads((ROOT/'dist/assets/body/manifest.json').read_text())
content_path=ROOT/'scripts/organ-composition.json'
composition=json.loads(content_path.read_text()) if content_path.exists() else {}
rows=manifest['nodes']; organs=[]
def add(id,fa,en,region,pattern,systems=None,surfaces=(),external=None):
 selected=[r for r in rows if (systems is None or r['system'] in systems) and re.search(pattern,r['label'],re.I)]
 if not selected and not external:return
 data=composition.get(id,{})
 def labels_in(tree):return {label for n in tree for label in n.get('labels',[])} | {label for n in tree for label in labels_in(n.get('children',[]))}
 extra=labels_in(data.get('tree',[]))
 selected=[r for r in rows if r in selected or r['label'] in extra]
 organs.append(dict(id=id,fa=fa,en=en,region=region,partIds=[r['id'] for r in selected],surfaceIds=[r['id'] for r in selected if r['label'].lower() in surfaces],external=external,summaryFa=data.get('summaryFa','اجزای موجود در مدل را در این صفحه انتخاب و جدا کنید. سطح تفکیک هندسه به دادهٔ منبع وابسته است.'),summaryEn=data.get('summaryEn','Explore and detach the structures available in the source model. Segmentation depth depends on the dataset.'),sources=data.get('sources',[]),tree=data.get('tree',[])))
add('heart','قلب','Heart','thorax',r'heart|coronary|atrium|ventricul|ventricle|atrioventricular|papillary|leaflet|cardiac vein|^ascending aorta$|^pulmonary trunk$|^bifurcation of pulmonary trunk$', ['cardiovascular'],('left atrium','right atrium','left ventricle','right ventricle'))
add('lungs','ریه‌ها و درخت نایژه‌ای','Lungs & bronchial tree','thorax',r'lung|bronch|^pleura$|pulmonary arter|pulmonary vein', ['visceral','cardiovascular'],('superior lobe of left lung','inferior lobe of left lung','superior lobe of right lung','middle lobe of right lung','inferior lobe of right lung','pleura'))
add('liver','کبد','Liver','abdomen',r'liver|hepatic|portal vein', ['visceral','cardiovascular'],('liver',))
add('kidneys','کلیه‌ها','Kidneys','abdomen',r'kidney|^renal pelvis$|\brenal arter|\brenal vein|intrarenal', ['visceral','cardiovascular'],('kidney',))
add('stomach','معده','Stomach','abdomen',r'^stomach$|gastric|gastro.?omental|gastroepiploic', ['visceral','cardiovascular'],('stomach',))
add('pancreas','لوزالمعده','Pancreas','abdomen',r'pancrea', ['visceral','cardiovascular'],('pancreas',))
add('gallbladder','کیسهٔ صفرا و مجاری','Gallbladder & bile ducts','abdomen',r'gallbladder|bile duct|cystic artery', ['visceral','cardiovascular'],('gallbladder',))
add('small-intestine','رودهٔ باریک','Small intestine','abdomen',r'duoden|jejun|ileum|ileal', ['visceral','cardiovascular'],('duodenum','jejunum','ileum'))
add('large-intestine','رودهٔ بزرگ و آپاندیس','Large intestine & appendix','abdomen',r'colon|taenia|appendix|caecum|cecum|rectum|\bcolic\b|rectal', ['visceral','cardiovascular'],('ascending colon','transverse colon','descending colon','sigmoid colon'))
add('bladder','مثانه و مجرای ادرار','Bladder & urethra','pelvis',r'urinary bladder|^urethra$|vesical', ['visceral','cardiovascular'],('urinary bladder',))
add('eye','چشم','Eye','head',r'eyeball|\bretina\b|\bretinal\b|^lens$|^iris$|^sclera$|^cornea$|ciliary arter|lacrimal|nasolacrimal|optic nerve|rectus muscle of eyeball|oblique muscle of eyeball', ['nervous','muscular','cardiovascular'],('sclera','cornea','anterior segment of eyeball','posterior segment of eyeball'))
add('ear','گوش','Ear','head',r'^incus$|^malleus$|^stapes$|^cochlea$|^vestibule$|^tympanic membrane$|^cochlear nerve$|^vestibular nerve$|^vestibulocochlear nerve|stapedius|tensor tympani', ['skeletal','nervous','muscular'])
add('thyroid','تیروئید و پاراتیروئید','Thyroid & parathyroids','head',r'thyroid gland|thyroid arter|thyroid vein|parathyroid', ['visceral','cardiovascular'],('thyroid gland',))
add('adrenal','غدد فوق‌کلیوی','Adrenal glands','abdomen',r'suprarenal|adrenal', ['visceral','cardiovascular'],('suprarenal gland',))
add('pituitary','هیپوفیز','Pituitary','head',r'hypophysis|pituitary|hypophyseal', ['visceral','cardiovascular'],('adenohypophysis','neurohypophysis'))
add('tongue','زبان','Tongue','head',r'^tongue$|glossus|glossal muscle|lingual arter|lingual vein', ['visceral','muscular','cardiovascular'],('tongue',))
add('salivary','غدد بزاقی','Salivary glands','head',r'parotid|submandibular (gland|duct)|sublingual gland', ['visceral'],('parotid gland','submandibular gland','sublingual gland'))
add('testes','بیضه و اپیدیدیم','Testes & epididymis','pelvis',r'testis|epididymis|ductus deferens|testicular', ['visceral','cardiovascular'],('testis',))
add('prostate','پروستات و غدد منی','Prostate & seminal glands','pelvis',r'prostate|seminal gland|ejaculatory duct', ['visceral'],('prostate',))
add('penis','آلت تناسلی مردانه','Penis','pelvis',r'penis|corpus cavernosum|corpus spongiosum', ['visceral','cardiovascular'])
add('larynx','حنجره','Larynx','head',r'arytenoid|cricoid|cricothyroid|crico.arytenoid|thyro.arytenoid|thyroid cartilage|epiglott|laryngeal', ['skeletal','joints','muscular','visceral','nervous','cardiovascular'])
add('pharynx','حلق و کام نرم','Pharynx & soft palate','head',r'pharynx|pharyngeus|pharyngeal constrictor|soft palate|uvula|palatini', ['visceral','muscular'])
add('oesophagus','مری','Oesophagus','thorax',r'oesophag|esophag', ['visceral','cardiovascular'],('oesophagus',))
add('trachea','نای','Trachea','thorax',r'^trachea$', ['visceral'],('trachea',))
add('spinal-cord','نخاع و ریشه‌ها','Spinal cord & roots','thorax',r'spinal cord|cauda equina|root of spinal nerve', ['nervous'])
add('spleen','طحال','Spleen','abdomen',r'^spleen$|splenic arter|splenic vein', ['lymphatic','cardiovascular'],('spleen',))
add('thymus','تیموس','Thymus','thorax',r'\bthymus\b', ['lymphatic'],('left lobe of thymus','right lobe of thymus'))
add('tonsils','لوزه‌های کامی','Palatine tonsils','head',r'^palatine tonsil$', ['lymphatic'],('palatine tonsil',))
add('pineal','غدهٔ صنوبری','Pineal gland','head',r'^pineal gland$', ['visceral'],('pineal gland',))
add('nasal-cavity','مخاط حفرهٔ بینی','Nasal cavity mucosa','head',r'^mucosa of nasal cavity$', ['visceral'],('mucosa of nasal cavity',))
add('omenta','چادرینه‌های صفاقی','Omenta','abdomen',r'^greater omentum$|^lesser omentum$', ['visceral'],('greater omentum','lesser omentum'))
# The detailed brain retains its original 437-part viewer. Exclude the ear/eye
# structures above from its landing-page routing through priority assignment.
add('brain','مغز','Brain','head',r'cerebr|cerebell|gyrus|gyri|sulcus|sulci|nucleus|nuclei|thalam|hypothalam|hippocamp|amygdal|putamen|pallid|caudate|callos|pons|medulla oblongata|midbrain|ventricle|optic chiasm|optic tract|mamillary|fornix', ['nervous'],external='brain')
# Regional explorers also cover bones, muscles, tendons and ligaments. They are
# identified as anatomical regions, rather than mislabeled as individual organs.
for id,fa,en,region in [('head-region','ساختارهای سر و گردن','Head & neck structures','head'),('thorax-region','دیوارهٔ قفسهٔ سینه','Thoracic wall','thorax'),('abdomen-region','دیوارهٔ شکم و ساختارهای پیرامونی','Abdominal wall & surrounding structures','abdomen'),('pelvis-region','ساختارهای لگن','Pelvic structures','pelvis'),('upper-limb','اندام فوقانی','Upper limb','upper'),('lower-limb','اندام تحتانی','Lower limb','lower')]:
 claimed={p for o in organs for p in o['partIds']}
 selected=[r for r in rows if r['region']==region and r['id'] not in claimed]
 organs.append(dict(id=id,fa=fa,en=en,region=region,kind='region',partIds=[r['id'] for r in selected],surfaceIds=[],external=None,summaryFa='اجزای مدل‌شدهٔ این ناحیه: استخوان‌ها، عضلات، مفاصل، عروق و اعصاب. از فهرست اجزا برای بررسی هر قطعه استفاده کنید.',summaryEn='Modeled bones, muscles, joints, vessels and nerves in this region. Select a component to inspect it.',sources=[],tree=[]))
# Derive independent reproductive organ trees from the common reference.
repro=composition.get('male-reproductive',{})
for organ in organs:
 if organ['id'] in ('testes','prostate','penis'):
  organ['sources']=repro.get('sources',[])
  wanted={'testes':{'testes','epididymis','ducts'},'prostate':{'prostate','seminal-glands'},'penis':{'penis'}}[organ['id']]
  organ['tree']=[n for n in repro.get('tree',[]) if n['id'] in wanted]
  organ['summaryFa']=repro.get('summaryFa',organ['summaryFa']);organ['summaryEn']=repro.get('summaryEn',organ['summaryEn'])
runpy.run_path(str(ROOT/'scripts/organ-detail-supplement.py'))['enrich'](organs)
# Bind every composition node to exact mesh labels, constrained to its organ.
for organ in organs:
 def tree_labels(tree):return {label for n in tree for label in n.get('labels',[])} | {label for n in tree for label in tree_labels(n.get('children',[]))}
 wanted=tree_labels(organ['tree'])
 members=[r for r in rows if r['id'] in set(organ['partIds']) or r['label'] in wanted]
 organ['partIds']=[r['id'] for r in members]
 def bind(node):
  node=dict(node)
  node['children']=[bind(c) for c in node.get('children',[])]
  node['directPartIds']=[r['id'] for r in members if r['label'] in node.get('labels',[])]
  node['partIds']=list(dict.fromkeys(node['directPartIds']+[p for c in node['children'] for p in c['partIds']]))
  return node
 organ['tree']=[bind(n) for n in organ['tree']]
 organ['systems']=list(dict.fromkeys(r['system'] for r in members))
 organ['count']=len(organ['partIds'])
for organ in organs:
 if organ['id']=='eye' and (ROOT/'dist/eye-anatomy.json').exists():
  eye=json.loads((ROOT/'dist/eye-anatomy.json').read_text())
  organ['viewer']='eye'
  organ['topicCount']=sum(len(g['topics'])for g in eye['groups'])
  organ['referenceCount']=23
 if organ.get('external')=='brain':
  organ['external']=None
  organ['viewer']='brain'
  organ['detailCount']=437
# Priority is explicit: the most specific anatomical page precedes region pages.
recordToOrgan={}
for organ in organs:
 for part in organ['partIds']:recordToOrgan.setdefault(part,organ['id'])
assert len(recordToOrgan)==len(rows),(len(recordToOrgan),len(rows))
result=dict(version=1,organs=organs,recordToOrgan=recordToOrgan)
(ROOT/'dist/organ-catalog.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
print('Organ/region pages:',len(organs),'routable structures:',len(recordToOrgan))
print([(o['id'],o['count']) for o in organs])
