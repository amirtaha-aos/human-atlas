"""Add structure and family context; never label class-level text as individually verified."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
f=root/'dist/body-anatomy.json'; rows=json.loads(f.read_text())
facts={}
def add(en,fa,de,df,fe,ff):facts[en.lower()]=(fa,de,df,fe,ff)
text='''Left atrium|دهلیز چپ|Cardiac chamber receiving the pulmonary veins.|حفره قلبی دریافت‌کننده وریدهای ریوی.|Receives oxygenated blood and transfers it through the mitral valve.|دریافت خون اکسیژن‌دار و انتقال آن از دریچه میترال.
Right atrium|دهلیز راست|Cardiac chamber receiving systemic venous return.|حفره قلبی دریافت‌کننده بازگشت وریدی بدن.|Transfers blood through the tricuspid valve to the right ventricle.|انتقال خون از دریچه سه‌لتی به بطن راست.
Left ventricle|بطن چپ قلب|Thick-walled ventricular chamber below the left atrium.|حفره بطنی ضخیم‌دیواره در زیر دهلیز چپ.|Ejects blood through the aortic valve into systemic circulation.|راندن خون از دریچه آئورتی به گردش خون عمومی.
Right ventricle|بطن راست قلب|Ventricular chamber supplying pulmonary circulation.|حفره بطنی تأمین‌کننده گردش خون ریوی.|Ejects blood through the pulmonary valve into the pulmonary trunk.|راندن خون از دریچه ریوی به تنه ریوی.
Left coronary artery|شریان کرونری چپ|Coronary vessel arising from the aortic root.|رگ کرونری منشأگرفته از ریشه آئورت.|Usually divides into anterior interventricular and circumflex branches.|معمولاً به شاخه‌های بین‌بطنی قدامی و سیرکومفلکس تقسیم می‌شود.
Right coronary artery|شریان کرونری راست|Coronary vessel following the right atrioventricular groove.|رگ کرونری در شیار دهلیزی‌بطنی راست.|Supplies right-heart tissue and variable inferior/posterior cardiac territories.|خون‌رسانی به بافت سمت راست قلب و قلمروهای تحتانی و خلفی متغیر.
Anterior interventricular artery|شریان بین‌بطنی قدامی؛ LAD|Coronary branch in the anterior interventricular groove.|شاخه کرونری در شیار بین‌بطنی قدامی.|Supplies anterior ventricular tissue and much of the interventricular septum.|خون‌رسانی به بافت قدامی بطن‌ها و بخش عمده تیغه بین‌بطنی.
Circumflex artery of heart|شریان سیرکومفلکس قلب|Left coronary branch in the left atrioventricular groove.|شاخه کرونری چپ در شیار دهلیزی‌بطنی چپ.|Supplies lateral left-ventricular and left-atrial tissue; territory varies.|خون‌رسانی به بافت جانبی بطن چپ و دهلیز چپ؛ قلمرو آن متغیر است.
Greater omentum|چادرینه بزرگ؛ امنتوم بزرگ|Peritoneal fold descending from the stomach over the intestines.|چین صفاقی که از معده روی روده‌ها آویزان می‌شود.|Contains fat, vessels and immune tissue and can localize inflammation.|حاوی چربی، رگ و بافت ایمنی است و به محدودشدن التهاب کمک می‌کند.
Lesser omentum|چادرینه کوچک؛ امنتوم کوچک|Peritoneal fold between liver, stomach and proximal duodenum.|چین صفاقی میان کبد، معده و ابتدای دوازدهه.|Its hepatoduodenal free edge carries the portal triad.|لبه آزاد کبدی‌دوازدهه‌ای آن حامل تریاد پورت است.
Vermiform appendix|آپاندیس کرمی|Blind-ending intestinal tube attached to the caecum.|لوله روده‌ای با انتهای بسته متصل به سکوم.|Contains prominent gut-associated lymphoid tissue.|دارای بافت لنفوئیدی وابسته به روده است.
Bile duct|مجرای صفراوی|Duct conveying bile toward the duodenum.|مجرای هدایت‌کننده صفرا به سوی دوازدهه.|Delivers bile involved in lipid digestion and absorption.|رساندن صفرای مؤثر در هضم و جذب چربی.
Pancreatic duct|مجرای لوزالمعده|Main drainage channel of the exocrine pancreas.|مسیر اصلی تخلیه بخش برون‌ریز لوزالمعده.|Conveys digestive enzymes and bicarbonate-rich fluid to the duodenum.|انتقال آنزیم‌های گوارشی و مایع غنی از بیکربنات به دوازدهه.
Accessory pancreatic duct|مجرای فرعی لوزالمعده|Additional pancreatic drainage channel with variable patency.|مسیر تخلیه اضافی لوزالمعده با بازبودن متغیر.|May drain through the minor duodenal papilla.|می‌تواند از پاپیلای کوچک دوازدهه تخلیه شود.
Parotid gland|غده بناگوشی|Major salivary gland anterior and inferior to the ear.|غده بزاقی بزرگ در جلو و پایین گوش.|Secretes serous saliva through the parotid duct.|ترشح بزاق سروزی از راه مجرای بناگوشی.
Submandibular gland|غده زیرفکی|Major salivary gland around the posterior mylohyoid border.|غده بزاقی بزرگ پیرامون لبه خلفی عضله میلوهایوئید.|Produces mixed saliva, predominantly serous.|تولید بزاق مختلط، با غلبه ترشح سروزی.
Sublingual gland|غده زیرزبانی|Salivary gland beneath the floor-of-mouth mucosa.|غده بزاقی زیر مخاط کف دهان.|Produces predominantly mucous secretion through multiple ducts.|تولید ترشح عمدتاً مخاطی از راه مجاری متعدد.
Parotid duct|مجرای بناگوشی؛ استنسن|Duct crossing the masseter and piercing the buccinator.|مجرایی روی عضله جونده که از عضله شیپوری عبور می‌کند.|Conveys parotid saliva into the oral vestibule.|انتقال بزاق بناگوشی به دهلیز دهان.
Submandibular duct|مجرای زیرفکی؛ وارتون|Duct along the floor of the mouth.|مجرایی در امتداد کف دهان.|Drains the submandibular gland near the lingual frenulum.|تخلیه غده زیرفکی نزدیک بند زبان.
Soft palate|کام نرم|Mobile fibromuscular posterior continuation of the palate.|ادامه خلفی متحرک و لیفی‌عضلانی کام.|Helps close the nasopharynx during swallowing and shapes speech resonance.|کمک به بسته‌شدن نازوفارنکس در بلع و تنظیم تشدید گفتار.
Uvula of palate|زبانک کام|Midline projection from the posterior soft palate.|برجستگی میانی از لبه خلفی کام نرم.|Participates in palatal movement and velopharyngeal closure.|مشارکت در حرکت کام و بسته‌شدن کامی‌حلقی.
Gingiva|لثه|Oral mucosa surrounding the cervical parts of teeth.|مخاط دهانی پیرامون ناحیه گردنی دندان‌ها.|Protects and seals the tooth-supporting tissues.|حفاظت و ایجاد سد در اطراف بافت‌های نگهدارنده دندان.
Epiglottis|اپی‌گلوت|Elastic cartilage at the laryngeal inlet.|غضروف ارتجاعی در ورودی حنجره.|Contributes to airway protection during swallowing.|کمک به حفاظت راه هوایی هنگام بلع.
Pleura|پرده جنب|Serous covering of lung and inner thoracic wall.|پوشش سروزی ریه و سطح داخلی دیواره قفسه سینه.|Reduces friction and mechanically couples lung expansion to the thorax.|کاهش اصطکاک و انتقال حرکت قفسه سینه به ریه.
Renal pelvis|لگنچه کلیه|Funnel-shaped collecting region continuous with the ureter.|بخش قیفی‌شکل جمع‌کننده ادرار در ادامه حالب.|Receives urine from the major calyces and directs it to the ureter.|دریافت ادرار از کالیس‌های بزرگ و هدایت آن به حالب.
Suprarenal gland|غده فوق‌کلیوی|Endocrine organ with cortical and medullary compartments.|اندام درون‌ریز دارای بخش‌های قشری و مرکزی.|Cortex makes steroid hormones; medulla releases catecholamines.|قشر هورمون‌های استروئیدی و بخش مرکزی کاتکول‌آمین‌ها تولید می‌کند.
Corpus cavernosum of penis|جسم غاری آلت تناسلی|Erectile tissue compartment with vascular spaces.|بخش بافت نعوظی دارای فضاهای عروقی.|Blood filling and restricted venous outflow contribute to rigidity.|پرشدن از خون و محدودشدن خروج وریدی در ایجاد سفتی نقش دارند.
Corpus spongiosum of penis|جسم اسفنجی آلت تناسلی|Erectile tissue surrounding the penile urethra.|بافت نعوظی پیرامون پیشابراه آلت.|Supports the urethral channel and continues into the glans.|حمایت از مجرای پیشابراه و امتداد تا سر آلت.
Glans penis|سر آلت تناسلی|Expanded distal part of the corpus spongiosum.|بخش انتهایی گسترش‌یافته جسم اسفنجی.|Contains sensory innervation and the external urethral opening.|حاوی عصب‌گیری حسی و دهانه خارجی پیشابراه.
Ejaculatory duct|مجرای انزالی|Duct traversing the prostate toward the prostatic urethra.|مجرایی گذرنده از پروستات به سوی پیشابراه پروستاتی.|Conveys sperm and seminal-gland secretions.|انتقال اسپرم و ترشحات غده منی.
Seminal gland|کیسه منی|Paired secretory organ posterior to the bladder.|اندام ترشحی جفت در پشت مثانه.|Contributes nutrient-rich fluid to semen.|افزودن مایع غنی از مواد غذایی به منی.
Incus|استخوان سندانی|Middle-ear ossicle between malleus and stapes.|استخوانچه گوش میانی میان چکشی و رکابی.|Transmits sound-induced vibration along the ossicular chain.|انتقال ارتعاش صوتی در زنجیره استخوانچه‌ها.
Malleus|استخوان چکشی|Middle-ear ossicle attached to the tympanic membrane.|استخوانچه گوش میانی متصل به پرده صماخ.|Transfers tympanic membrane movement to the incus.|انتقال حرکت پرده صماخ به استخوان سندانی.
Stapes|استخوان رکابی|Middle-ear ossicle with a footplate at the oval window.|استخوانچه گوش میانی با قاعده‌ای در پنجره بیضی.|Transfers vibration to inner-ear fluid.|انتقال ارتعاش به مایع گوش داخلی.'''
for line in text.splitlines():add(*line.split('|'))
# Each rule describes a family explicitly, without asserting a separately verified individual variant.
def family(row,descriptionEn,descriptionFa,functionEn,functionFa):
 row.update(descriptionEn=descriptionEn,descriptionFa=descriptionFa,functionEn=functionEn,functionFa=functionFa,coverage='family')
for r in rows:
 n=r['en'].lower();base=n.strip('()');side=' — چپ' if r['side']=='left' else ' — راست' if r['side']=='right' else ''
 if base in facts:
  fa,de,df,fe,ff=facts[base];r.update(fa=fa+side,descriptionEn=de,descriptionFa=df,functionEn=fe,functionFa=ff,coverage='structure',translationStatus='curated');continue
 if r['coverage']!='system':continue
 if 'segment of liver' in n:
  family(r,'A named hepatic segment in the source model.','یکی از قطعات نام‌گذاری‌شده کبد در مدل منبع.','Functional liver segments have segmental portal inflow and biliary drainage; the model labels are retained as supplied.','قطعات عملکردی کبد دارای ورودی پورت و تخلیه صفراوی قطعه‌ای‌اند؛ نام قطعات مطابق منبع حفظ شده است.')
 elif 'bronchus' in n:
  family(r,'A named conducting airway within the bronchial tree.','یک راه هوایی هدایتی نام‌گذاری‌شده در درخت نایژه‌ای.','Main bronchi enter the lungs; lobar branches ventilate lobes and segmental branches ventilate bronchopulmonary segments.','نایژه‌های اصلی وارد ریه می‌شوند؛ شاخه‌های لوبی لوب‌ها و شاخه‌های قطعه‌ای قطعات برونکوپولمونری را تهویه می‌کنند.')
 elif re.search(r'lobe of (left|right) lung',n):
  family(r,'A fissure-bounded major subdivision of a lung.','یکی از تقسیمات اصلی ریه که با شیار از لوب مجاور جدا می‌شود.','Contains conducting airways and gas-exchanging lung tissue; individual alveoli are not modeled.','حاوی راه‌های هوایی و بافت تبادل‌کننده گاز است؛ آلوئول‌های منفرد مدل نشده‌اند.')
 elif 'papillary muscle' in n:
  family(r,'A ventricular muscular projection connected to chordae tendineae.','برجستگی عضلانی بطن متصل به طناب‌های وتری.','Tensions chordae during systole to limit atrioventricular leaflet prolapse.','کشیدن طناب‌های وتری در سیستول برای جلوگیری از برگشت لت‌های دهلیزی‌بطنی به دهلیز.')
 elif 'leaflet' in n:
  family(r,'A leaflet forming part of a cardiac valve.','یکی از لت‌های تشکیل‌دهنده دریچه قلب.','Valve leaflets coapt in response to pressure gradients to reduce retrograde blood flow.','لت‌ها در پاسخ به اختلاف فشار کنار هم قرار می‌گیرند تا برگشت خون کاهش یابد.')
 elif 'colon' in n and 'mesocolon' not in n:
  family(r,'A named region of the large intestine.','بخش نام‌گذاری‌شده‌ای از روده بزرگ.','Absorbs water and electrolytes and supports fecal formation and propulsion.','جذب آب و الکترولیت و کمک به تشکیل و جابه‌جایی مدفوع.')
 elif 'taenia' in n:
  family(r,'A longitudinal band of smooth muscle on the colon.','نوار طولی عضله صاف در دیواره کولون.','Contributes to colonic shortening and haustral configuration.','مشارکت در کوتاه‌شدن کولون و شکل‌گیری هاستراها.')
 elif 'parathyroid' in n:
  family(r,'A parathyroid endocrine gland in the thyroid region.','غده درون‌ریز پاراتیروئید در ناحیه تیروئید.','Secretes parathyroid hormone for calcium and phosphate regulation.','ترشح هورمون پاراتیروئید برای تنظیم کلسیم و فسفات.')
 elif 'pharynx' in n:
  family(r,'A named anatomical subdivision of the pharynx.','بخش تشریحی نام‌گذاری‌شده‌ای از حلق.','The nasopharynx conducts air; the oropharynx and laryngopharynx participate in both airflow and swallowing.','نازوفارنکس راه عبور هواست؛ اوروفارنکس و لارنگوفارنکس در عبور هوا و بلع نقش دارند.')
 elif 'meso' in n and r['system']=='visceral':
  family(r,'A mesenteric peritoneal fold supporting part of the intestine.','چین صفاقی مزانتریک نگهدارنده بخشی از روده.','Carries vessels, lymphatics and nerves to the attached intestinal region.','حمل عروق، رگ‌های لنفی و اعصاب به بخش متصل روده.')
 elif r['system']=='lymphatic' and ('node' in n or 'nod' in n):
  family(r,'A regional group of lymph nodes.','گروه منطقه‌ای از گره‌های لنفی.','Filters lymph and provides organized sites for antigen presentation and lymphocyte responses; drainage territories can overlap.','پالایش لنف و فراهم‌کردن محل ارائه آنتی‌ژن و پاسخ لنفوسیتی؛ قلمروهای تخلیه می‌توانند هم‌پوشانی داشته باشند.')
 elif 'bursa' in n:
  family(r,'A synovial-lined sac at a tissue-gliding interface.','کیسه دارای پوشش سینوویال در محل لغزش بافت‌ها.','Reduces friction between moving tendons, skin, muscles and nearby skeletal structures.','کاهش اصطکاک میان تاندون، پوست، عضله و ساختارهای اسکلتی مجاور هنگام حرکت.')
 elif 'ligament' in n:
  family(r,'A named fibrous ligament represented as an independent mesh.','رباط لیفی نام‌گذاری‌شده‌ای که به‌صورت قطعه مستقل مدل شده است.','Helps constrain relative movement and stabilize its associated joint or anatomical connection.','محدودکردن حرکت نسبی و کمک به پایداری مفصل یا اتصال آناتومیک مربوط.')
 elif 'fascia' in n or 'aponeurosis' in n:
  family(r,'A sheet-like connective-tissue structure.','ساختار ورقه‌ای بافت همبند.','Encloses or links tissues and transmits mechanical forces; the named sheet is a gross anatomical representation.','پوشاندن یا پیوند بافت‌ها و انتقال نیروهای مکانیکی؛ ورقه مدل‌شده نمایش آناتومی درشت‌بین است.')
 elif 'arter' in n and ('lung' in n or 'pulmonary' in n):
  family(r,'A named component of the pulmonary arterial tree.','بخشی نام‌گذاری‌شده از درخت شریانی ریوی.','Carries blood from the right heart toward pulmonary capillary beds for gas exchange.','انتقال خون از قلب راست به بستر مویرگی ریه برای تبادل گاز.')
 elif 'arter' in n:
  family(r,'A named systemic artery or arterial branch.','شریان عمومی یا شاخه شریانی نام‌گذاری‌شده.','Conducts blood toward downstream tissue microcirculation. Exact perfusion boundaries and branching variants are not encoded by this surface model.','هدایت خون به ریزگردش بافت پایین‌دست؛ مرز دقیق خون‌رسانی و تنوع شاخه‌ها در این مدل سطحی کدگذاری نشده است.')
 elif 'vein' in n or 'venous' in n:
  family(r,'A named venous vessel or plexus.','رگ یا شبکه وریدی نام‌گذاری‌شده.','Collects blood from tributaries and carries it toward larger drainage channels; superficial and deep networks communicate.','جمع‌آوری خون شاخه‌های ورودی و انتقال به مسیرهای تخلیه بزرگ‌تر؛ شبکه‌های سطحی و عمقی با هم ارتباط دارند.')
names_fa={'Left coronary leaflet':'لت کرونری چپ دریچهٔ آئورت','Right coronary leaflet':'لت کرونری راست دریچهٔ آئورت','Non-coronary leaflet':'لت غیرکرونری دریچهٔ آئورت'}
for row in rows:
 if row['en'] in names_fa:
  row['fa']=names_fa[row['en']];row['translationStatus']='curated'
f.write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
from collections import Counter
print(Counter(x['coverage'] for x in rows))
