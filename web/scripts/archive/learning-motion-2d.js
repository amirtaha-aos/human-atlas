// Original, qualitative teaching diagrams. Motion is not a patient simulation.
const NS='http://www.w3.org/2000/svg';
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colors={red:'#ec777c',blue:'#739bd7',gold:'#e1c891',green:'#afc9a5',tissue:'#9d6965',pale:'#d0b7a1',purple:'#bca6da'};
export const SCENES=['circulation','lung','gut','nephron','neuron','eye','metabolic','immune','joint','reproductive','skin'];
export function mountMotion(host,{scene,lang='fa',disease=null,altered=false}){
 const tr=(fa,en)=>lang==='fa'?fa:en, mode=altered?disease?.visual.mode:null,id='m'+Math.random().toString(36).slice(2),diseaseId=disease?.id||'';
 const labels=[],flows=[];let shapes='',pulse=[],moving=[],target=[290,220],detail='';
 const tag=(s)=>{shapes+=s;};
 const path=(d,color,width=5,extra='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
 const label=(x,y,fa,en)=>labels.push(`<text x="${x}" y="${y}" class="motion-label" text-anchor="middle" direction="${lang==='fa'?'rtl':'ltr'}">${safe(tr(fa,en))}</text>`);
 const flow=(d,color,n=7,speed=1,role='main')=>{const k=flows.length;flows.push({d,color,n,speed,role});tag(path(d,color,2,'opacity=".22"'));return k;};
 const organ=(d,color=colors.tissue,attrs='')=>tag(`<path d="${d}" fill="${color}" stroke="#dec5ac" stroke-width="2" ${attrs}/>`);
 const circle=(x,y,r,fill,attrs='')=>tag(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${attrs}/>`);
 if(scene==='circulation'){
  tag(path('M185 230 C95 230 90 340 190 355 L380 355 C470 340 465 230 320 230',colors.blue,17));
  tag(path('M320 230 C450 220 465 340 380 355',colors.red,17));
  tag(path('M190 205 C105 175 130 70 205 75 L340 75 C415 80 430 170 310 205',colors.blue,13));
  tag(path('M270 75 L340 75 C415 80 430 170 310 205',colors.red,13));
  organ('M250 177 C210 125 153 178 181 224 C203 260 238 279 259 298 C286 270 325 244 333 207 C347 154 285 136 250 177',colors.tissue,'data-beat="heart"');pulse.push('heart');
  tag(path('M252 180 L260 286','#523c39',4));tag(path('M193 212 L318 211','#523c39',3));
  for(const x of [220,286])tag(`<path d="M${x-8} 210 l8 10 8 -10" fill="none" stroke="#eddbc0" stroke-width="3" data-valve="${x}"/>`);
  flow('M365 355 C100 360 90 250 214 224 L214 195 C115 170 135 76 245 75',colors.blue,10,.7);
  flow('M245 75 C440 60 420 160 291 194 L291 229 C460 235 460 352 365 355',colors.red,10,.7);
  label(263,47,'مویرگ‌های ریه','Lung capillaries');label(273,389,'مویرگ‌های بدن','Body capillaries');label(150,290,'قلب راست','Right heart');label(345,290,'قلب چپ','Left heart');
  target=mode==='obstruction'||mode==='deposits'?[413,290]:[260,220];
  if(mode==='obstruction'||mode==='deposits') detail=path('M413 266 Q386 288 413 312','#cead70',12,'data-lesion');
  if(mode==='leak'||mode==='reflux')flow('M291 235 L291 190',colors.gold,4,.7,'leak');
 }else if(scene==='lung'){
  organ('M262 95 C215 62 160 101 143 173 C123 248 150 293 241 289 L263 175 Z','#aa7b79','data-breathe="left"');
  organ('M302 95 C355 62 404 102 421 173 C443 248 414 293 327 289 L302 175 Z','#aa7b79','data-breathe="right"');
  tag(path('M282 42 L282 158 M282 145 L214 214 M282 145 L350 214','#b9b3a0',21));
  tag(path('M282 42 L282 157 M282 145 L214 214 M282 145 L350 214','#343c39',11));
  flow('M282 42 L282 145 L215 220',colors.green,8,.55,'air');flow('M282 42 L282 145 L350 220',colors.green,8,.55,'air');
  for(const [x,y]of [[205,235],[227,239],[340,236],[363,239]])circle(x,y,18,'#c19b8e','stroke="#e2c2aa" stroke-width="2" data-alveolus');
  tag(path('M150 330 Q282 275 415 330','#d8b69a',7,'data-diaphragm'));
  flow('M174 252 Q205 283 242 249',colors.red,5,.55,'exchange');flow('M327 254 Q350 284 390 250',colors.blue,5,.55,'exchange');
  label(282,25,'راه هوایی','Airway');label(282,374,'دیافراگم','Diaphragm');label(105,252,'آلوئول','Alveolus');label(450,252,'مویرگ','Capillary');target=mode==='obstruction'?[282,120]:[350,242];
  if(mode==='obstruction')detail=path('M270 97 L270 139 M294 97 L294 139','#dc9774',9,'data-lesion');
 }else if(scene==='gut'){
  tag(path('M286 30 L286 140','#b58179',21));tag(path('M286 30 L286 135','#352c2b',10));
  organ('M285 120 C305 145 306 126 325 122 C381 113 389 190 356 217 C331 238 289 204 270 227 C261 240 249 218 265 200 C294 181 283 158 285 120','#bc8980','data-stomach');
  organ('M139 126 C166 90 232 100 272 132 L234 171 C209 183 159 178 137 160 Z','#97685a');
  circle(230,174,10,'#91a178');
  organ('M255 226 Q307 200 356 229 Q311 243 255 239 Z','#c8af83');
  tag(path('M220 177 L247 201 L267 225','#9cae7f',6));
  tag(path('M175 332 L175 264 Q175 248 198 248 L364 248 Q384 248 384 274 L384 328 Q384 349 353 349 L312 349 L312 387','#ac837b',18));
  tag(path('M266 225 C245 245 355 263 350 278 C342 296 215 275 216 291 C217 309 350 298 350 314 C350 332 232 320 220 332 L175 332','#d5aa8e',11));
  flow('M286 30 L286 135 C302 170 350 150 351 188 C340 221 279 190 266 225 C245 245 355 263 350 278 C342 296 215 275 216 291 C217 309 350 298 350 314 C350 332 232 320 220 332 L175 332 L175 264 Q175 248 198 248 L364 248 Q384 248 384 274 L384 328 Q384 349 353 349 L312 349 L312 387',colors.gold,12,.28,'food');
  flow('M287 293 C405 297 442 307 470 285',colors.green,5,.35,'absorption');
  label(320,49,'مری','Esophagus');label(390,164,'معده','Stomach');label(166,95,'کبد','Liver');label(381,232,'پانکراس','Pancreas');label(456,277,'جذب','Absorption');label(274,415,'روده‌ها','Intestines');
  const primary=disease?.organIds?.[0];target=primary==='liver'?[195,142]:primary==='gallbladder'?[230,174]:primary==='pancreas'?[305,230]:primary==='oesophagus'?[286,105]:primary==='stomach'?[337,181]:primary==='large-intestine'?[384,293]:[275,291];
  if(mode==='reflux')flow('M332 177 Q300 140 286 88',colors.red,5,.6,'leak');
 }else if(scene==='nephron'){
  circle(167,137,61,'#553f3d','stroke="#b4937c" stroke-width="5"');
  tag(path('M62 87 L134 112 C208 84 200 180 136 162 C108 117 195 108 189 148 C168 182 128 121 179 127 C211 118 235 92 256 91',colors.red,8));
  tag(path('M190 187 C231 179 240 217 211 224 C174 231 242 241 247 249 L247 329 Q247 360 282 350 L291 246 C299 204 353 220 345 253 C326 280 386 275 391 251 L414 250 L414 382',colors.gold,13));
  flow('M62 87 L134 112 C208 84 200 180 136 162 C108 117 195 108 189 148 C168 182 128 121 179 127 C211 118 235 92 256 91',colors.red,8,.5);
  flow('M170 174 L190 187 C231 179 240 217 211 224 C174 231 242 241 247 249 L247 329 Q247 360 282 350 L291 246 C299 204 353 220 345 253 C326 280 386 275 391 251 L414 250 L414 382',colors.gold,8,.35,'filtrate');
  flow('M267 298 C328 320 350 345 370 348',colors.blue,4,.4,'absorption');
  label(163,47,'گلومرول','Glomerulus');label(153,229,'صافی','Filtration');label(285,396,'توبول نفرون','Nephron tubule');label(466,370,'ادرار','Urine');label(380,328,'بازجذب','Reabsorption');target=diseaseId.includes('stone')?[414,289]:[167,137];
  if(mode==='leak')flow('M165 137 L175 184 L216 219',colors.purple,5,.6,'leak');
 }else if(scene==='neuron'){
  tag(path('M143 217 L89 165 L58 169 M90 166 L92 123 M140 214 L76 245 L48 286 M147 206 L146 117 L121 89 M147 117 L183 92 M152 223 L148 296 L114 318',colors.gold,5));
  organ('M117 189 Q154 167 181 199 Q207 215 182 241 Q153 266 125 236 Q109 217 117 189', '#9c8b6b','data-neuron');circle(154,215,15,'#d0bd98');
  tag(path('M183 217 L426 217','#d5b877',8));
  for(let i=0;i<5;i++)tag(`<rect x="${205+i*40}" y="202" width="30" height="30" rx="10" fill="#90a68d" opacity=".8" data-myelin="${i}"/>`);
  tag(path('M426 217 L445 184 M426 217 L446 220 M426 217 L445 256','#d5b877',6));
  organ('M481 169 Q510 215 481 265 L464 254 Q489 216 464 181 Z','#b59181');
  flow('M66 165 L143 217 L427 217 L446 220',colors.gold,5,.8,'signal');flow('M448 220 L480 220',colors.purple,5,.7,'synapse');
  label(142,354,'نورون فرستنده','Sending neuron');label(300,175,'آکسون و میلین','Axon & myelin');label(466,309,'سیناپس','Synapse');target=diseaseId.includes('sclerosis')?[305,217]:[155,217];
  if(/stroke|ischemi/.test(diseaseId)){tag(path('M84 62 L488 62',colors.red,12));flow('M84 62 L488 62',colors.red,7,.4);target=[300,62];}
 }else if(scene==='eye'){
  circle(295,213,140,'#3c4037','stroke="#d3bc9e" stroke-width="10"');
  tag(path('M354 88 A140 140 0 0 1 354 337','#c78b79',10,'data-retina'));
  organ('M171 125 C116 164 116 263 171 301 C151 251 151 171 171 125','#6d99984d');
  tag(`<ellipse cx="196" cy="213" rx="25" ry="65" fill="#d6cba969" stroke="#e7d6b6" stroke-width="3" data-lens/>`);
  tag(path('M168 135 L168 186 M168 240 L168 291','#a99e69',10));
  tag(path('M431 216 L517 245','#b89477',20,'data-optic'));
  const focus=/myopia/.test(diseaseId)&&altered?355:/hyperopia/.test(diseaseId)&&altered?465:428;
  for(const y of [167,213,259])flow(`M40 ${y} L148 ${y} L196 ${y} L${focus} 213`,colors.gold,5,.7,'light');
  flow('M432 218 L514 244',colors.purple,5,.7,'signal');
  label(82,129,'نور','Light');label(197,310,'عدسی','Lens');label(372,378,'شبکیه','Retina');label(476,285,'عصب بینایی','Optic nerve');
  target=/cataract/.test(diseaseId)?[196,213]:/glaucoma|optic/.test(diseaseId)?[430,215]:/cornea|kerat/.test(diseaseId)?[148,213]:[413,213];
  if(/cataract/.test(diseaseId))detail=`<ellipse cx="196" cy="213" rx="24" ry="63" fill="#e8e3c9" data-lesion/>`;
 }else if(scene==='metabolic'){
  organ('M212 91 Q252 35 339 87 Q382 120 329 133 Q275 109 224 141 Q196 129 212 91','#b1937a','data-gland');
  circle(153,278,63,'#8a6d51','stroke="#cfb49c" stroke-width="2"');circle(423,278,64,'#6d8d7b','stroke="#b8d1b5" stroke-width="3"');circle(429,282,19,'#b3c6a0');
  flow('M277 127 C223 181 145 163 153 242',colors.purple,6,.5,'hormone');flow('M304 127 C361 171 429 160 423 240',colors.purple,6,.5,'hormone');flow('M170 298 C241 342 328 342 406 297',colors.gold,7,.45,'glucose');
  tag(path('M128 213 C124 151 200 108 226 113','#829991',2,'stroke-dasharray="5 6"'));
  label(288,38,disease?disease.visual.targetFa:'پانکراس و سلول بتا',disease?disease.visual.targetEn:'Pancreas / beta cell');
  label(153,372,'بافت تنظیم‌کننده','Regulatory tissue');label(423,372,'سلول هدف و گیرنده','Target cell / receptor');label(285,281,'پیام هورمونی','Hormonal signal');target=mode==='weakness'||mode==='loss'?[282,99]:[422,278];
 }else if(scene==='immune'){
  circle(183,210,76,'#668d7d','stroke="#b1cbb6" stroke-width="3" data-phagocyte');circle(173,212,25,'#adc3a4');
  circle(422,210,64,'#9d87ab','stroke="#d2bde0" stroke-width="3"');circle(423,214,22,'#d9c3dd');
  for(let i=0;i<7;i++){let x=65+i*58,y=77+Math.sin(i)*18;circle(x,y,7,'#c99b74','data-microbe');}
  flow('M94 78 Q120 132 178 205',colors.gold,5,.28,'microbe');flow('M251 211 L358 211',colors.green,7,.4,'signal');flow('M425 148 C426 95 338 91 313 77',colors.purple,6,.5,'antibody');
  label(182,326,'دفاع ذاتی / فاگوسیت','Innate defense / phagocyte');label(420,326,'پاسخ اختصاصی','Adaptive response');label(280,390,'برهم‌کنش سلولی؛ مقیاس شماتیک','Cell interaction · schematic scale');target=[182,210];
 }else if(scene==='joint'){
  organ('M243 30 L301 30 L305 163 C340 189 329 222 296 222 L247 222 C216 218 208 185 241 164 Z','#cbbb9c');
  organ('M246 240 C218 235 211 268 243 288 L244 391 L305 391 L302 286 C333 268 331 239 299 240 Z','#cbbb9c','data-joint');
  tag(path('M236 215 Q270 230 312 215','#9ebeb8',12,'data-cartilage'));tag(path('M236 245 Q270 232 313 245','#9ebeb8',12,'data-cartilage'));
  tag(path('M218 166 C186 204 196 267 221 286 M321 166 C351 207 350 265 326 287','#a98a73',6));
  flow('M207 234 Q272 203 334 234 Q270 270 207 234',colors.blue,7,.35,'joint-fluid');
  label(271,420,'استخوان و غضروف','Bone & cartilage');label(421,223,'فضای مفصل','Joint space');label(135,217,'کپسول','Capsule');target=[275,230];
 }else if(scene==='reproductive'){
  tag(path('M184 297 C114 200 141 75 264 112 C353 134 337 190 296 214 L296 364','#c7ad8a',13));
  tag(path('M383 297 C438 184 409 88 307 110','#c7ad8a',13));
  tag(`<ellipse cx="184" cy="314" rx="43" ry="61" fill="#aa8278" stroke="#d1b39a" stroke-width="3"/><ellipse cx="383" cy="314" rx="43" ry="61" fill="#aa8278" stroke="#d1b39a" stroke-width="3"/>`);
  organ('M271 195 Q299 179 322 197 L320 232 Q294 249 269 232 Z','#8f9d80');
  flow('M184 326 L184 297 C114 200 141 75 264 112 C353 134 337 190 296 214 L296 364',colors.gold,10,.35,'sperm');
  label(184,405,'بیضه','Testis');label(282,66,'مجرای انتقال','Transport duct');label(352,222,'پروستات','Prostate');target=/prostat/.test(diseaseId)?[294,214]:[183,310];
 }else if(scene==='skin'){
  tag(`<path d="M65 142 Q100 127 135 142 T205 142 T275 142 T345 142 T415 142 T485 142 L485 186 L65 186 Z" fill="#b79a7a" stroke="#e0c4a7" stroke-width="3" data-barrier/><rect x="65" y="187" width="420" height="117" fill="#956d65" opacity=".8"/><rect x="65" y="305" width="420" height="56" fill="#b69a67" opacity=".6"/>`);
  for(let i=0;i<11;i++)tag(path(`M${82+i*38} 146 L${82+i*38} 183`,'#e1c7a6',2));
  flow('M65 284 C150 220 224 328 305 277 C355 221 416 281 485 260',colors.red,9,.5);
  flow('M132 157 L132 88',colors.blue,4,.25,'water');
  label(285,108,'اپیدرم / سد سطحی','Epidermis / surface barrier');label(285,240,'درم','Dermis');label(285,396,'بافت زیرپوستی','Subcutaneous tissue');target=[275,164];
 }
 const overlay=altered?`<g data-overlay><circle cx="${target[0]}" cy="${target[1]}" r="49" fill="#f2918030" stroke="#ef9c87" stroke-width="1.5" stroke-dasharray="5 5"/><path d="M${target[0]+30} ${target[1]+35} L${target[0]+57} ${target[1]+57}" fill="none" stroke="#ef9c87"/><circle cx="${target[0]}" cy="${target[1]}" r="${mode==='obstruction'?18:7}" fill="${mode==='deposits'?'#dfc280':'#eaa087'}" opacity=".8" data-focus/>${detail}</g>`:'';
 host.innerHTML=`<svg viewBox="0 0 560 440" role="img" aria-label="${safe(tr('نمای آموزشی متحرک','Animated teaching diagram'))}"><defs><pattern id="${id}-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#91a18e" stroke-width=".5" opacity=".11"/></pattern></defs><rect width="560" height="440" fill="url(#${id}-grid)"/>${shapes}${overlay}<g class="motion-labels">${labels.join('')}</g><g data-particles></g></svg>`;
 const svg=host.querySelector('svg'),pool=svg.querySelector('[data-particles]');
 const tracks=flows.map((f,i)=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',f.d);p.setAttribute('fill','none');p.setAttribute('stroke','none');pool.append(p);const length=p.getTotalLength();const dots=Array.from({length:f.n},(_,j)=>{const c=document.createElementNS(NS,'circle');c.setAttribute('r',f.role==='food'?4:3);c.setAttribute('fill',f.color);c.setAttribute('stroke',f.color);c.setAttribute('stroke-width','1.2');pool.append(c);return c;});return {...f,p,length,dots};});
 function update(time,phase){
  const strength=altered?Math.min(1,Math.max(0,phase/3)):0;
  for(const f of tracks){let rate=f.speed;
   if(strength&&['obstruction','weakness','stiffness','loss','deposits'].includes(mode))rate*=1-strength*.68;
   if(strength&&mode==='overactivity')rate*=1+strength*.9;
   if(strength&&mode==='irregular')rate*=.3+Math.abs(Math.sin(time*1.7))*.95;
   for(let i=0;i<f.dots.length;i++){let pos=(time*.09*rate+i/f.dots.length)%1;
    if(strength&&mode==='obstruction'&&f.role!=='leak')pos=Math.min(pos,.48+(1-strength)*.52);
    if(f.role==='leak'&&!strength){f.dots[i].setAttribute('opacity','0');continue;}
    const v=f.p.getPointAtLength(pos*f.length);f.dots[i].setAttribute('cx',v.x);f.dots[i].setAttribute('cy',v.y);
    f.dots[i].setAttribute('opacity',strength&&['loss','weakness'].includes(mode)&&i%3===0?Math.max(.12,1-strength):1);
   }
  }
  const beat=1+.025*Math.sin(time*(mode==='irregular'&&strength?5+Math.sin(time)*2:4))*(mode==='weakness'?1-strength*.8:1);
  svg.querySelectorAll('[data-beat]').forEach(e=>e.setAttribute('transform',`translate(255 215) scale(${beat}) translate(-255 -215)`));
  svg.querySelectorAll('[data-breathe]').forEach(e=>e.setAttribute('transform',`translate(282 180) scale(${1+.025*Math.sin(time*1.8)*(mode==='stiffness'?1-strength*.8:1)}) translate(-282 -180)`));
  const joint=svg.querySelector('[data-joint]');if(joint)joint.setAttribute('transform',`rotate(${Math.sin(time*.8)*4*(1-strength*.75)} 276 242)`);
  const overlay=svg.querySelector('[data-overlay]');if(overlay)overlay.setAttribute('opacity',strength);
  svg.querySelectorAll('[data-myelin]').forEach((el,i)=>el.setAttribute('opacity',altered&&/sclerosis/.test(diseaseId)&&i%2===0?1-strength*.85:.8));
  svg.querySelectorAll('[data-cartilage]').forEach(el=>el.setAttribute('stroke-width',altered&&['loss','stiffness'].includes(mode)?12-strength*8:12));
  svg.querySelectorAll('[data-lesion]').forEach(el=>el.setAttribute('opacity',strength*.85));
  const focus=svg.querySelector('[data-focus]');if(focus&&['inflammation','infection','overactivity'].includes(mode))focus.setAttribute('r',9+strength*(8+Math.sin(time*1.8)*3));
 }
 update(0,altered?1:0);return{update,destroy(){host.replaceChildren();}};
}
