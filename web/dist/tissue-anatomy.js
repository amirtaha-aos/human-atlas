// Shared tissue architecture, never a claim of organ-specific segmented geometry.
const base='https://openstax.org/books/anatomy-and-physiology-2e/pages/';
const templates={
  connective:{fa:'ساختمان عمومی بافت همبند رشته‌ای',en:'General fibrous connective tissue',source:'4-3-connective-tissue-supports-and-protects',rows:[
    ['fibroblast','فیبروبلاست','Fibroblast','سازندهٔ اجزای ماتریکس.','Produces matrix components.'],
    ['collagen','رشته‌های کلاژن','Collagen fibers','مقاومت کششی؛ جهت‌گیری وابسته به بافت است.','Tensile support; orientation varies by tissue.'],
    ['elastic','رشته‌های کشسان','Elastic fibers','بازگشت پس از کشش؛ مقدار آن‌ها متغیر است.','Recoil after stretching; abundance varies.'],
    ['ground','مادهٔ زمینه‌ای','Ground substance','محیط آب‌دار میان سلول‌ها و رشته‌ها.','Hydrated material between cells and fibers.']
  ]},
  cartilage:{fa:'ساختمان عمومی غضروف',en:'General cartilage architecture',source:'4-3-connective-tissue-supports-and-protects',rows:[
    ['chondrocyte','کندروسیت','Chondrocyte','سلول نگهدارندهٔ ماتریکس غضروفی.','Maintains cartilage matrix.'],
    ['lacuna','لاکونای غضروفی','Cartilage lacuna','فضای حاوی کندروسیت.','Space containing a chondrocyte.'],
    ['matrix','ماتریکس غضروفی','Cartilage matrix','شبکهٔ رشته‌ای آب‌دار برای تحمل فشار.','Hydrated fibrous matrix resists compression.'],
    ['perichondrium','پری‌کندریوم در انواع دارای آن','Perichondrium where present','غلاف همبند؛ غضروف مفصلی و فیبروغضروف آن را ندارند.','Connective covering; absent in articular cartilage and fibrocartilage.']
  ]},
  tooth:{fa:'ساختمان عمومی دندان',en:'General tooth architecture',url:'https://histology.leeds.ac.uk/home/oral/mouth/',publisher:'University of Leeds',rows:[
    ['enamel','مینا','Enamel','پوشش سخت و معدنی تاج دندان.','Hard mineralized covering of the crown.'],
    ['dentine','عاج','Dentine','بافت معدنی زیر مینا و سمان.','Mineralized tissue beneath enamel and cementum.'],
    ['odontoblast','ادونتوبلاست','Odontoblast','سلول سازندهٔ عاج در مرز پالپ.','Dentine-producing cell at the pulp boundary.'],
    ['pulp','پالپ','Pulp','بافت نرم دارای عروق و اعصاب.','Soft tissue containing vessels and nerves.'],
    ['root-canal','کانال ریشه','Root canal','امتداد حفرهٔ پالپ در ریشه.','Continuation of the pulp space through the root.'],
    ['cementum','سمان','Cementum','پوشش معدنی ریشه برای اتصال رباط پیرادندانی.','Mineralized root covering anchoring periodontal fibers.'],
    ['periodontal','رباط پیرادندانی','Periodontal ligament','اتصال دندان به استخوان آلوئول.','Connects the tooth to alveolar bone.']
  ]},
  lymphnode:{fa:'ساختمان عمومی گرهٔ لنفی',en:'General lymph-node architecture',url:'https://histology.leeds.ac.uk/home/lymphoid/lymphnodes/',publisher:'University of Leeds',rows:[
    ['capsule','کپسول','Capsule','پوشش همبند محافظ گره.','Protective connective covering.'],
    ['subcapsular','سینوس زیرکپسولی','Subcapsular sinus','دریافت لنف از عروق آوران.','Receives lymph from afferent vessels.'],
    ['cortex','قشر و فولیکول‌ها','Cortex & follicles','ناحیهٔ فولیکولی غنی از سلول‌های B.','Follicular region enriched in B cells.'],
    ['germinal','مرکز زایگر','Germinal center','ناحیهٔ فعال فولیکول ثانویه برای پاسخ سلول B.','Active secondary-follicle region supporting B-cell responses.'],
    ['paracortex','پاراکورتکس','Paracortex','ناحیهٔ غنی از سلول‌های T.','Region enriched in T cells.'],
    ['hev','ونول اندوتلیوم‌بلند','High endothelial venule','ورود لنفوسیت‌ها از خون به گره.','Entry route for blood-borne lymphocytes.'],
    ['medulla','طناب‌ها و سینوس‌های مدولا','Medullary cords & sinuses','بافت ایمنی و مسیر عبور لنف در بخش داخلی.','Inner immune tissue and lymph-flow channels.'],
    ['hilum','ناف گره','Hilum','ناحیهٔ خروج رگ لنفی وابران.','Region where the efferent lymphatic vessel exits.']
  ]},

  bone:{fa:'ساختمان عمومی بافت استخوان',en:'General bone tissue architecture',source:'6-3-bone-structure',rows:[
    ['compact','استخوان متراکم','Compact bone','پوستهٔ مقاوم در برابر بار.','Dense tissue resists mechanical loading.'],
    ['trabecular','استخوان اسفنجی','Trabecular bone','تیغه‌های شبکه‌ای؛ میان آن‌ها فضای مغز استخوان است.','Bony struts enclose marrow spaces.'],
    ['osteon','استئون','Osteon','واحد لایه‌لایهٔ استخوان متراکم پیرامون مجرای مرکزی.','Concentric compact-bone unit around a central canal.'],
    ['lamella','لاملا','Lamella','لایهٔ سازمان‌یافتهٔ ماتریکس معدنی.','Organized layer of mineralized matrix.'],
    ['canal','مجرای مرکزی','Central canal','مسیر رگ‌ها و اعصاب در استئون.','Passage for osteonal vessels and nerves.'],
    ['osteocyte','استئوسیت','Osteocyte','سلول بالغِ نگهدارندهٔ ماتریکس استخوان.','Mature cell maintaining bone matrix.'],
    ['lacuna','لاکونا و کانالیکول','Lacuna & canaliculi','جایگاه استئوسیت و مسیر ارتباطی پیرامون آن.','Osteocyte space and communicating channels.'],
    ['osteoblast','استئوبلاست','Osteoblast','سلول سازندهٔ ماتریکس استخوان.','Produces new bone matrix.'],
    ['osteoclast','استئوکلاست','Osteoclast','سلول جذب‌کنندهٔ استخوان.','Resorbs bone tissue.'],
    ['periosteum','پریوست','Periosteum','پوشش بیرونی؛ روی سطح غضروفی مفصل نیست.','Outer covering, absent over articular cartilage.'],
    ['endosteum','اندوست','Endosteum','پوشش سطوح داخلی؛ در بازسازی مشارکت دارد.','Internal lining involved in remodeling.']
  ]},
  muscle:{fa:'ساختمان عمومی عضلهٔ اسکلتی',en:'General skeletal muscle architecture',source:'10-2-skeletal-muscle',rows:[
    ['epimysium','اپی‌میزیوم','Epimysium','پوشش همبند دور عضله.','Connective wrapping of the muscle.'],
    ['fascicle','فاسیکل','Fascicle','دسته‌ای از تارهای عضلانی.','Bundle of muscle fibers.'],
    ['perimysium','پری‌میزیوم','Perimysium','غلاف همبند دور هر دسته.','Connective sheath around each fascicle.'],
    ['endomysium','اندومیزیوم','Endomysium','بافت همبند اطراف هر تار.','Connective tissue around individual fibers.'],
    ['fiber','تار عضلانی','Muscle fiber','سلول طویل چند‌هسته‌ایِ انقباضی.','Elongated multinucleated contractile cell.'],
    ['sarcolemma','سارکولما','Sarcolemma','غشای تحریک‌پذیر سلول عضلانی.','Excitable muscle-cell membrane.'],
    ['myofibril','میوفیبریل','Myofibril','رشتهٔ درون‌سلولی از سارکومرهای متوالی.','Intracellular series of sarcomeres.'],
    ['sarcomere','سارکومر','Sarcomere','واحد انقباض میان دو خط Z.','Contractile unit between two Z lines.'],
    ['myofilaments','اکتین و میوزین','Actin & myosin','رشته‌های نازک و ضخیمِ تولیدکنندهٔ نیرو.','Thin and thick force-generating filaments.'],
    ['reticulum','شبکهٔ سارکوپلاسمی','Sarcoplasmic reticulum','ذخیره و آزادسازی کلسیم برای انقباض.','Stores and releases calcium for contraction.']
  ]},
  vessel:{fa:'ساختمان عمومی دیوارهٔ رگ',en:'General vessel-wall architecture',source:'20-1-structure-and-function-of-blood-vessels',rows:[
    ['lumen','لومن','Lumen','فضای عبور خون.','Space through which blood flows.'],
    ['intima','تونیکا اینتیما','Tunica intima','داخلی‌ترین پوشش رگ.','Innermost vessel lining.'],
    ['endothelium','اندوتلیوم','Endothelium','لایهٔ سلولی در تماس با خون.','Cell layer facing circulating blood.'],
    ['media','تونیکا مدیا','Tunica media','بخش میانی با عضلهٔ صاف و اجزای کشسان.','Middle layer containing smooth muscle and elastic components.'],
    ['smooth-muscle','عضلهٔ صاف عروقی','Vascular smooth muscle','تغییر قطر رگ و مقاومت جریان.','Adjusts vessel diameter and flow resistance.'],
    ['externa','ادونتیسیا','Tunica externa / adventitia','لایهٔ بیرونی همبند و نگهدارنده.','Outer supporting connective tissue.'],
    ['vasa','وازا وازوروم','Vasa vasorum','رگ‌های تغذیه‌کنندهٔ دیوارهٔ عروق بزرگ؛ در همهٔ رگ‌ها نیستند.','Supply larger vessel walls; not present in every vessel.'],
    ['nervi','اعصاب دیوارهٔ رگ','Nervi vasorum','تنظیم عصبی انقباض عضلهٔ صاف دیواره.','Neural regulation of wall smooth muscle.']
  ]},
  nerve:{fa:'ساختمان عمومی عصب محیطی',en:'General peripheral nerve architecture',source:'13-4-the-peripheral-nervous-system',rows:[
    ['epineurium','اپی‌نوریوم','Epineurium','پوشش همبند بیرونی عصب.','Outer connective wrapping of a nerve.'],
    ['fascicle','فاسیکل عصبی','Nerve fascicle','دسته‌ای از آکسون‌های عصبی.','Bundle of nerve axons.'],
    ['perineurium','پری‌نوریوم','Perineurium','غلاف محافظ دور هر فاسیکل.','Protective sheath surrounding a fascicle.'],
    ['endoneurium','اندونوریوم','Endoneurium','بافت همبند اطراف تار عصبی منفرد.','Connective tissue around individual nerve fibers.'],
    ['axon','آکسون','Axon','امتداد نورون برای هدایت پیام عصبی.','Neuronal extension conducting nerve impulses.'],
    ['vessels','عروق تغذیه‌کنندهٔ عصب','Nerve blood vessels','رساندن اکسیژن و مواد غذایی به بافت عصب.','Deliver oxygen and nutrients to nerve tissue.']
  ]}
};
export function tissueTemplate(record){
 const label=record.label.toLowerCase();let key;
 if(record.system==='skeletal'&&!/cartilage|tooth|teeth|molar|incisor|canine|sinus|cells of ethmoid|ossicle|incus|malleus|stapes/.test(label))key='bone';
 if(record.system==='muscular'&&!/tendon|fascia|aponeuros|retinacul|sheath|membrane|ligament|raphe|septum|burs|capsule/.test(label))key='muscle';
 if(record.system==='cardiovascular'&&/arter|aorta|vein|vena/.test(label)&&!/valve|leaflet|papillary|sinus/.test(label))key='vessel';
 if(record.system==='nervous'&&/nerve/.test(label)&&!/optic|olfactory|nucleus|nuclei|tract/.test(label))key='nerve';
 if(record.system==='skeletal'&&/tooth|teeth|molar|incisor|canine/.test(label))key='tooth';
 if(['skeletal','joints'].includes(record.system)&&/cartilage/.test(label))key='cartilage';
 if(['muscular','joints'].includes(record.system)&&/ligament|tendon|fascia|aponeuros|retinacul|septum/.test(label)&&!/sheath|burs/.test(label))key='connective';
 if(record.system==='lymphatic'&&/\bnodes?\b/.test(label))key='lymphnode';
 const t=templates[key];if(!t)return null;
 const noteFa='شرح عمومی این نوع بافت است؛ آرایش اختصاصی این ساختار و همهٔ انواع سلولی را پوشش نمی‌دهد. ریزاجزا مدل مستقل ندارند.';
 const noteEn='Shared tissue anatomy. This does not specify this structure’s individual arrangement or every cell type. Microcomponents have no separate meshes.';
 return {sources:[{title:(t.publisher||'OpenStax')+' · '+t.en,url:t.url||base+t.source}],tree:[{id:'tissue-'+key,fa:t.fa,en:t.en,noteFa,noteEn,directPartIds:[record.id],partIds:[record.id],labels:[],children:t.rows.map(([id,fa,en,noteFa,noteEn])=>({id:'tissue-'+id,fa,en,noteFa,noteEn,labels:[],directPartIds:[],partIds:[],children:[]}))}]};
}
export const tissueTemplateTopicCount=Object.values(templates).reduce((n,t)=>n+t.rows.length+1,0);
