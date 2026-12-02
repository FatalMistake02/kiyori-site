document.getElementById('year').textContent = new Date().getFullYear();
window.renderCatalog();

// Keep ordinary HTML pages as the fallback. Enhance local navigation in place
// so the wordmark never depends on page-unload timing or browser cache events.
const pages = window.kiyoriPages;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let animation;
let copy;
let hiddenWordmark;

function clearAnimation() {
  animation?.cancel();
  copy?.remove();
  if (hiddenWordmark) hiddenWordmark.style.visibility = '';
  animation = copy = hiddenWordmark = null;
}

function pageKey(url) {
  if (url.protocol === 'file:' && url.hash.startsWith('#page=')) {
    return decodeURIComponent(url.hash.slice(6));
  }
  return decodeURIComponent(url.pathname.split('/').pop()) || 'index.html';
}

function navigate(key, push = true) {
  const next = pages?.[key];
  if (!next) return;
  clearAnimation();
  const source = document.querySelector('[data-moving-wordmark]');
  const sourceRect = source.getBoundingClientRect();
  const sourceStyle = getComputedStyle(source);
  const fontSize = sourceStyle.fontSize;
  const lineHeight = sourceStyle.lineHeight;
  const fontFamily = sourceStyle.fontFamily;
  const wasHome = document.body.classList.contains('home-page');

  document.querySelector('.header').outerHTML = next.header;
  document.querySelector('main').outerHTML = next.main;
  document.body.className = next.bodyClass;
  document.title = next.title;
  window.renderCatalog();
  if (push) {
    const destination = location.protocol === 'file:' ? `#page=${key}` : key;
    history.pushState({kiyoriPage: key}, '', destination);
  }
  window.scrollTo({top: 0, left: 0, behavior: 'instant'});

  if (wasHome === (key === 'index.html') || reducedMotion.matches) return;
  const target = document.querySelector('[data-moving-wordmark]');
  const targetRect = target.getBoundingClientRect();
  const targetStyle = getComputedStyle(target);
  copy = document.createElement('span');
  copy.textContent = 'kiyori';
  copy.setAttribute('aria-hidden', 'true');
  copy.className = 'moving-wordmark-copy';
  Object.assign(copy.style, {
    left: `${sourceRect.left}px`, top: `${sourceRect.top}px`,
    fontFamily, fontSize, lineHeight, color: targetStyle.color
  });
  document.body.append(copy);
  hiddenWordmark = target;
  target.style.visibility = 'hidden';
  const scale = parseFloat(targetStyle.fontSize) / parseFloat(fontSize);
  // Hero and header have different line heights. Align the actual text baseline,
  // accounting for the extra leading above and below the letters in each box.
  const leadingOffset = (parseFloat(targetStyle.lineHeight) - parseFloat(lineHeight) * scale) / 2;
  const translateX = targetRect.left - sourceRect.left;
  const translateY = targetRect.top - sourceRect.top + leadingOffset;
  animation = copy.animate([
    {transform: 'translate(0, 0) scale(1)'},
    {transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`}
  ], {duration: 280, easing: 'cubic-bezier(0, 0, .2, 1)', fill: 'forwards'});
  const currentAnimation = animation;
  currentAnimation.finished.then(() => {
    if (animation === currentAnimation) clearAnimation();
  }).catch(() => {});
}

if (pages && history.pushState) {
  const initialKey = pageKey(new URL(location.href));
  if (location.protocol === 'file:' && location.hash.startsWith('#page=') && pages[initialKey]) {
    navigate(initialKey, false);
    clearAnimation();
  }
  history.replaceState({kiyoriPage: pageKey(new URL(location.href))}, '', location.href);
  document.addEventListener('click', async event => {
    const link = event.target.closest('a');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
    const url = new URL(link.href);
    const current = new URL(location.href);
    const key = pageKey(url);
    if (url.protocol !== current.protocol || url.host !== current.host ||
        url.pathname.slice(0, url.pathname.lastIndexOf('/')) !== current.pathname.slice(0, current.pathname.lastIndexOf('/')) ||
        url.hash || url.search || !pages[key]) return;
    event.preventDefault();
    await document.fonts.ready;
    if (key !== pageKey(new URL(location.href))) navigate(key);
  });
  window.addEventListener('popstate', () => navigate(pageKey(new URL(location.href)), false));
}

