export function readLanguage() {
  return localStorage.getItem('neuro-lang') === 'en' ? 'en' : 'fa';
}

// Localize non-text UI as well as the visible copy, including screen-reader labels.
export function localizeChrome(lang, view) {
  const brain = view === 'brain', organ = view === 'organ';
  const labels = {
    '.brand': ['اطلس بدن انسان', 'Human Atlas'],
    '#search': ['جست‌وجوی آناتومی به فارسی یا انگلیسی', 'Search anatomy in English or Persian'],
    '#category': [brain?'گروه ساختار':'دستگاه آناتومیک', brain?'Structure category':'Anatomical system'],
    '#side': [brain?'نیمکره':'سمت آناتومیک', brain?'Hemisphere':'Anatomical side'],
    '.workspace': [brain?'نمای سه‌بعدی مغز':organ?'نمای سه‌بعدی عضو':'نمای سه‌بعدی بدن', brain?'3D brain viewer':organ?'3D organ viewer':'3D body viewer'],
    '#atlasBreadcrumb': ['مسیر عضو', 'Organ breadcrumb'],
    '#regions': ['ناحیه‌های بدن', 'Body regions'],
    '#home': ['نمای کامل', 'Fit complete view'],
    '#zoomIn': ['بزرگ‌نمایی', 'Zoom in'],
    '#zoomOut': ['کوچک‌نمایی', 'Zoom out'],
    '#spin': ['چرخش خودکار', 'Auto rotate'],
    '#screenshot': ['ذخیرهٔ تصویر', 'Save image'],
    '#explode': ['میزان تفکیک اجزا', 'Exploded view amount'],
    '#opacity': [brain?'شفافیت قشر':organ?'شفافیت پوستهٔ عضو':'شفافیت لایه‌های سطحی', brain?'Cortex opacity':organ?'Organ surface opacity':'Surface opacity'],
    '#closeAbout': ['بستن', 'Close'],
    '#language': [lang==='fa'?'تغییر زبان به انگلیسی':'تغییر زبان به فارسی', lang==='en'?'Switch to Persian':'Switch to English'],
    '[data-view="front"]': ['نمای قدامی', 'Anterior view'],
    '[data-view="back"]': ['نمای خلفی', 'Posterior view'],
    '[data-view="left"]': ['نمای چپِ فرد', 'Subject’s left view'],
    '[data-view="right"]': ['نمای راستِ فرد', 'Subject’s right view'],
    '[data-view="top"]': ['نمای فوقانی', 'Superior view']
  };
  for (const [selector, pair] of Object.entries(labels)) {
    const element = document.querySelector(selector);
    if (!element) continue;
    const text = pair[lang === 'fa' ? 0 : 1];
    element.setAttribute('aria-label', text);
    if (element.tagName === 'BUTTON') element.title = text;
  }
  // A pointer may stay over the canvas while the language changes.
  const tooltip = document.querySelector('#tooltip');
  if (tooltip) tooltip.hidden = true;
}
