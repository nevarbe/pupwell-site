'use strict';
// Keep explicit store badges platform-independent, including on Android.
const playStore = document.querySelector('#download .play-store');
if (playStore && (navigator.userAgentData?.platform === 'Android' || /\bAndroid\b/i.test(navigator.userAgent))) {
  for (const link of document.querySelectorAll('.nav-download, .product-copy .inline-link')) {
    link.href = playStore.href;
  }
  document.querySelector('.nav-download use')?.setAttribute('href', '#google-play');
}

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const images = [...document.querySelectorAll('.motion-image')];
const visible = new Set();
const loadedMotion = new Map();
function preload(url) {
  if (!loadedMotion.has(url)) loadedMotion.set(url, new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => { loadedMotion.delete(url); resolve(false); };
    image.src = url;
  }));
  return loadedMotion.get(url);
}
async function updateMotion(image) {
  const shouldPlay = visible.has(image) && !document.hidden && !reduced.matches;
  if (!shouldPlay) { image.src = image.dataset.still; return; }
  const loaded = await preload(image.dataset.motion);
  if (loaded && visible.has(image) && !document.hidden && !reduced.matches) image.src = image.dataset.motion;
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      isIntersecting ? visible.add(target) : visible.delete(target);
      updateMotion(target);
    }
  }, { rootMargin: '80px' });
  images.forEach(image => observer.observe(image));
} else {
  images.forEach(image => { visible.add(image); updateMotion(image); });
}
const syncMotion = () => images.forEach(updateMotion);
reduced.addEventListener('change', syncMotion);
document.addEventListener('visibilitychange', syncMotion);

const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(tab, focus = false) {
  tabs.forEach(item => {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(item.getAttribute('aria-controls'));
    panel.hidden = !selected;
    panel.classList.toggle('panel-enter', selected);
  });
  if (focus) tab.focus();
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    let next;
    const step = document.dir === 'rtl' ? -1 : 1;
    if (event.key === 'ArrowRight') next = (index + step + tabs.length) % tabs.length;
    if (event.key === 'ArrowLeft') next = (index - step + tabs.length) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next !== undefined) { event.preventDefault(); selectTab(tabs[next], true); }
  });
});

const feedback = document.querySelector('.demo-feedback');
const initialFeedback = feedback.textContent;
document.querySelectorAll('.demo-goal').forEach(button => button.addEventListener('click', () => {
  const checked = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(checked));
  button.querySelector('.goal-check').textContent = checked ? '✓' : '';
  const count = document.querySelectorAll('.demo-goal[aria-pressed="true"]').length;
  document.querySelector('[data-goal-count]').textContent = count + ' / 3';
  feedback.textContent = count === 3 ? feedback.dataset.all : count ? feedback.dataset.one : initialFeedback;
}));

const mascot = document.querySelector('.hero-mascot');
let greetingTimer;
mascot.addEventListener('click', () => {
  clearTimeout(greetingTimer);
  mascot.classList.remove('greet');
  const reply = mascot.querySelector('.hello-reply');
  reply.textContent = reply.dataset.greeting;
  requestAnimationFrame(() => requestAnimationFrame(() => mascot.classList.add('greet')));
  greetingTimer = setTimeout(() => mascot.classList.remove('greet'), 3100);
});

document.querySelectorAll('[data-year]').forEach(node => node.textContent = String(new Date().getFullYear()));
if ('IntersectionObserver' in window && !reduced.matches) {
  const reveal = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) { target.classList.add('in-view'); reveal.unobserve(target); }
  }), { threshold: .1 });
  document.querySelectorAll('.reveal').forEach(node => reveal.observe(node));
}

