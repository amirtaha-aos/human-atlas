"""Original bilingual educational entries, tied to sourced anatomy and actual geometry.
Rows use: id | Persian | English | location FA | location EN | role FA | role EN | geometry.
"""
import json,runpy
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
posterior=runpy.run_path(str(ROOT/'scripts/build-eye-posterior.py'))
groups=[]; sources=posterior['sources'][:]
def source(id,title,url):
 sources.append(dict(id=id,title=title,url=url));return id
source('gross','Webvision · Gross anatomy of the eye','https://www.ncbi.nlm.nih.gov/books/NBK11534/')
source('cornea','NCBI Bookshelf · Eye cornea','https://www.ncbi.nlm.nih.gov/books/NBK470340/')
source('cornea-review','Eghrari et al. · Corneal structure, function and development','https://pubmed.ncbi.nlm.nih.gov/26310146/')
source('surface','Anatomy of cornea and ocular surface','https://pmc.ncbi.nlm.nih.gov/articles/PMC5819093/')
source('limbal','StemBook · Limbal epithelial stem cells','https://www.ncbi.nlm.nih.gov/books/NBK27054/')
source('lens','Webvision · Crystalline lens','https://www.ncbi.nlm.nih.gov/books/NBK476171/')
source('iris','Moran Eye Center · Iris anatomy','https://morancore.utah.edu/section-05-neuro-ophthalmology/iris-anatomy/')
source('angle','AAO · Anatomy of the angle','https://www.aao.org/education/disease-review/anatomy-of-angle')
source('ciliary','NCBI Bookshelf · Ciliary muscles','https://www.ncbi.nlm.nih.gov/books/NBK482132/')
source('lacrimal','NCBI Bookshelf · Lacrimal gland','https://www.ncbi.nlm.nih.gov/books/NBK532914/')
source('eyelid','NCBI Bookshelf · Eyelid','https://www.ncbi.nlm.nih.gov/books/NBK482304/')
source('muscles','NCBI Bookshelf · Extraocular muscles','https://www.ncbi.nlm.nih.gov/books/NBK519565/')
source('orbit','Anatomy of the orbit','https://pmc.ncbi.nlm.nih.gov/articles/PMC7561454/')
source('hra','Human Reference Atlas · Eye model v1.3','https://doi.org/10.48539/HBM769.RWTZ.963')
def group(id,fa,en,ref,rows,level='histology',parent=None):
 g=dict(id=id,fa=fa,en=en,descriptionFa=fa,descriptionEn=en,topics=[])
 for row in rows.strip().splitlines():
  if not row.strip():continue
  a=[x.strip() for x in row.split('|')]
  assert len(a)==8,(id,a)
  tid,fa,en,df,de,ff,fe,key=a
  g['topics'].append(dict(id='eye-'+tid,fa=fa,en=en,descriptionFa=df,descriptionEn=de,functionFa=ff,functionEn=fe,sourceIds=[ref],geometryKey=key or None,level=level,parentId=parent,aliases=[]))
 groups.append(g)
 return g

