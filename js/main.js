const $ = (id) => document.getElementById(id);
const pad2 = (n) => String(n).padStart(2, '0');

/** Create an element with properties and children. Text is never parsed as HTML. */
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

let categories = [];
let works = [];
let visible = []; // works in the current filter; Prev / Next move through this list
let filter = 'all';
let current = 0;
let opener = null; // card that opened the lightbox

const menu = $('menu');
const lightbox = $('lightbox');

/* ---------- Menu ---------- */

/** Highlight the section on screen and, inside Works, the active filter. */
function markCurrent() {
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const section = atEnd ? 'contact'
    : ['contact', 'work', 'about'].find((id) => $(id).getBoundingClientRect().top < innerHeight / 4) ?? 'top';
  for (const link of menu.querySelectorAll('nav a')) {
    const on = link.closest('.menu-sub')
      ? section === 'work' && link.dataset.filter === filter
      : link.hash === `#${section}`;
    if (on) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}

$('menu-open').addEventListener('click', () => {
  markCurrent();
  menu.showModal();
  $('menu-open').setAttribute('aria-expanded', 'true');
});
menu.addEventListener('close', () => {
  $('menu-open').setAttribute('aria-expanded', 'false');
  $('menu-open').focus({ preventScroll: true }); // Safari doesn't focus buttons on click
});
menu.addEventListener('click', (e) => {
  const link = e.target.closest('a');
  if (link?.dataset.filter) setFilter(link.dataset.filter);
  // The panel fills the dialog, so a click on the dialog itself is on the backdrop.
  if (link || e.target === menu || e.target.closest('[data-close]')) menu.close();
});

/* ---------- Filters and grid ---------- */

function setFilter(id) {
  filter = id;
  visible = id === 'all' ? works : works.filter((w) => w.category === id);
  $('count').textContent = `${pad2(visible.length)} ${visible.length === 1 ? 'piece' : 'pieces'}`;
  for (const button of $('filters').children) {
    if (!button.disabled) button.setAttribute('aria-pressed', String(button.dataset.filter === id));
  }
  $('grid').replaceChildren(...visible.map(renderCard));
}

function renderCard(work, index) {
  const { src, width, height, position } = work.image;
  const img = el('img', { loading: 'lazy', decoding: 'async', width, height, alt: `${work.project}: ${work.piece}` });
  img.style.objectPosition = position ?? '';
  img.style.backgroundColor = work.palette?.[0] ?? '';
  img.src = src;
  const card = el('button', { type: 'button', className: 'card' },
    img,
    el('span', { className: 'card-text' },
      el('span', { className: 'card-title', textContent: work.project }),
      el('span', { className: 'card-piece', textContent: work.piece }),
      el('span', { className: 'card-code', textContent: work.code })));
  card.setAttribute('aria-haspopup', 'dialog');
  card.addEventListener('click', () => openLightbox(index, card));
  return card;
}

function renderTile(category) {
  const label = el('span', { className: 'cond tile-label', textContent: category.tileLabel ?? category.label });
  const tile = el('button', { type: 'button', className: 'tile' });
  if (category.comingSoon) {
    tile.disabled = true;
    tile.classList.add('tile-soon');
    tile.innerHTML = '<svg class="tile-shape" viewBox="0 0 140 132" aria-hidden="true"><path d="M0 70a70 70 0 0 1 140 0Z M0 132a70 70 0 0 1 140 0Z"/></svg>';
    label.append(el('small', { textContent: 'Coming soon' }));
  } else {
    const img = el('img', { alt: '', loading: 'lazy', decoding: 'async' });
    img.style.objectPosition = category.tilePosition ?? '';
    img.src = category.tileImage;
    tile.append(img);
    tile.addEventListener('click', () => {
      setFilter(category.id);
      $('works-grid').scrollIntoView();
    });
  }
  tile.append(label);
  return tile;
}

const countIn = (id) => (id === 'all' ? works : works.filter((w) => w.category === id)).length;

function renderFilter({ id, label, filterLabel, comingSoon }) {
  const button = el('button', { type: 'button', disabled: Boolean(comingSoon) },
    `${filterLabel ?? label} `,
    el('span', { textContent: comingSoon ? '(soon)' : pad2(countIn(id)) }));
  button.dataset.filter = id;
  button.addEventListener('click', () => setFilter(id));
  return button;
}

function renderMenuLink({ id, label, comingSoon }) {
  if (comingSoon) {
    return el('li', {}, el('span', { className: 'soon' }, label, el('small', { textContent: 'Soon' })));
  }
  const link = el('a', { href: '#works-grid' }, label, el('small', { textContent: pad2(countIn(id)) }));
  link.dataset.filter = id;
  return el('li', {}, link);
}

/* ---------- Lightbox ---------- */

/** Privacy-enhanced embed URL for YouTube and Vimeo, or null for any other site. */
function embedUrl(url) {
  const youtube = url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);
  if (youtube) return `https://www.youtube-nocookie.com/embed/${youtube[1]}`;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}?dnt=1`;
  return null;
}

function showWork(index) {
  current = (index + visible.length) % visible.length;
  const work = visible[current];
  const title = `${work.project}: ${work.piece}`;
  const embed = work.video ? embedUrl(work.video) : null;

  $('lb-stage').replaceChildren(embed
    ? el('iframe', { src: embed, title, allow: 'fullscreen; picture-in-picture; encrypted-media' })
    : el('img', { src: work.image.src, width: work.image.width, height: work.image.height, alt: title }));

  // Instagram and other sites that can't be embedded privately get a link instead.
  const reel = $('lb-reel');
  reel.hidden = !work.video || Boolean(embed);
  if (!reel.hidden) reel.href = work.video;

  $('lb-code').textContent = work.code;
  $('lb-counter').textContent = `${pad2(current + 1)} / ${pad2(visible.length)}`;
  $('lb-kicker').textContent = `${work.projectNo} · ${work.discipline}`;
  $('lb-title').textContent = work.project;
  $('lb-brief').textContent = work.brief;
  $('lb-piece').textContent = work.piece;
  $('lb-category').textContent = categories.find((c) => c.id === work.category)?.label ?? '';
  $('lb-context').textContent = work.context;

  const palette = work.palette ?? [];
  $('lb-palette-block').hidden = palette.length === 0;
  $('lb-palette').replaceChildren(...palette.map((hex) => {
    const swatch = el('i');
    swatch.style.background = hex;
    return el('li', {}, swatch, el('span', { textContent: hex }));
  }));
  $('lb-scroll').scrollTop = 0;
}

function openLightbox(index, card) {
  opener = card;
  showWork(index);
  lightbox.showModal();
  $('lb-scroll').scrollTop = 0;
}

$('lb-prev').addEventListener('click', () => showWork(current - 1));
$('lb-next').addEventListener('click', () => showWork(current + 1));
lightbox.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) lightbox.close();
});
lightbox.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key === 'ArrowLeft') showWork(current - 1);
  else if (e.key === 'ArrowRight') showWork(current + 1);
  else return;
  e.preventDefault();
});
lightbox.addEventListener('close', () => {
  $('lb-stage').replaceChildren(); // stops any video
  opener?.focus();
});

/* ---------- Giant WORKS ---------- */

// Device fonts differ in width (Arial Black is about 10% wider than Helvetica), so scale the word to fit.
function fitGiant() {
  const giant = $('giant');
  giant.style.fontSize = '';
  const size = parseFloat(getComputedStyle(giant).fontSize);
  giant.style.fontSize = `${(size * giant.clientWidth) / giant.firstElementChild.offsetWidth}px`;
}
fitGiant();
addEventListener('resize', fitGiant);

/* ---------- Start ---------- */

try {
  const response = await fetch('data/works.json');
  if (!response.ok) throw new Error(`works.json: HTTP ${response.status}`);
  ({ categories, works } = await response.json());
  $('tiles').replaceChildren(...categories.map(renderTile));
  $('filters').replaceChildren(...[{ id: 'all', label: 'All' }, ...categories].map(renderFilter));
  $('menu-sub').replaceChildren(...categories.map(renderMenuLink));
  setFilter('all');
} catch (error) {
  console.error(error);
  $('grid').replaceChildren(el('p', { textContent: 'The works could not be loaded. Please refresh the page, or see them on Behance.' }));
}
