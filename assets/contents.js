const header = document.querySelector('.site-header');
if (header) {
  const setHeaderHeight = () => {
    document.documentElement.style.setProperty('--site-header-height', `${header.getBoundingClientRect().height}px`);
  };
  setHeaderHeight();
  new ResizeObserver(setHeaderHeight).observe(header);
}

const contents = document.querySelector('.contents ul');
const entries = Array.from(contents.querySelectorAll('a'), link => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
}));
let activeLink;
let scheduled = false;

function updateContents() {
  scheduled = false;
  const position = parseFloat(getComputedStyle(entries[0].section).scrollMarginTop) + 4;
  let current = entries[0];
  for (const entry of entries) {
    if (entry.section.getBoundingClientRect().top > position) break;
    current = entry;
  }
  const page = document.documentElement;
  if (window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 2) {
    current = entries.at(-1);
  }
  if (current.link === activeLink) return;

  activeLink?.removeAttribute('aria-current');
  activeLink = current.link;
  activeLink.setAttribute('aria-current', 'location');

  const viewport = contents.getBoundingClientRect();
  const item = activeLink.getBoundingClientRect();
  if (item.left < viewport.left) contents.scrollLeft += item.left - viewport.left - 3;
  if (item.right > viewport.right) contents.scrollLeft += item.right - viewport.right + 3;
  if (item.top < viewport.top) contents.scrollTop += item.top - viewport.top - 3;
  if (item.bottom > viewport.bottom) contents.scrollTop += item.bottom - viewport.bottom + 3;
}

function scheduleUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateContents);
}

window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('resize', scheduleUpdate);
window.addEventListener('hashchange', scheduleUpdate);
document.fonts.ready.then(scheduleUpdate);
updateContents();
