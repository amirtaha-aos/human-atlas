"""Curated additions to organ microanatomy; never invent reference mesh bindings."""
DETAILS={}
def add(organ,path,rows,title='University of Leeds · Histology Guide'):
 url=path if path.startswith('https:') else 'https://histology.leeds.ac.uk/home/'+path+'/'
 items=[]
 for row in rows.strip().splitlines():
  a=[s.strip()for s in row.split('|')];assert len(a)==5,(organ,a)
  id,fa,en,nf,ne=a
  items.append(dict(id='detail-'+id,fa=fa,en=en,noteFa=nf,noteEn=ne,labels=[],children=[],level='micro',sources=[dict(title=title,url=url)]))
 DETAILS.setdefault(organ,[]).extend(items)
add('heart','tissue_types/muscle/muscle_cardiac','''
sarcomere | سارکومر قلبی | Cardiac sarcomere | واحد انقباضی میان خطوط Z در میوفیبریل قلب. | Contractile unit between Z lines in cardiac myofibrils.
t-tubule | لولهٔ T قلبی | Cardiac T tubule | فرورفتگی سارکولما؛ تحریک را به عمق سلول می‌رساند. | Sarcolemmal invagination carrying excitation into the cell.
dyad | دیاد قلبی | Cardiac dyad | تماس لولهٔ T با یک سیسترن شبکهٔ سارکوپلاسمی. | T-tubule contact with one sarcoplasmic-reticulum cisterna.
mitochondria | میتوکندری کاردیومیوسیت | Cardiomyocyte mitochondria | تولید انرژی میان میوفیبریل‌ها برای انقباض پیوسته. | Supply energy between myofibrils for sustained contraction.
fibroblast | فیبروبلاست قلبی | Cardiac fibroblast | سلول نگهدارندهٔ ماتریکس میان سلول‌های عضلانی. | Maintains matrix between muscle cells.
subendocardial | بافت زیراندوکاردی | Subendocardial tissue | بافت همبند محل عبور عروق و رشته‌های هدایتی. | Connective tissue carrying vessels and conduction fibers.
''')
add('lungs','respiratory/alveoli','''
surfactant | لایهٔ سورفکتانت | Surfactant film | پوشش مرز هوا و مایع؛ کاهش کشش سطحی آلوئول. | Air–fluid interface coating reducing alveolar surface tension.
lamellar-body | جسم لاملار پنوموسیت | Pneumocyte lamellar body | اندامک ذخیرهٔ سورفکتانت در پنوموسیت نوع دو. | Surfactant-storage organelle in type II pneumocytes.
alveolar-pore | منفذ بین‌آلوئولی | Interalveolar pore | ارتباط کوچک میان آلوئول‌های مجاور. | Small communication between adjacent alveoli.
elastic-network | شبکهٔ الاستیک آلوئولی | Alveolar elastic network | رشته‌های سپتوم که بازگشت کشسان ریه را پشتیبانی می‌کنند. | Septal fibers supporting lung elastic recoil.
interstitial-fibroblast | فیبروبلاست بینابینی ریه | Pulmonary interstitial fibroblast | سلول سازنده و نگهدارندهٔ ماتریکس سپتوم. | Produces and maintains septal matrix.
mesothelial-cell | سلول مزوتلیال پلور | Pleural mesothelial cell | پوشش سنگفرشی سطح پلور برای لغزش تنفسی. | Squamous pleural lining enabling respiratory sliding.
''')
add('liver','digestive/liver','''
hepatocyte-plates | صفحات هپاتوسیتی | Hepatocyte plates | ردیف‌های سلولی میان سینوزوئیدهای لوبول. | Cellular plates between lobular sinusoids.
sinusoidal-endothelium | اندوتلیوم سینوزوئیدی کبد | Liver sinusoidal endothelium | پوشش منفذدار رابط خون و فضای دیسه. | Fenestrated lining between blood and Disse space.
hepatocyte-microvilli | میکروویلی هپاتوسیت | Hepatocyte microvilli | زوائد سطح سینوزوئیدی برای افزایش تبادل. | Sinusoidal-surface projections increasing exchange area.
canalicular-junction | اتصال محکم کانالیکولی | Canalicular tight junction | مهروموم مرز صفرا و فضای بین‌سلولی. | Seals the bile–intercellular boundary.
hering | کانال هرینگ | Canal of Hering | گذار کانالیکول صفراوی به مجرای کوچک. | Transition from bile canaliculi to small ducts.
reticulin | شبکهٔ رتیکولین کبد | Hepatic reticulin network | داربست ظریف پیرامون صفحات و سینوزوئیدها. | Delicate scaffold around plates and sinusoids.
''')
add('kidneys','urinary/renal_corpuscle','''
podocyte-pedicel | پایک پودوسیت | Podocyte foot process | زوائد روی مویرگ گلومرولی؛ مرز شکاف فیلتراسیون. | Capillary-facing processes bordering filtration slits.
parietal-epithelium | اپی‌تلیوم جداری بومن | Bowman parietal epithelium | پوشش بیرونی کپسول جسمک کلیوی. | Outer epithelial lining of the renal capsule.
urinary-space | فضای ادراری بومن | Bowman urinary space | محل دریافت اولترافیلترات گلومرولی. | Receives glomerular ultrafiltrate.
vascular-pole | قطب عروقی | Vascular pole | محل ورود و خروج شریانچه‌های جسمک. | Entry and exit of corpuscular arterioles.
urinary-pole | قطب ادراری | Urinary pole | اتصال فضای بومن به توبول پروگزیمال. | Bowman-space connection to proximal tubule.
mesangial-matrix | ماتریکس مزانژیال | Mesangial matrix | چارچوب پشتیبان حلقه‌های مویرگی گلومرول. | Supporting framework for glomerular capillary loops.
''')
add('stomach','digestive/stomach','''
surface-mucous | سلول موکوسی سطحی | Surface mucous cell | پوشش چاله‌ها؛ ایجاد سد موکوس و بیکربنات. | Pit lining providing mucus–bicarbonate protection.
neck-mucous | سلول موکوسی گردن | Mucous neck cell | سلول ترشحی ناحیهٔ گردن غدهٔ فوندیک. | Secretory cell in the fundic-gland neck.
gland-isthmus | ایستموس غدهٔ معده | Gastric gland isthmus | ناحیهٔ تکثیری میان چاله و گردن غده. | Proliferative region between pit and gland neck.
parietal-canaliculus | کانالیکول سلول جداری | Parietal-cell canaliculus | فرورفتگی رأسی محل ترشح اسید. | Apical invagination involved in acid secretion.
chief-granule | گرانول زیموژن سلول اصلی | Chief-cell zymogen granule | بستهٔ ذخیرهٔ پیش‌ساز آنزیمی مثل پپسینوژن. | Stores enzyme precursors such as pepsinogen.
ruga | چین معده | Gastric ruga | چین مخاط و زیرمخاط که با اتساع صاف می‌شود. | Mucosal–submucosal fold flattening during distension.
''')
add('pancreas','digestive/pancreas','''
acinar-cell | سلول آسینار پانکراس | Pancreatic acinar cell | سلول قطبی سازندهٔ آنزیم‌های گوارشی. | Polarized digestive-enzyme-producing cell.
acinar-lumen | لومن آسینوس | Acinar lumen | فضای مرکزی دریافت ترشحات برون‌ریز. | Central space receiving exocrine secretions.
rough-er | شبکهٔ آندوپلاسمی زبر آسینار | Acinar rough ER | ناحیهٔ قاعده‌ای ساخت پروتئین‌های ترشحی. | Basal compartment synthesizing secretory proteins.
duct-cell | سلول مجرایی پانکراس | Pancreatic duct cell | پوشش مجاری؛ افزودن مایع غنی از بیکربنات. | Duct lining adding bicarbonate-rich fluid.
islet-capillary | مویرگ جزیرهٔ پانکراس | Islet capillary | بستر منفذدار دریافت هورمون‌های جزیره. | Fenestrated bed receiving islet hormones.
interlobular-septum | سپتوم بین‌لوبولی پانکراس | Pancreatic interlobular septum | بافت همبند حامل مجاری و عروق. | Connective tissue carrying ducts and vessels.
''')
add('gallbladder','digestive/gallbladder','''
mucosal-fold | چین مخاط کیسهٔ صفرا | Gallbladder mucosal fold | برجستگی مخاط؛ با پرشدن تغییر می‌کند. | Mucosal projection changing with filling.
apical-microvilli | میکروویلی کیسهٔ صفرا | Gallbladder apical microvilli | زوائد سلول جذب‌کنندهٔ آب و الکترولیت. | Projections of water/electrolyte-absorbing cells.
lateral-space | فضای جانبی اپی‌تلیوم | Epithelial lateral space | مسیر میان سلول‌ها در انتقال جذب‌شده. | Intercellular route associated with absorption.
neck-glands | غدد مخاطی گردن کیسهٔ صفرا | Gallbladder neck glands | غدد ناحیهٔ گردن با ترشح موکوس. | Mucus-secreting glands in the neck.
serosa | سروزا کیسهٔ صفرا | Gallbladder serosa | مزوتلیوم سطح آزاد؛ سمت کبد پوشش متفاوت دارد. | Free-surface mesothelium; hepatic attachment differs.
wall-organization | سازمان اختصاصی دیواره | Distinctive wall organization | عضلهٔ مخاطی و زیرمخاط مشخص ندارد. | Lacks a distinct muscularis mucosae and submucosa.
''')
add('small-intestine','digestive/small_intestine','''
brush-border | حاشیهٔ مسواکی روده | Intestinal brush border | میکروویلی و آنزیم‌های سطح رأسی انتروسیت. | Microvilli and apical enterocyte enzymes.
terminal-web | شبکهٔ انتهایی انتروسیت | Enterocyte terminal web | شبکهٔ اکتینی زیر میکروویلی‌ها. | Actin network beneath microvilli.
villus-core | محور پرز | Villus core | لامینا پروپریای دارای مویرگ و لاکتئال. | Lamina propria containing capillaries and lacteal.
crypt-base | قاعدهٔ کریپت | Crypt base | جایگاه سلول‌های بنیادی و پانت. | Niche of stem and Paneth cells.
m-cell | سلول M | Microfold (M) cell | اپی‌تلیوم روی بافت لنفاوی؛ انتقال آنتی‌ژن. | Lymphoid-associated epithelial antigen transport.
muscularis-mucosae | عضلهٔ مخاطی روده | Intestinal muscularis mucosae | عضلهٔ نازک ایجادکنندهٔ حرکت موضعی مخاط. | Thin muscle supporting local mucosal movement.
''')
add('large-intestine','digestive/large_intestine','''
crypt-stem | سلول بنیادی کریپت کولون | Colonic crypt stem cell | جمعیت قاعده‌ای نوساز اپی‌تلیوم. | Basal population renewing the epithelium.
enteroendocrine | سلول درون‌ریز کولون | Colonic enteroendocrine cell | حسگر مخاطی ترشح‌کنندهٔ پیام‌های هورمونی. | Mucosal sensor releasing hormonal signals.
lamina-propria | لامینا پروپریای کولون | Colonic lamina propria | بافت همبند و ایمنی بین کریپت‌ها. | Connective and immune tissue between crypts.
muscularis-mucosae | عضلهٔ مخاطی کولون | Colonic muscularis mucosae | لایهٔ نازک زیر مخاط غده‌دار. | Thin layer beneath glandular mucosa.
crypt-opening | دهانهٔ کریپت کولون | Colonic crypt opening | ارتباط غدهٔ لوله‌ای با سطح بدون پرز. | Tubular-gland opening onto the villus-free surface.
lymphoid-nodule | ندول لنفاوی کولون | Colonic lymphoid nodule | تجمع ایمنی در مخاط یا زیرمخاط. | Immune aggregate in mucosa or submucosa.
''')
add('bladder','urinary/bladder','''
uroplakin-plaque | پلاک اوروپلاکین | Uroplakin plaque | بخش تخصص‌یافتهٔ غشای رأسی سلول چتری. | Specialized umbrella-cell apical membrane region.
fusiform-vesicle | وزیکول دوکی‌شکل | Fusiform vesicle | ذخیرهٔ غشایی سلول چتری هنگام تغییر حجم. | Umbrella-cell membrane reserve during volume changes.
urothelial-junction | اتصال محکم اوروتلیوم | Urothelial tight junction | سد بین سلول‌های سطحی در برابر ادرار. | Surface-cell barrier against urinary contents.
rugae | چین‌های مخاط مثانه | Bladder mucosal rugae | چین‌های قابل صاف‌شدن هنگام پرشدن. | Folds flattening as the bladder fills.
interstitial-matrix | ماتریکس لامینا پروپریا | Lamina propria matrix | شبکهٔ همبند زیر اوروتلیوم برای تغییر شکل. | Suburothelial connective network accommodating deformation.
detrusor-bundle | دستهٔ دترسور | Detrusor muscle bundle | دسته‌های درهم‌تنیدهٔ عضلهٔ صاف تخلیه‌کننده. | Interwoven smooth-muscle bundles producing emptying.
''')
add('ear','https://www.ncbi.nlm.nih.gov/books/NBK545170/','''
pillar | سلول ستونی | Pillar cell | تکیه‌گاه سازندهٔ تونل کورتی. | Supporting cell forming the tunnel of Corti.
deiters | سلول دایترز | Deiters cell | پشتیبان سلول مویی خارجی. | Supports outer hair cells.
claudius | سلول کلودیوس | Claudius cell | سلول پشتیبان کناری اندام کورتی. | Lateral supporting cell of the organ of Corti.
stereocilia | استریوسیلیا | Hair-cell stereocilia | دستهٔ زوائد اکتینی حساس به جابه‌جایی. | Actin-based bundle sensing displacement.
spiral-ganglion | گانگلیون مارپیچی | Spiral ganglion | نورون‌های آوران حلزون گوش. | Cochlear afferent neuronal cell bodies.
endolymph | اندولنف | Endolymph | مایع غنی از پتاسیم لابیرنت غشایی. | Potassium-rich fluid of the membranous labyrinth.
perilymph | پری‌لنف | Perilymph | مایع پیرامون لابیرنت غشایی. | Fluid surrounding the membranous labyrinth.
otoconia | اتوکونیا | Otoconia | بلورهای کربنات کلسیم روی ماکولاهای دهلیزی. | Calcium-carbonate crystals over vestibular maculae.
''',title='NCBI Bookshelf · Histology, Ear')
add('thyroid','glandular/thyroid','''
thyroglobulin | تیروگلوبولین کلوئید | Colloid thyroglobulin | داربست پروتئینی ذخیرهٔ پیش‌ساز هورمون. | Protein scaffold storing hormone precursors.
apical-follicular | سطح رأسی فولیکولی | Follicular apical surface | سطح رو به کلوئید برای ترشح و برداشت. | Colloid-facing surface for secretion and uptake.
resorption-lacuna | لاکون برداشت کلوئید | Colloid resorption lacuna | حاشیهٔ فرورفته هنگام برداشت فعال کلوئید. | Scalloped margin associated with active colloid uptake.
follicular-lysosome | لیزوزوم سلول فولیکولی | Follicular-cell lysosome | پردازش تیروگلوبولین برای آزادسازی هورمون. | Processes thyroglobulin to release hormone.
interfollicular | بافت بین‌فولیکولی | Interfollicular tissue | بافت نگهدارندهٔ عروق میان فولیکول‌ها. | Vessel-supporting tissue between follicles.
capsular-septa | سپتاهای تیروئید | Thyroid septa | امتدادهای همبند کپسول به داخل غده. | Inward connective extensions of the capsule.
''')
add('adrenal','glandular/adrenal','''
subcapsular-plexus | شبکهٔ زیرکپسولی آدرنال | Adrenal subcapsular plexus | توزیع خون در سطح قشر. | Distributes blood across the cortex.
cortical-sinusoid | سینوزوئید قشر آدرنال | Adrenal cortical sinusoid | مویرگ میان طناب‌های سلولی قشر. | Capillary between cortical cell cords.
spongiocyte | اسپونژیوسیت | Spongiocyte | سلول چربی‌دار زونا فاسیکولاتا. | Lipid-rich zona fasciculata cell.
smooth-er | شبکهٔ آندوپلاسمی صاف قشری | Cortical smooth ER | دستگاه درون‌سلولی ساخت استروئید. | Intracellular steroid-synthesis machinery.
chromaffin-granule | گرانول کرومافین | Chromaffin granule | وزیکول ذخیرهٔ کاتکول‌آمین در مدولا. | Medullary catecholamine-storage vesicle.
medullary-vein | ورید مرکزی مدولا | Central medullary vein | تخلیهٔ خون غنی از هورمون. | Drains hormone-enriched blood.
''')
add('pituitary','glandular/pituitary','''
acidophil | اسیدوفیل هیپوفیز | Pituitary acidophil | گروه رنگ‌پذیر شامل سوماتوتروف و لاکتوتروف. | Staining group including somatotrophs and lactotrophs.
basophil | بازوفیل هیپوفیز | Pituitary basophil | گروه رنگ‌پذیر شامل چند نوع سلول تروفیک. | Staining group including several trophic cell types.
chromophobe | کروموفوب هیپوفیز | Pituitary chromophobe | توصیف رنگ‌پذیری کم؛ یک نوع هورمونی یگانه نیست. | Pale-staining category, not one hormone-defined type.
folliculostellate | سلول فولیکولوستاره‌ای | Folliculostellate cell | سلول غیرهورمونی پشتیبان آدنوهیپوفیز. | Nonendocrine supporting adenohypophyseal cell.
secondary-plexus | شبکهٔ مویرگی ثانویهٔ هیپوفیز | Secondary hypophyseal plexus | بستر دریافت خون پورت در لوب قدامی. | Anterior-lobe bed receiving portal blood.
neurosecretory-granule | گرانول نوروسکرتوری | Neurosecretory granule | ذخیرهٔ هورمون ساخته‌شده در هیپوتالاموس. | Stores hormone synthesized in the hypothalamus.
''')
add('tongue','oral/tongue','''
taste-pore | منفذ چشایی | Taste pore | دهانهٔ رأسی جوانهٔ چشایی. | Apical opening of a taste bud.
taste-microvilli | میکروویلی چشایی | Gustatory microvilli | زوائد رأسی در تماس با مواد محلول. | Apical projections contacting dissolved substances.
taste-support | سلول پشتیبان جوانهٔ چشایی | Taste-bud supporting cell | تنظیم ریزمحیط سلول‌های گیرنده. | Maintains the receptor-cell microenvironment.
taste-basal | سلول قاعده‌ای جوانهٔ چشایی | Taste-bud basal cell | جمعیت مرتبط با نوسازی جوانه. | Population associated with taste-bud renewal.
von-ebner | غدد فون ابنر | Von Ebner glands | غدد سروزی شست‌وشودهندهٔ شیار پاپیلاها. | Serous glands flushing papillary trenches.
lingual-septum | سپتوم زبان | Lingual septum | تیغهٔ همبند میانی میان عضلات دو سمت. | Midline connective partition between bilateral muscles.
''')
add('salivary','oral/salivary','''
acinus-lumen | لومن آسینوس بزاقی | Salivary acinar lumen | فضای آغازین جمع‌شدن ترشح. | Initial space collecting secretion.
serous-granule | گرانول سروزی | Serous secretory granule | بستهٔ پروتئینی در قطب رأسی سلول. | Protein-containing package at the apical pole.
mucigen | گرانول موسین‌زا | Mucinogen granule | پیش‌ساز مادهٔ لغزندهٔ بزاق. | Precursor of lubricating salivary mucus.
basal-striation | مخطط‌شدن قاعده‌ای مجرا | Duct basal striation | چین غشایی و میتوکندری برای انتقال یون. | Membrane folds and mitochondria supporting ion transport.
excretory-duct | مجرای دفعی بزاق | Salivary excretory duct | مسیر بین‌لوبولی هدایت بزاق به دهان. | Interlobular route conducting saliva toward the mouth.
lobular-septum | سپتوم غدهٔ بزاقی | Salivary lobular septum | داربست همبند حامل عروق و مجاری. | Connective scaffold carrying vessels and ducts.
''')
add('testes','male/testis','''
peritubular-myoid | سلول میوئید پیرامون لوله | Peritubular myoid cell | سلول انقباضی دور لولهٔ منی‌ساز. | Contractile cell around seminiferous tubules.
basal-compartment | بخش قاعده‌ای اپی‌تلیوم منی‌ساز | Seminiferous basal compartment | سمت قاعده‌ای سد سرتولی؛ محل اسپرماتوگونی‌ها. | Basal side of Sertoli barrier; contains spermatogonia.
adluminal-compartment | بخش مجاور لومن | Adluminal compartment | فضای محافظت‌شدهٔ تمایز سلول‌های زاینده. | Protected compartment for germ-cell differentiation.
straight-tubule | لولهٔ مستقیم بیضه | Tubulus rectus | اتصال لولهٔ منی‌ساز به شبکهٔ بیضه. | Connects seminiferous tubules to rete testis.
efferent-ductule | مجرای وابران بیضه | Efferent ductule | اتصال شبکهٔ بیضه به اپیدیدیم؛ جذب مایع. | Rete-to-epididymis passage absorbing fluid.
epididymal-stereocilia | استریوسیلیای اپیدیدیم | Epididymal stereocilia | میکروویلی بلند غیرمتحرک برای جذب. | Long nonmotile microvilli supporting absorption.
''')
add('prostate','male/accessory','''
secretory-luminal | سلول ترشحی پروستات | Prostatic luminal cell | پوشش ترشح‌کنندهٔ لومن غدد. | Secretory lining of glandular lumina.
basal-cell | سلول قاعده‌ای پروستات | Prostatic basal cell | جمعیت زیر سلول‌های ترشحی. | Population beneath secretory cells.
acinar-lumen | لومن غدهٔ پروستات | Prostatic acinar lumen | دریافت مایع ترشح‌شدهٔ غدد. | Receives glandular secretions.
prostatic-duct | مجرای پروستات | Prostatic duct | هدایت ترشح به پیشابراه پروستاتی. | Conducts secretion to prostatic urethra.
smooth-muscle | عضلهٔ صاف استرومای پروستات | Prostatic stromal smooth muscle | کمک به بیرون‌راندن ترشحات غده. | Helps expel glandular secretions.
corpora-amylacea | اجسام آمیلاسهٔ پروستات | Prostatic corpora amylacea | رسوبات لایه‌دار داخل لومن؛ با سن شایع‌ترند. | Laminated luminal deposits, more frequent with age.
seminal-folds | چین‌های مخاط غدهٔ منی | Seminal-gland mucosal folds | مخاط پرچین برای سطح ترشحی بیشتر. | Highly folded mucosa increasing secretory surface.
seminal-muscularis | لایهٔ عضلانی غدهٔ منی | Seminal-gland muscularis | انقباض برای تخلیهٔ ترشح هنگام انزال. | Contracts to expel secretion during ejaculation.
''')
add('penis','male/penis','''
tunica | تونیکا آلبوژینهٔ اجسام غاری | Cavernosal tunica albuginea | پوشش فیبری مقاوم بافت نعوظی. | Strong fibrous covering of erectile tissue.
sinusoid | سینوزوئید غاری | Cavernosal sinusoid | فضای عروقی قابل پرشدن با خون. | Vascular space expanding with blood.
trabecula | ترابکول بافت نعوظی | Erectile-tissue trabecula | تیغهٔ همبند و عضلانی میان سینوزوئیدها. | Connective–muscular septum between sinusoids.
helicine | شریان هلیسین | Helicine artery | شاخهٔ پیچ‌خوردهٔ خون‌رسان فضای غاری. | Coiled branch supplying cavernosal spaces.
endothelium | اندوتلیوم غاری | Cavernosal endothelium | پوشش داخلی فضاهای عروقی نعوظی. | Inner lining of erectile vascular spaces.
spongy-urethra | پیشابراه اسفنجی | Spongy urethra | مسیر ادرار و منی در جسم اسفنجی. | Urine/semen passage within corpus spongiosum.
''')
add('larynx','respiratory/conducting','''
vocal-epithelium | اپی‌تلیوم چین صوتی | Vocal-fold epithelium | پوشش سنگفرشی مطبق مقاوم به سایش. | Abrasion-resistant stratified squamous lining.
vocal-lamina | لامینا پروپریای چین صوتی | Vocal-fold lamina propria | بافت همبند با ویژگی‌های ارتعاشی لایه‌ای. | Connective tissue with layered vibratory properties.
reinke | فضای رینکه | Reinke superficial layer | بخش سست سطحی لامینا پروپریای چین صوتی. | Loose superficial vocal-fold lamina propria.
ventricle | بطن حنجره | Laryngeal ventricle | شکاف میان چین صوتی و دهلیزی. | Recess between vocal and vestibular folds.
saccule | ساکول حنجره | Laryngeal saccule | امتداد غده‌دار بطن حنجره. | Gland-containing extension of laryngeal ventricle.
epiglottic-cartilage | غضروف الاستیک اپی‌گلوت | Epiglottic elastic cartilage | هستهٔ کشسان اپی‌گلوت. | Flexible structural core of the epiglottis.
''')
add('pharynx','https://www.ncbi.nlm.nih.gov/books/NBK544271/','''
pharyngobasilar | فاسیای فارنگوبازیلار | Pharyngobasilar fascia | لایهٔ فیبری اتصال حلق به قاعدهٔ جمجمه. | Fibrous layer anchoring pharynx to skull base.
buccopharyngeal | فاسیای بوکوفارنژیال | Buccopharyngeal fascia | پوشش بیرونی عضلات تنگ‌کننده. | External covering of constrictor muscles.
raphe | رافهٔ حلقی | Pharyngeal raphe | محل اتصال میانی عضلات تنگ‌کننده در عقب. | Posterior midline attachment of constrictors.
pharyngeal-plexus | شبکهٔ عصبی حلق | Pharyngeal plexus | شبکهٔ سطحی برای کنترل عضلات و حس. | Surface nerve network for motor/sensory supply.
tubal-opening | دهانهٔ حلقی لولهٔ شنوایی | Pharyngeal auditory-tube opening | ارتباط نازوفارنکس با گوش میانی. | Nasopharyngeal connection to middle ear.
piriform | فرورفتگی گلابی‌شکل | Piriform recess | شیار طرفی ورودی حنجره. | Lateral recess beside the laryngeal inlet.
''',title='NCBI Bookshelf · Pharynx')
add('oesophagus','oral/oesophagus','''
squamous | اپی‌تلیوم سنگفرشی مری | Oesophageal squamous epithelium | پوشش مطبق غیرشاخی مقاوم به عبور غذا. | Nonkeratinized stratified lining resisting food abrasion.
lamina | لامینا پروپریای مری | Oesophageal lamina propria | بافت همبند درست زیر اپی‌تلیوم. | Connective tissue immediately beneath epithelium.
muscularis-mucosae | عضلهٔ مخاطی مری | Oesophageal muscularis mucosae | عضلهٔ صاف باریک برای حرکت مخاط. | Thin smooth muscle moving the mucosa.
upper-muscle | عضلهٔ بخش فوقانی مری | Upper oesophageal muscle | عمدتاً عضلهٔ اسکلتی در بخش بالایی. | Predominantly skeletal muscle proximally.
lower-muscle | عضلهٔ بخش تحتانی مری | Lower oesophageal muscle | عمدتاً عضلهٔ صاف در بخش پایینی. | Predominantly smooth muscle distally.
gland-duct | مجرای غدد مری | Oesophageal gland duct | رساندن موکوس زیرمخاطی به لومن. | Delivers submucosal mucus to the lumen.
''')
add('trachea','respiratory/conducting','''
cilia | مژک‌های حرکتی نای | Tracheal motile cilia | زوائد رأسی انتقال‌دهندهٔ موکوس به حلق. | Apical processes moving mucus toward pharynx.
basement | غشای پایهٔ نای | Tracheal basement membrane | رابط اپی‌تلیوم تنفسی و بافت همبند. | Respiratory epithelial–connective tissue interface.
lamina | لامینا پروپریای نای | Tracheal lamina propria | بافت عروقی و کشسان زیر پوشش. | Vascular elastic tissue beneath the lining.
seromucous | آسینوس سروـموکوسی نای | Tracheal seromucous acinus | واحد غده‌ای تولیدکنندهٔ مایع و موکوس. | Glandular unit producing fluid and mucus.
chondrocyte | کندروسیت حلقهٔ نای | Tracheal chondrocyte | سلول لاکونایی نگهدارندهٔ ماتریکس غضروف هیالین. | Lacunar cell maintaining hyaline cartilage matrix.
perichondrium | پری‌کندریوم نای | Tracheal perichondrium | پوشش همبند تغذیه‌کنندهٔ غضروف. | Connective covering supporting cartilage nutrition.
''')
add('spinal-cord','tissue_types/nerves/nerves_cns','''
central-canal | کانال مرکزی نخاع | Spinal central canal | مجرای کوچک مرکزی با مایع مغزی‌نخاعی. | Small central CSF-containing channel.
ependyma | اپاندیم نخاع | Spinal ependyma | پوشش سلولی کانال مرکزی. | Cellular lining of the central canal.
central-gray | رابط خاکستری | Gray commissure | اتصال مادهٔ خاکستری دو نیمهٔ نخاع. | Connects bilateral gray matter.
oligodendrocyte | الیگودندروسیت نخاع | Spinal oligodendrocyte | سلول سازندهٔ میلین مرکزی. | Produces central nervous system myelin.
astrocyte | آستروسیت نخاع | Spinal astrocyte | پشتیبان متابولیک و یونی نورون‌ها. | Supports neuronal metabolism and ionic balance.
microglia | میکروگلیای نخاع | Spinal microglia | سلول ایمنی مقیم بافت عصبی. | Resident immune cell of neural tissue.
''')
add('spleen','lymphoid/lymph_spleen','''
central-arteriole | شریانچهٔ مرکزی طحال | Splenic central arteriole | رگ محوری پولپ سفید. | Axial vessel of white pulp.
marginal-zone | ناحیهٔ حاشیه‌ای طحال | Splenic marginal zone | رابط پولپ سفید و بخش‌های پیرامونی. | Interface around white-pulp compartments.
sinus-lining | سلول پوشانندهٔ سینوس طحال | Splenic sinus-lining cell | پوشش طویل با شکاف‌های عبور سلول خون. | Elongated lining with blood-cell transit gaps.
red-pulp-macrophage | ماکروفاژ پولپ قرمز | Red-pulp macrophage | برداشت گلبول‌های آسیب‌دیده و بازیافت آهن. | Removes damaged blood cells and recycles iron.
reticular-cell | سلول رتیکولار طحال | Splenic reticular cell | سلول داربست بافت لنفاوی. | Scaffold-forming lymphoid stromal cell.
penicillar-arteriole | شریانچهٔ قلم‌مویی | Penicillar arteriole | شاخهٔ کوچک رسانندهٔ خون به پولپ قرمز. | Small arterial branch supplying red pulp.
''')
add('thymus','lymphoid/thymus','''
thymocyte | تیموسیت | Thymocyte | سلول T در حال بلوغ داخل تیموس. | Developing intrathymic T lymphocyte.
cortical-epithelial | سلول اپی‌تلیالی قشری تیموس | Cortical thymic epithelial cell | ریزمحیط انتخاب مثبت تیموسیت‌ها. | Microenvironment supporting thymocyte positive selection.
medullary-epithelial | سلول اپی‌تلیالی مدولاری تیموس | Medullary thymic epithelial cell | نمایش آنتی‌ژن‌های خودی برای تحمل مرکزی. | Presents self antigens for central tolerance.
thymic-dendritic | سلول دندریتیک تیموس | Thymic dendritic cell | ارائهٔ آنتی‌ژن در انتخاب تیموسیت‌ها. | Presents antigens during thymocyte selection.
blood-thymus | سد خون‌ـ‌تیموس | Blood–thymus barrier | مجموعهٔ محافظ مویرگ‌های قشری و پیرامون آن‌ها. | Protective cortical capillary/perivascular complex.
corticomedullary | اتصال قشر و مدولا | Corticomedullary junction | گذرگاه عروقی ورود و خروج سلول‌ها. | Vascular region supporting cellular entry and exit.
''')
add('tonsils','lymphoid/tonsils','''
germinal-center | مرکز زایگر لوزه | Tonsillar germinal center | بخش تکثیری فولیکول ثانویهٔ B. | Proliferative region of a secondary B-cell follicle.
mantle | ناحیهٔ مانتل | Follicular mantle zone | حلقهٔ سلولی پیرامون مرکز زایگر. | Cellular ring around the germinal center.
crypt-epithelium | اپی‌تلیوم کریپت لوزه | Tonsillar crypt epithelium | پوشش نفوذیافته با سلول‌های ایمنی. | Lining infiltrated by immune cells.
interfollicular-t | سلول‌های T بین‌فولیکولی | Interfollicular T cells | جمعیت لنفوسیتی میان فولیکول‌های B. | Lymphocyte population between B-cell follicles.
follicular-dendritic | سلول دندریتیک فولیکولی | Follicular dendritic cell | نگهداری آنتی‌ژن برای پاسخ سلول B. | Retains antigen for B-cell responses.
plasma-cell | پلاسماسل لوزه | Tonsillar plasma cell | سلول ترشح‌کنندهٔ پادتن در بافت مخاطی. | Antibody-secreting cell in mucosal tissue.
''')
add('nasal-cavity','respiratory/olfact_musoca','''
olfactory-cilia | مژک‌های بویایی | Olfactory cilia | زوائد گیرنده‌ای بدون ضربان حرکتی. | Sensory projections without motile beating.
olfactory-knob | برجستگی بویایی | Olfactory dendritic knob | انتهای رأسی دندریت نورون بویایی. | Apical end of an olfactory neuron dendrite.
olfactory-axon | دستهٔ آکسون بویایی | Olfactory axon fascicle | آکسون‌های بی‌میلین در لامینا پروپریا. | Unmyelinated axons in the lamina propria.
olfactory-ensheathing | سلول غلاف‌ساز بویایی | Olfactory ensheathing cell | گلیای پشتیبان مسیر آکسون‌ها. | Glial support along olfactory axons.
bowman-duct | مجرای غدهٔ بومن | Bowman gland duct | رساندن ترشح سروزی به سطح بویایی. | Delivers serous secretion to olfactory surface.
olfactory-lamina | لامینا پروپریای بویایی | Olfactory lamina propria | بستر غدد، عروق و دسته‌های عصبی. | Bed of glands, vessels and nerve bundles.
''')
add('omenta','https://pubmed.ncbi.nlm.nih.gov/2603633/','''
milky-spot | لکهٔ شیری اومنتوم | Omental milky spot | تجمع ایمنی پیرامون شبکهٔ مویرگی. | Immune aggregate around a capillary network.
omental-macrophage | ماکروفاژ اومنتوم | Omental macrophage | سلول برداشت ذرات حفرهٔ صفاق. | Cell engulfing peritoneal particles.
omental-b | لنفوسیت B اومنتوم | Omental B lymphocyte | جزء پاسخ ایمنی لکه‌های شیری. | Component of milky-spot immune responses.
omental-capillary | حلقه‌های مویرگی اومنتوم | Omental capillary convolutions | بستر عروقی درون تجمعات ایمنی. | Vascular bed within immune aggregates.
omental-reticular | شبکهٔ رتیکولار اومنتوم | Omental reticular network | داربست ظریف پشتیبان لکهٔ شیری. | Delicate supporting scaffold of milky spots.
''',title='Shimotsuma et al. · Human greater omentum, 1989')
add('pineal','https://www.ncbi.nlm.nih.gov/books/NBK279108/','''
pineal-lobule | لوبول صنوبری | Pineal lobule | گروه سلولی جداشده با سپتوم همبند. | Cellular group separated by connective septa.
pineal-process | زائدهٔ پینه‌آلوسیت | Pinealocyte process | امتداد سلول ترشحی به فضای پیرامون عروق. | Secretory-cell extension toward perivascular spaces.
pineal-glia | زوائد گلیای صنوبری | Pineal glial processes | شبکهٔ پشتیبان میان پینه‌آلوسیت‌ها. | Supporting network between pinealocytes.
brain-sand | اجسام شنی صنوبری | Pineal corpora arenacea | رسوبات کلسیفیه با فراوانی متغیر وابسته به سن. | Calcified deposits varying with age.
sympathetic-terminal | پایانهٔ سمپاتیک صنوبری | Pineal sympathetic terminal | رابط عصبی تنظیم ریتم ترشح ملاتونین. | Neural interface regulating melatonin rhythms.
''',title='NCBI Bookshelf · Pineal gland')

def enrich(organs):
 for organ in organs:
  additions=DETAILS.get(organ['id'])
  if not additions:continue
  organ['tree'].append(dict(id='micro-detail',fa='ریزساختار و رابط‌های تخصصی',en='Specialized microstructure & interfaces',noteFa='بافت‌ها و اجزای سلولی این عضو؛ هر مدخل منبع اختصاصی دارد.',noteEn='Tissue and cellular components of this organ; each entry has its own reference.',labels=[],level='micro',children=additions))
  existing={s['url']for s in organ['sources']}
  for n in additions:
   for s in n['sources']:
    if s['url'] not in existing:organ['sources'].append(s);existing.add(s['url'])