group('surface-gross','پوشش‌های کرهٔ چشم','Globe coverings','gross','''
cornea | قرنیه | Cornea | پوشش شفاف قدامی. | Transparent anterior coat. | شکست نور و محافظت. | Refraction and protection. | cornea
sclera | صلبیه | Sclera | پوشش فیبری پیرامون کره. | Fibrous globe coat. | حفظ شکل و اتصال عضلات. | Shape retention and muscle attachment. | sclera
limbus | لیمبوس | Corneoscleral limbus | گذار قرنیه به صلبیه. | Cornea–sclera transition. | رابط سطح و ناحیهٔ تخلیه. | Surface and drainage interface. | limbus
conjunctiva | ملتحمهٔ کره‌ای | Bulbar conjunctiva | پوشش روی صلبیهٔ قدامی. | Lining over anterior sclera. | لغزش و دفاع مخاطی. | Lubrication and mucosal defense. | conjunctiva
''','gross')
group('corneal-layers','پنج لایهٔ کلاسیک قرنیه','Five classical corneal layers','cornea','''
corneal-epithelium | اپی‌تلیوم قرنیه | Corneal epithelium | سنگفرشی مطبق غیرشاخی. | Nonkeratinized stratified squamous epithelium. | سد سطحی بازسازی‌شونده. | Renewable surface barrier. | corneal-epithelium
bowman | لایهٔ بومن | Bowman layer | لایهٔ بدون سلول زیر اپی‌تلیوم. | Acellular subepithelial layer. | پیوستگی بخش قدامی قرنیه. | Anterior corneal structural continuity. | bowman
corneal-stroma | استرومای قرنیه | Corneal stroma | لاملاهای کلاژن و کراتوسیت. | Collagen lamellae and keratocytes. | استحکام همراه با شفافیت. | Strength with transparency. | corneal-stroma
descemet | غشای دسمه | Descemet membrane | غشای پایهٔ اندوتلیوم. | Endothelial basement membrane. | تکیه‌گاه سلول‌های خلفی. | Supports the posterior monolayer. | descemet
corneal-endothelium | اندوتلیوم قرنیه | Corneal endothelium | تک‌لایهٔ خلفی قرنیه. | Posterior corneal monolayer. | تنظیم آب استروما. | Regulates stromal hydration. | corneal-endothelium
''',parent='eye-cornea')
group('corneal-cells','سلول‌ها و اتصالات قرنیه','Corneal cells & interfaces','surface','''
corneal-basal | سلول‌های قاعده‌ای قرنیه | Corneal basal cells | لایهٔ زیرین اپی‌تلیوم. | Deepest epithelial row. | تکثیر و اتصال قاعده‌ای. | Renewal and basal attachment. |
corneal-wing | سلول‌های بال‌دار | Wing cells | لایه‌های میانی اپی‌تلیوم. | Intermediate epithelial rows. | گذار به سلول‌های سطحی. | Transition toward superficial cells. |
corneal-superficial | سلول‌های سطحی قرنیه | Superficial corneal cells | سلول‌های تخت بیرونی. | Flattened outermost cells. | تشکیل سطح محافظ. | Form the protective surface. |
corneal-glycocalyx | گلیکوکالیکس قرنیه | Corneal glycocalyx | پوشش قندی رأسی. | Apical carbohydrate coat. | پخش پایدار اشک. | Supports tear spreading. |
corneal-bm | غشای پایهٔ اپی‌تلیوم | Epithelial basement membrane | زیر سلول‌های قاعده‌ای. | Under basal cells. | اتصال اپی‌تلیوم به استروما. | Anchors epithelium to stroma. |
keratocyte | کراتوسیت | Keratocyte | سلول ساکن استروما. | Resident stromal cell. | نگهداری ماتریکس شفاف. | Maintains transparent matrix. |
''','cell',parent='eye-cornea')
group('limbal-details','ریزساختار لیمبوس','Limbal microanatomy','limbal','''
limbal-stem | سلول بنیادی لیمبوس | Limbal epithelial stem cell | جایگاه قاعده‌ای لیمبوس. | Basal limbal niche. | نوسازی اپی‌تلیوم قرنیه. | Renews corneal epithelium. |
palisades | حصارهای ووگت | Palisades of Vogt | برجستگی‌های شعاعی لیمبوس. | Radial limbal ridges. | حمایت از جایگاه بنیادی. | Support the stem-cell niche. |
transit-amplifying | سلول تکثیرشوندهٔ گذرا | Transit-amplifying cell | نسل تکثیری اپی‌تلیوم. | Proliferative epithelial progeny. | گسترش جمعیت سلولی. | Expands the renewing population. |
limbal-niche | جایگاه بنیادی لیمبوس | Limbal stem-cell niche | ریزمحیط اپی‌تلیوم و استروما. | Epithelial–stromal microenvironment. | تنظیم بقا و تمایز. | Regulates survival and differentiation. |
''','cell',parent='eye-limbus')
group('lens-details','عدسی و دستگاه تعلیق','Lens & suspension','lens','''
lens | عدسی | Crystalline lens | جسم شفاف پشت عنبیه. | Transparent body behind iris. | تمرکز قابل تنظیم نور. | Adjustable optical focus. | lens
lens-capsule | کپسول عدسی | Lens capsule | غشای پایهٔ احاطه‌کننده. | Enclosing basement membrane. | انتقال نیروی زنول‌ها. | Transmits zonular tension. |
lens-epithelium | اپی‌تلیوم عدسی | Lens epithelium | فقط زیر کپسول قدامی. | Beneath anterior capsule only. | تولید فیبرهای تازه. | Supplies new lens fibers. |
lens-equator | استوای عدسی | Lens equator | پیرامون پهن‌ترین مقطع. | Widest circumferential region. | گذار سلول به فیبر. | Cell-to-fiber transition. |
lens-cortex | قشر عدسی | Lens cortex | فیبرهای جدیدتر بیرونی. | Newer peripheral fibers. | مشارکت در شکست نور. | Contributes to refraction. |
lens-nucleus | هستهٔ عدسی | Lens nucleus | فیبرهای قدیمی مرکزی. | Older central fibers. | مرکز ساختاری عدسی. | Forms the lens core. |
lens-fiber | فیبر عدسی | Lens fiber cell | سلول طویل تخصص‌یافته. | Specialized elongated cell. | عبور نور با پراکندگی کم. | Low-scatter light transmission. |
lens-sutures | درزهای عدسی | Lens sutures | محل تلاقی انتهای فیبرها. | Meeting sites of fiber ends. | آرایش منظم فیبرها. | Organizes fiber packing. |
zonules | رشته‌های زنولی | Zonular fibers | اتصال جسم مژگانی به کپسول. | Ciliary body–capsule connections. | تعلیق و انتقال کشش. | Suspension and tension transfer. | zonules
''')
group('iris-details','عنبیه و مردمک','Iris & pupil','iris','''
iris | عنبیه | Iris | دیافراگم جلوی عدسی. | Diaphragm anterior to lens. | تنظیم نور ورودی. | Regulates entering light. | iris
pupil | مردمک | Pupil | دهانهٔ مرکزی عنبیه؛ بافت نیست. | Central iris aperture; not tissue. | عبور نور. | Admits light. | pupil
iris-stroma | استرومای عنبیه | Iris stroma | بافت عروقی رنگدانه‌دار. | Pigmented vascular connective tissue. | پشتیبانی عروق و عضلات. | Supports vessels and muscles. |
sphincter-pupillae | اسفنکتر مردمک | Sphincter pupillae | عضلهٔ حلقوی حاشیهٔ مردمک. | Circular pupillary-margin muscle. | تنگ‌کردن مردمک. | Constricts the pupil. |
dilator-pupillae | گشادکنندهٔ مردمک | Dilator pupillae | رشته‌های شعاعی خلفی. | Posterior radial fibers. | گشادکردن مردمک. | Dilates the pupil. |
iris-pigment | اپی‌تلیوم رنگدانه‌ای عنبیه | Iris pigment epithelium | پوشش خلفی دو لایه. | Two-layered posterior lining. | کاهش عبور نور ناخواسته. | Restricts stray light. |
iris-collarette | کولارت عنبیه | Iris collarette | مرز نواحی مردمکی و مژگانی. | Pupillary–ciliary zone boundary. | نشانهٔ سطحی عنبیه. | Surface anatomical landmark. |
iris-root | ریشهٔ عنبیه | Iris root | اتصال محیطی به جسم مژگانی. | Peripheral ciliary-body attachment. | تثبیت دیافراگم عنبیه. | Anchors the iris diaphragm. |
''')
group('ciliary-details','جسم مژگانی','Ciliary body','ciliary','''
ciliary-body | جسم مژگانی | Ciliary body | حلقهٔ بین عنبیه و مشیمیه. | Ring between iris and choroid. | تطابق و تولید زلالیه. | Accommodation and aqueous production. | ciliary-body
ciliary-muscle | عضلهٔ مژگانی | Ciliary muscle | عضلهٔ صاف محیط عدسی. | Smooth muscle around lens. | کاهش کشش زنولی هنگام تطابق. | Reduces zonular tension during accommodation. | ciliary-muscle
ciliary-processes | زوائد مژگانی | Ciliary processes | چین‌های بخش قدامی. | Anterior ciliary folds. | افزایش سطح ترشحی. | Increase secretory surface. | ciliary-processes
pars-plicata | پارس پلیکاتا | Pars plicata | بخش چین‌دار جسم مژگانی. | Folded ciliary region. | جایگاه زوائد مژگانی. | Carries ciliary processes. |
pars-plana | پارس پلانا | Pars plana | بخش خلفی صاف. | Flat posterior ciliary region. | گذار به اورا سراتا. | Transition to ora serrata. |
ciliary-longitudinal | رشته‌های طولی مژگانی | Longitudinal ciliary fibers | بخش بیرونی عضله. | Outer muscle component. | کشش مجموعهٔ مژگانی. | Tensions the ciliary apparatus. |
ciliary-circular | رشته‌های حلقوی مژگانی | Circular ciliary fibers | بخش درونی عضله. | Inner muscle component. | کاهش قطر حلقه. | Narrows the ciliary ring. |
ciliary-nonpigmented | اپی‌تلیوم بدون رنگدانهٔ مژگانی | Nonpigmented ciliary epithelium | رو به اتاق خلفی. | Faces posterior chamber. | ترشح زلالیه و سد خونی. | Aqueous secretion and barrier. |
''')
group('aqueous-details','اتاق‌ها و خروج زلالیه','Chambers & aqueous outflow','angle','''
aqueous | زلالیه | Aqueous humor | مایع اتاق‌های قدامی و خلفی. | Fluid of anterior/posterior chambers. | تغذیه و حفظ فشار. | Nutrition and pressure support. | aqueous
anterior-chamber | اتاق قدامی | Anterior chamber | میان قرنیه و عنبیه. | Between cornea and iris. | مسیر گردش زلالیه. | Aqueous circulation space. |
posterior-chamber | اتاق خلفی | Posterior chamber | پشت عنبیه، جلوی عدسی. | Behind iris, before lens. | دریافت زلالیهٔ تازه. | Receives newly secreted aqueous. |
trabecular | شبکهٔ ترابکولار | Trabecular meshwork | بافت غربالی زاویهٔ اتاق. | Sieve-like tissue in angle. | تنظیم خروج زلالیه. | Regulates aqueous outflow. | trabecular
schlemm | کانال اشلم | Schlemm canal | کانال محیطی لیمبوس. | Circumferential limbal channel. | دریافت خروج ترابکولار. | Receives trabecular outflow. | schlemm
scleral-spur | خار صلبیه | Scleral spur | برجستگی داخلی صلبیه. | Internal scleral ridge. | تکیه‌گاه ترابکولار و مژگانی. | Trabecular and ciliary anchorage. |
schwalbe | خط شوالبه | Schwalbe line | انتهای محیطی دسمه. | Peripheral Descemet termination. | نشانهٔ قدامی زاویه. | Anterior angle landmark. |
collector-channels | مجاری جمع‌کنندهٔ زلالیه | Aqueous collector channels | پایین‌دست کانال اشلم. | Downstream of Schlemm canal. | اتصال به شبکهٔ وریدی. | Connect to venous outflow. |
''')
group('lacrimal-details','دستگاه اشکی','Lacrimal apparatus','lacrimal','''
lacrimal-gland | غدهٔ اشکی | Lacrimal gland | بخش فوقانی‌خارجی کاسهٔ چشم. | Superolateral orbital gland. | تولید بخش آبی اشک. | Produces aqueous tears. |
lacrimal-orbital | لوب اربیتال اشکی | Orbital lacrimal lobe | بخش بزرگ‌تر فوقانی. | Larger superior lobe. | ترشح به مجاری اشکی. | Secretes into lacrimal ducts. |
lacrimal-palpebral | لوب پلکی اشکی | Palpebral lacrimal lobe | بخش کوچک‌تر زیر آپونوروز. | Smaller lobe below aponeurosis. | ترشح به کیسهٔ ملتحمه. | Secretes into conjunctival sac. |
lacrimal-acini | آسینوس اشکی | Lacrimal acinus | واحد ترشحی غده. | Glandular secretory unit. | ترشح آب و پروتئین. | Secretes fluid and proteins. |
lacrimal-punctum | نقطهٔ اشکی | Lacrimal punctum | سوراخ لبهٔ داخلی پلک. | Medial eyelid-margin opening. | ورود اشک به مسیر تخلیه. | Admits tears to drainage. |
lacrimal-canaliculus | کانالیکول اشکی | Lacrimal canaliculus | مسیر میان نقطه و کیسه. | Punctum-to-sac channel. | هدایت اشک. | Conducts tears. |
lacrimal-sac | کیسهٔ اشکی | Lacrimal sac | مخزن کنار دیوارهٔ داخلی اربیت. | Medial orbital drainage sac. | دریافت اشک کانالیکول‌ها. | Receives canalicular drainage. |
nasolacrimal | مجرای بینی‌اشکی | Nasolacrimal duct | مسیر کیسه به مئاتوس تحتانی. | Sac-to-inferior-meatus passage. | تخلیهٔ اشک به بینی. | Drains tears into nose. |
''','gross')
group('adnexa','پلک و ملتحمه','Eyelids & conjunctiva','eyelid','''
palpebral-upper | ملتحمهٔ پلکی فوقانی | Upper palpebral conjunctiva | پوشش درونی پلک بالا. | Inner upper-lid lining. | سطح لغزندهٔ محافظ. | Lubricating protective surface. | palpebral-upper
palpebral-lower | ملتحمهٔ پلکی تحتانی | Lower palpebral conjunctiva | پوشش درونی پلک پایین. | Inner lower-lid lining. | سطح لغزندهٔ محافظ. | Lubricating protective surface. | palpebral-lower
fornix | فورنیکس ملتحمه | Conjunctival fornix | چین گذار پلک به کره. | Lid-to-globe reflection. | آزادی حرکت چشم. | Allows globe movement. |
conjunctival-goblet | سلول جامی ملتحمه | Conjunctival goblet cell | سلول ترشحی مخاط. | Mucosal secretory cell. | افزودن موسین به اشک. | Supplies tear mucins. |
tarsus | صفحهٔ تارسال | Tarsal plate | بافت همبند متراکم پلک. | Dense lid connective tissue. | حفظ فرم پلک. | Maintains eyelid shape. |
meibomian | غدهٔ میبومین | Meibomian gland | غدهٔ چربی در تارسوس. | Tarsal lipid gland. | ساخت چربی سطح اشک. | Supplies tear-surface lipids. |
orbicularis | حلقوی چشم | Orbicularis oculi | عضلهٔ پیرامون شکاف پلکی. | Muscle around palpebral opening. | بستن پلک و پمپ اشکی. | Lid closure and tear pumping. |
levator | بالابرندهٔ پلک بالا | Levator palpebrae superioris | عضلهٔ سقف اربیت. | Orbital-roof muscle. | بالا بردن پلک. | Elevates upper eyelid. |
''')
group('extraocular','عضلات حرکتی چشم','Extraocular muscles','muscles','''
medial-rectus | راست داخلی | Medial rectus | سمت بینی کره. | Nasal side of globe. | نزدیک‌کردن چشم؛ عصب سوم. | Adduction; cranial nerve III. |
lateral-rectus | راست خارجی | Lateral rectus | سمت گیجگاهی کره. | Temporal side of globe. | دورکردن چشم؛ عصب ششم. | Abduction; cranial nerve VI. |
superior-rectus | راست فوقانی | Superior rectus | بالای کره. | Above globe. | بالا بردن، اینتورشن، اداکشن. | Elevation, intorsion, adduction. |
inferior-rectus | راست تحتانی | Inferior rectus | پایین کره. | Below globe. | پایین بردن، اکستورشن، اداکشن. | Depression, extorsion, adduction. |
superior-oblique | مایل فوقانی | Superior oblique | تاندون از قرقره می‌گذرد. | Tendon passes through trochlea. | اینتورشن، پایین بردن، ابداکشن. | Intorsion, depression, abduction. |
inferior-oblique | مایل تحتانی | Inferior oblique | از کف قدامی اربیت. | From anterior orbital floor. | اکستورشن، بالا بردن، ابداکشن. | Extorsion, elevation, abduction. |
annulus | حلقهٔ وتری مشترک | Common tendinous ring | رأس اربیت. | Orbital apex. | مبدأ عضلات راست. | Origin of rectus muscles. |
''','gross')
# Retinal layers and photoreceptor ultrastructure authored during source research.
groups.extend(posterior['groups'])
group('retinal-cells','مدارها و سلول‌های شبکیه','Retinal cells & circuits','posterior-atlas-fovea','''
bipolar | سلول دوقطبی | Bipolar cell | بین گیرنده و گانگلیون. | Between photoreceptors and ganglion cells. | انتقال سیگنال درجه‌بندی‌شده. | Relays graded signals. | bipolar
horizontal | سلول افقی | Horizontal cell | مجاور شبکه‌ای خارجی. | Adjacent to outer plexiform layer. | تعامل جانبی گیرنده‌ها. | Lateral photoreceptor interactions. | horizontal
amacrine | سلول آماکرین | Amacrine cell | رابط شبکه‌ای داخلی. | Inner plexiform interneuron. | تنظیم زمانی و مهاری. | Temporal and inhibitory modulation. | amacrine
ganglion | سلول گانگلیونی | Retinal ganglion cell | نورون خروجی شبکیه. | Retinal output neuron. | ارسال پتانسیل عمل. | Transmits action potentials. | ganglion
muller | سلول مولر | Müller glial cell | گلیای شعاعی سراسر شبکیه. | Radial glia spanning retina. | هم‌ایستایی و پشتیبانی نورون‌ها. | Neuronal support and homeostasis. | muller
''','cell')
group('retina-regions','نواحی تخصصی شبکیه','Retinal topography','posterior-fovea','''
macula | ماکولا | Macula lutea | ناحیهٔ مرکزی خلفی شبکیه. | Central posterior retinal region. | بینایی دقیق مرکزی. | Detailed central vision. | macula
fovea | فووآ | Fovea | فرورفتگی مرکزی ماکولا. | Central macular depression. | تفکیک مکانی زیاد. | High spatial resolution. | fovea
foveola | فووئولا | Foveola | مرکز کوچک فووآ. | Small central foveal region. | نمونه‌برداری فشردهٔ مخروطی. | Densely packed cone sampling. |
parafovea | پارافووآ | Parafovea | حلقهٔ پیرامون فووآ. | Ring surrounding fovea. | پردازش بینایی نزدیک مرکز. | Near-central visual processing. |
perifovea | پری‌فووآ | Perifovea | حلقهٔ بیرونی ماکولا. | Outer macular ring. | گذار به شبکیهٔ محیطی. | Transition toward peripheral retina. |
ora-serrata | اورا سراتا | Ora serrata | مرز قدامی شبکیهٔ حسی. | Anterior sensory-retina boundary. | گذار به اپی‌تلیوم مژگانی. | Transition to ciliary epithelium. | ora-serrata
''','gross')
group('choroid','مشیمیه و بروخ','Choroid & Bruch membrane','posterior-choroid','''
choroid | مشیمیه | Choroid | میان صلبیه و بروخ. | Between sclera and Bruch membrane. | پشتیبانی عروقی شبکیهٔ بیرونی. | Vascular support of outer retina. | choroid
bruch | غشای بروخ | Bruch membrane | رابط RPE و مویرگ‌های مشیمیه. | RPE–choriocapillaris interface. | تبادل و تکیه‌گاه ماتریکسی. | Exchange and matrix support. | bruch
choriocapillaris | کوریوکاپیلاریس | Choriocapillaris | بستر مویرگی داخلی مشیمیه. | Innermost choroidal capillary bed. | تغذیهٔ RPE و گیرنده‌ها. | Supplies RPE and photoreceptors. | choriocapillaris
haller | لایهٔ هالر | Haller layer | عروق بزرگ‌تر بیرونی مشیمیه. | Outer larger choroidal vessels. | انتقال خون مشیمیه. | Conducts choroidal blood. |
sattler | لایهٔ ساتلر | Sattler layer | عروق متوسط مشیمیه. | Intermediate-sized choroidal vessels. | توزیع خون به مویرگ‌ها. | Distributes capillary supply. |
''')
group('vitreous','زجاجیه و رابط‌ها','Vitreous & interfaces','posterior-vitreous-anatomy','''
vitreous | زجاجیه | Vitreous body | ژل پشت عدسی. | Gel behind lens. | مسیر شفاف و اتصال مکانیکی. | Clear pathway and mechanical coupling. | vitreous
vitreous-cortex | قشر زجاجیه | Vitreous cortex | بخش محیطی متراکم‌تر. | Denser peripheral vitreous. | رابط با شبکیه. | Interface with retina. |
vitreous-base | قاعدهٔ زجاجیه | Vitreous base | دو سوی اورا سراتا. | Straddles ora serrata. | اتصال محکم قدامی. | Strong anterior attachment. |
cloquet | کانال کلوکه | Cloquet canal | مسیر شریان هیالوئید جنینی. | Former fetal hyaloid artery course. | نشانگر سازمان تکاملی زجاجیه. | Marks developmental vitreous organization. |
hyalocyte | هیالوسیت | Hyalocyte | سلول ایمنی زجاجیهٔ قشری. | Cortical vitreous immune cell. | پایش رابط زجاجیه‌ای. | Vitreous-interface surveillance. |
''')
group('optic-nerve','دیسک و عصب بینایی','Optic disc & nerve','posterior-optic-csf','''
optic-disc | دیسک بینایی | Optic disc | محل خروج آکسون‌های شبکیه. | Exit of retinal axons. | گردآوری خروجی عصبی. | Collects neural output. | optic-disc
optic-cup | کاپ دیسک | Optic cup | فرورفتگی مرکزی دیسک. | Central disc depression. | نشانهٔ ساختاری سر عصب. | Optic-nerve-head landmark. |
lamina-cribrosa | لامینا کریبروزا | Lamina cribrosa | شبکهٔ صلبیه در سر عصب. | Scleral mesh at nerve head. | تکیه‌گاه بسته‌های آکسونی. | Supports axonal bundles. |
optic-nerve | عصب بینایی | Optic nerve | مسیر آکسون‌ها به کیاسما. | Axonal pathway to chiasm. | انتقال پیام شبکیه. | Carries retinal signals. |
optic-sheath | غلاف‌های عصب بینایی | Optic nerve sheaths | امتداد مننژهای مغز. | Continuations of cranial meninges. | حمایت و محصورکردن فضای CSF. | Support and CSF-space enclosure. |
''','gross')
group('vascular','عروق شبکیه','Retinal vascular compartments','posterior-vascular-pr','''
retinal-superficial | شبکهٔ مویرگی سطحی | Superficial vascular plexus | نزدیک لایهٔ گانگلیونی. | Near ganglion-cell layer. | تغذیهٔ شبکیهٔ داخلی. | Supplies inner retina. |
retinal-intermediate | شبکهٔ مویرگی میانی | Intermediate capillary plexus | مجاور بخش داخلی INL. | Near inner INL. | توزیع اکسیژن عمقی. | Distributes intraretinal oxygen. |
retinal-deep | شبکهٔ مویرگی عمقی | Deep capillary plexus | نزدیک مرز خارجی INL. | Near outer INL boundary. | پشتیبانی بافت میانی. | Supports middle retinal tissue. |
radial-peripapillary | مویرگ‌های شعاعی دوردیسک | Radial peripapillary capillaries | همراه دسته‌های RNFL. | Along RNFL bundles. | تغذیهٔ آکسون‌های دوردیسک. | Supplies peripapillary axons. |
faz | ناحیهٔ بی‌عروق فووآ | Foveal avascular zone | مرکز بدون مویرگ شبکیه‌ای. | Center lacking retinal capillaries. | حفظ مسیر اپتیکی مرکزی. | Preserves central optical pathway. |
''')
group('visual-pathway','مسیرهای پس از چشم','Postocular visual pathways','posterior-visual-path','''
optic-chiasm | کیاسمای بینایی | Optic chiasm | تقاطع زیر هیپوتالاموس. | Crossing below hypothalamus. | عبور آکسون‌های نیمهٔ بینی. | Crossing of nasal-retinal axons. |
optic-tract | راه بینایی | Optic tract | پس از کیاسما. | Behind chiasm. | انتقال اطلاعات نیم‌میدان مقابل. | Carries contralateral hemifield signals. |
lgn | جسم زانویی جانبی | Lateral geniculate nucleus | هستهٔ تالاموسی بینایی. | Visual thalamic nucleus. | رله به قشر بینایی. | Relay to visual cortex. |
optic-radiation | تشعشع بینایی | Optic radiation | ارتباط تالاموس و پس‌سری. | Thalamus–occipital connection. | رساندن پیام به V1. | Delivers signals to V1. |
v1 | قشر بینایی اولیه | Primary visual cortex | پیرامون شیار کالکارین. | Around calcarine sulcus. | تحلیل اولیهٔ قشری تصویر. | Initial cortical visual processing. |
''','gross')
# Hierarchy links join microstructure to the relevant organ component.
parents={'lens-details':'eye-lens','iris-details':'eye-iris','ciliary-details':'eye-ciliary-body','aqueous-details':'eye-aqueous','lacrimal-details':'eye-lacrimal-gland','retinal-cells':'eye-p-neural-retina','retina-regions':'eye-p-neural-retina','choroid':'eye-choroid','vitreous':'eye-vitreous','optic-nerve':'eye-optic-nerve','vascular':'eye-p-neural-retina'}
for g in groups:
 parent=parents.get(g['id'])
 if parent:
  for t in g['topics']:
   if t['id']!=parent and not t['parentId']:t['parentId']=parent
