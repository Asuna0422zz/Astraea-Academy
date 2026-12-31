(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const box = $('#viewer');
  if (typeof box.showModal !== 'function') return;
  const plates = $$('.plate').map((link, index) => {
    const thumb = $('img', link);
    return {
      link, index, card: link.closest('li'),
      title: $('.location', link).textContent, desc: $('.detail', link.parentElement).textContent,
      alt: thumb.alt, url: link.getAttribute('href'), small: thumb.getAttribute('src')
    };
  });
  const num = n => String(n).padStart(2, '0');
  const wrap = (n, length) => (n + length) % length;
  const hero = $('#panorama'), full = $('#photo'), loading = $('#loading');
  const lowMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let coverIndex = 0, group = plates, viewed = 0, active = plates;
  let heroVersion = 0, viewVersion = 0, lastFocus;

  function dissolve(element) {
    if (!lowMotion.matches && element.animate) {
      element.animate([{opacity: .68}, {opacity: 1}], {duration: 260, easing:'ease-out'});
    }
  }
  function showCover(index) {
    const request = ++heroVersion;
    coverIndex = wrap(index, plates.length);
    const card = plates[coverIndex];
    const asset = new Image();
    const update = () => {
      if (request !== heroVersion) return;
      hero.removeAttribute('srcset');
      hero.alt = card.alt;
      hero.src = asset.src;
      hero.style.objectPosition = card.index === 0 ? '' : '50% 40%';
      $('#slide-no').textContent = num(card.index + 1);
      $('#current-location').textContent = card.title;
      dissolve(hero);
    };
    asset.onload = update;
    asset.onerror = () => {
      asset.onerror = () => {
        if (request === heroVersion) $('#current-location').textContent = '加载失败，请换一幅';
      };
      asset.src = card.small;
    };
    asset.src = card.url;
  }
  function showPhoto(index) {
    viewed = wrap(index, active.length);
    const card = active[viewed], request = ++viewVersion;
    $('#photo-title').textContent = card.title;
    $('#photo-caption').textContent = card.desc;
    $('#photo-position').textContent = num(viewed + 1) + ' / ' + num(active.length);
    $('#source').href = card.url;
    full.alt = card.alt;
    full.src = card.small;
    loading.textContent = '';
    const asset = new Image();
    const wait = setTimeout(() => {
      if (request === viewVersion) loading.textContent = '正在载入大图…';
    }, 420);
    asset.onload = () => {
      clearTimeout(wait);
      if (request !== viewVersion || !box.open) return;
      full.src = asset.src;
      loading.textContent = '';
    };
    asset.onerror = () => {
      clearTimeout(wait);
      if (request === viewVersion) loading.textContent = '大图加载失败，当前显示预览图';
    };
    asset.src = card.url;
  }
  function openViewer(card, list, target) {
    active = list;
    lastFocus = target;
    box.showModal();
    showPhoto(active.indexOf(card));
  }
  const coverButtons = $('.reel');
  const stepHero = by => showCover(coverIndex + by);
  const stepPhoto = by => showPhoto(viewed + by);
  function controls(container, step) {
    $('.prev', container).addEventListener('click', () => step(-1));
    $('.next', container).addEventListener('click', () => step(1));
    container.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        step(e.key === 'ArrowRight' ? 1 : -1);
      }
    });
  }
  controls(coverButtons, stepHero);
  controls(box, stepPhoto);
  $('.expand').addEventListener('click', e => openViewer(plates[coverIndex], plates, e.currentTarget));
  $('.close').addEventListener('click', () => box.close());
  box.addEventListener('close', () => {
    ++viewVersion;
    full.removeAttribute('src');
    loading.textContent = '';
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({preventScroll:true});
  });
  for (const card of plates) {
    card.link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      openViewer(card, group, card.link);
    });
  }
  function swipe(element, step) {
    let point;
    element.addEventListener('touchstart', event => {
      point = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    element.addEventListener('touchcancel', () => { point = null; });
    element.addEventListener('touchend', event => {
      if (!point || event.touches.length || (window.visualViewport?.scale || 1) > 1.05) return;
      const x = event.changedTouches[0].clientX - point.clientX;
      const y = event.changedTouches[0].clientY - point.clientY;
      if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.6) step(x < 0 ? 1 : -1);
      point = null;
    }, {passive:true});
  }
  swipe($('.sky'), stepHero);
  swipe($('.viewer-image'), stepPhoto);
  const filters = $$('.filters button');
  for (const button of filters) {
    button.addEventListener('click', () => {
      const area = button.dataset.collection;
      for (const item of filters) item.setAttribute('aria-pressed', String(item === button));
      group = plates.filter(({card}) => {
        const include = area === 'all' || card.dataset.set === area;
        card.hidden = !include;
        return include;
      });
      $('#filter-info').textContent = (area === 'all' ? '全部' : button.textContent) + '，共 ' + group.length + ' 幅画面';
    });
  }
  document.documentElement.classList.add('enhanced');
})();
