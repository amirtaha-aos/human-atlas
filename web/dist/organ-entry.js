// Dedicated viewers remain children of the body atlas and retain one URL contract.
const route = new URLSearchParams(location.search);
if (route.get('organ') === 'eye' && route.get('view') !== 'reference') {
  try {
    const response = await fetch('./eye-view.html?v=20261028d');
    if (!response.ok) throw new Error('Eye view unavailable');
    const view = new DOMParser().parseFromString(await response.text(), 'text/html');
    for (const name of ['body.css', 'organ.css', 'atlas-controls.css']) document.querySelector(`link[href^="${name}"]`)?.remove();
    const style = document.createElement('link'); style.rel = 'stylesheet'; style.href = './eye.css?v=20261028d'; document.head.append(style);
    document.body.replaceWith(document.importNode(view.body, true));
    await import('./eye.js?v=20261028d');
  } catch (error) {
    console.error(error);
    const target = document.querySelector('#eyeLoading, #loading');
    if(target) target.innerHTML = '<a href="organ.html?organ=eye&view=reference">مدل چشم در بدن / Eye in body atlas ↗</a>';
  }
} else if (route.get('organ') === 'brain') {
  try {
    const response = await fetch('./brain-view.html?v=20261122f');
    if (!response.ok) throw new Error('Brain view unavailable');
    const view = new DOMParser().parseFromString(await response.text(), 'text/html');
    document.querySelector('link[href^="body.css"]')?.remove();
    const style = document.createElement('link'); style.rel = 'stylesheet'; style.href = './brain.css?v=20261122f'; document.head.append(style);
    document.body.replaceWith(document.importNode(view.body, true));
    await import('./app.js?v=20261122f');
  } catch (error) {
    console.error(error);
    const fa = localStorage.getItem('neuro-lang') !== 'en';
    document.querySelector('#loading').innerHTML = `<b>${fa?'بارگذاری مغز کامل نشد':'The brain could not be loaded'}</b><a href="./">${fa?'بازگشت به کل بدن':'Back to whole body'}</a><button onclick="location.reload()">${fa?'تلاش دوباره':'Retry'}</button>`;
  }
} else {
  await import('./body.js?v=20261028d');
}

const learningLink=document.querySelector(".learn-link");
if(learningLink&&route.get("organ"))learningLink.href="learn.html?organ="+encodeURIComponent(route.get("organ"));