# Concise original descriptions keep entries focused and source summaries proportionate.
concise={
'photoreceptor-layer':('قطعات داخلی و خارجی گیرنده‌ها، بیرون از ELM.','Photoreceptor inner and outer segments, external to ELM.','جایگاه تأمین انرژی و تبدیل نور به سیگنال.','Supports metabolism and phototransduction.'),
'henle':('آکسون‌های مایل گیرنده‌ها و زوائد مولر در ماکولا.','Oblique photoreceptor axons and Müller processes in the macula.','اتصال گیرنده‌های مرکزی به سیناپس‌های جابه‌جاشده.','Links central receptors with displaced synapses.'),
'ellipsoid':('بخش غنی از میتوکندری قطعهٔ داخلی.','Mitochondria-rich part of the inner segment.','تأمین انرژی؛ نوار OCT یک غشای مستقل نیست.','Provides energy; the OCT band is not a separate membrane.'),
'outer-segment':('بخش مژکی تخصص‌یافتهٔ رو به RPE.','Specialized ciliary compartment facing the RPE.','جایگاه غشاهای حساس به نور و نوسازی دیسک‌ها.','Houses photosensitive membranes and renewing discs.'),
'outer-discs':('غشاهای منظم قطعهٔ خارجی استوانه و مخروط.','Organized outer-segment membranes of rods and cones.','حمل رنگدانه‌های بینایی برای جذب فوتون.','Carry visual pigments for photon absorption.'),
'synaptic-ribbon':('ساختار متراکم کنار ناحیهٔ فعال پایانهٔ گیرنده.','Dense structure beside the photoreceptor terminal active zone.','پشتیبانی از آزادسازی پیوسته و درجه‌بندی‌شدهٔ ناقل.','Supports sustained, graded neurotransmitter release.'),
'ipl':('ناحیهٔ سیناپسی دوقطبی، آماکرین و گانگلیون.','Synaptic zone of bipolar, amacrine and ganglion processes.','تنظیم کنتراست و ویژگی‌های زمانی پیام بینایی.','Shapes contrast and temporal visual signals.'),
'ipl-off':('بخش خارجی IPL، نزدیک لایهٔ هسته‌ای داخلی.','Outer IPL, adjacent to the inner nuclear layer.','سازمان‌دهی بسیاری از مدارهای پاسخ به کاهش نور.','Organizes many light-decrement circuits.'),
'ipl-on':('بخش داخلی IPL، نزدیک لایهٔ گانگلیونی.','Inner IPL, adjacent to the ganglion-cell layer.','سازمان‌دهی بسیاری از مدارهای پاسخ به افزایش نور.','Organizes many light-increment circuits.'),
'gcl':('اجسام گانگلیونی و شماری آماکرین جابه‌جاشده.','Ganglion-cell somata and some displaced amacrine cells.','جایگاه نورون‌های خروجی شبکیه.','Houses retinal output neurons.'),
'inl':('اجسام دوقطبی، افقی، آماکرین و هسته‌های مولر.','Bipolar, horizontal and amacrine somata plus Müller nuclei.','میزبانی مدارهای رابط و پشتیبانی گلیایی.','Houses interneurons and glial support.'),
'onl':('هسته‌ها و اجسام سلولی استوانه و مخروط.','Rod and cone nuclei and cell bodies.','نگهداری گیرنده‌های نور و ماشین سلولی آن‌ها.','Maintains photoreceptors and their cellular machinery.')}
for g in groups:
 for t in g['topics']:
  key=t['id'].removeprefix('eye-p-')
  if t['id'].startswith('eye-p-') and key in concise:
   for field,value in zip(['descriptionFa','descriptionEn','functionFa','functionEn'],concise[key]):t[field]=value

# Keep only cited source records, and establish unambiguous parent relations.
alltopics=[t for g in groups for t in g['topics']]
known={t['id']for t in alltopics}
used={s for t in alltopics for s in t['sourceIds']}
sourceids={s['id']for s in sources}
assert used<=sourceids,used-sourceids
assert len(known)==len(alltopics)
for t in alltopics:assert not t['parentId']or t['parentId']in known,t['id']
result=dict(version='20261027g',groups=groups,sources=[s for s in sources if s['id'] in used]+[s for s in sources if s['id']=='hra'])
(ROOT/'dist/eye-anatomy.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
print('Eye:',len(groups),'groups,',len(alltopics),'topics,',len(result['sources']),'sources')
