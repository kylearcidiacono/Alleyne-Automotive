const nav = document.querySelector('.nav');
const btn = document.querySelector('.menu-btn');
const menu = document.getElementById('menu');

function setMenu(open) {
  menu.classList.toggle('open', open);
  nav.classList.toggle('menu-open', open);
  btn.setAttribute('aria-expanded', open);
}
btn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
document.documentElement.classList.add('menu-ready');
menu.addEventListener('click', e => {
  if (e.target.tagName === 'A') setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    btn.focus();
  }
});

if (!nav.classList.contains('solid')) {
  const sentinel = document.createElement('div');
  sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:48px;pointer-events:none';
  document.body.prepend(sentinel);
  new IntersectionObserver(([e]) => nav.classList.toggle('scrolled', !e.isIntersecting)).observe(sentinel);
}

const videos = document.querySelectorAll('video');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const visibleVideos = new WeakSet();
const startedVideos = new WeakSet();

function playPreview(video) {
  if (reducedMotion.matches || !visibleVideos.has(video) || startedVideos.has(video)) return;
  if (video.closest('.tab-view') && !video.classList.contains('on')) return;
  startedVideos.add(video);
  video.play().catch(() => {});
}

if (videos.length) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) {
        visibleVideos.add(target);
        playPreview(target);
      } else {
        visibleVideos.delete(target);
        target.pause();
      }
    });
  }, { threshold: .12 });

  videos.forEach(video => {
    video.removeAttribute('autoplay');
    video.pause();
    // Keep decorative motion brief now that there is no manual playback control.
    video.addEventListener('playing', () => window.setTimeout(() => video.pause(), 4800), { once: true });
    observer.observe(video);
  });

  reducedMotion.addEventListener('change', () => {
    videos.forEach(video => reducedMotion.matches ? video.pause() : playPreview(video));
  });
}

const tabItems = [...document.querySelectorAll('.tab-item')];
const tabImgs = [...document.querySelectorAll('.tab-view video')];
const setTab = i => {
  tabItems.forEach((el, n) => el.classList.toggle('on', n === i));
  tabImgs.forEach((el, n) => {
    el.classList.toggle('on', n === i);
    if (n === i) playPreview(el);
    else el.pause();
  });
};
tabItems.forEach((el, i) => {
  el.addEventListener('mouseenter', () => setTab(i));
  el.addEventListener('focus', () => setTab(i));
});

const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));
