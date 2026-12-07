const $ = id => document.getElementById(id);
const cards = $('cards');
const dialog = document.querySelector('dialog');
const art = $('art');
const stage = document.querySelector('.stage');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const canAnimate = () => Boolean(window.gsap) && !reduceMotion.matches;
const pageSize = 3;
const easer = 'power3.out';
let filtered = projects;
let page = 0;
let spread;
let introMotion;
let deckVisible = false;
let active;
let variant = 0;
let opener;
let tiltOrigin;
let closing = false;

function showPreview(card, project, index) {
  const img = card.querySelector('img');
  card.dataset.variant = index;
  img.src = project.imgs[index][0];
}

function fanCards({paused = false, replay = false} = {}) {
  spread?.kill();
  const items = [...cards.children];
  if ((!canAnimate() && !replay) || !items.length) return;
  const center = cards.clientWidth / 2;
  const offsets = items.map(card => center - card.offsetLeft - card.offsetWidth / 2);
  const timeline = spread = gsap.timeline({paused, defaults: {ease: easer}});
  gsap.set(items, {clearProps: 'transform,opacity'});
  items.forEach((card, i) => {
    const angle = (i - (items.length - 1) / 2) * 8;
    timeline.fromTo(card, {x: offsets[i] + angle, y: 14, rotation: angle, scale: .86},
      {x: offsets[i] * .48, y: -3, rotation: angle * 1.4, scale: .95, duration: .43}, .22);
    timeline.to(card, {x: 0, y: 0, rotation: 0, scale: 1, duration: .62}, .62 + i * .035);
  });
  timeline.fromTo(cards.querySelectorAll('.caption, small'), {opacity: 0, y: 7}, {opacity: 1, y: 0, duration: .28}, 1.02);
  const belvans = cards.querySelector('[data-id="belvans"]');
  if (belvans) {
    const cover = belvans.querySelector('.cover');
    const project = projects.find(p => p.id === 'belvans');
    gsap.set(cover, {clearProps: 'transform'});
    showPreview(belvans, project, 0);
    // The first course poster turns over once, as in the motion test.
    const preview = new Image();
    preview.src = project.imgs[1][0];
    timeline.to(cover, {rotationY: 90, duration: .23, ease: 'power2.in'}, 1.8)
      .call(() => showPreview(belvans, project, 1))
      .fromTo(cover, {rotationY: -90}, {rotationY: 0, duration: .34, immediateRender: false});
  }
}

function renderCards() {
  spread?.kill();
  cards.replaceChildren();
  for (const project of filtered.slice(page * pageSize, (page + 1) * pageSize)) {
    const card = document.createElement('button');
    card.className = 'card';
    card.dataset.id = project.id;
    card.innerHTML = '<span class="cover"><img alt=""></span><span class="caption"><strong></strong><span class="arrow diagonal" aria-hidden="true">→</span></span><small></small>';
    card.querySelector('strong').textContent = project.title;
    card.querySelector('small').textContent = project.label;
    card.setAttribute('aria-label', project.title + ', ' + project.imgs.length + ' artworks. Open collection');
    showPreview(card, project, 0);
    card.addEventListener('click', () => openCollection(project, card, Number(card.dataset.variant)));
    cards.append(card);
  }
  const pages = Math.ceil(filtered.length / pageSize);
  $('range').textContent = (page + 1) + ' / ' + pages;
  $('prev').disabled = page === 0;
  $('next').disabled = page + 1 >= pages;
  if (deckVisible) fanCards();
  window.ScrollTrigger?.refresh();
}

function turnPage(delta) {
  const next = page + delta;
  if (next < 0 || next * pageSize >= filtered.length) return;
  page = next;
  renderCards();
}
$('prev').onclick = () => turnPage(-1);
$('next').onclick = () => turnPage(1);

for (const category of ['All', 'Campaigns', 'Posters', 'Social graphics']) {
  const button = document.createElement('button');
  button.textContent = category;
  button.setAttribute('aria-pressed', String(category === 'All'));
  button.onclick = () => {
    for (const other of $('filters').children) other.setAttribute('aria-pressed', String(other === button));
    filtered = category === 'All' ? projects : projects.filter(p => p.category === category);
    page = 0;
    renderCards();
  };
  $('filters').append(button);
}

let touchStart;
cards.addEventListener('touchstart', event => { touchStart = event.touches[0]; }, {passive: true});
cards.addEventListener('touchend', event => {
  if (!touchStart) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) turnPage(dx < 0 ? 1 : -1);
}, {passive: true});

const pathway = [
  ['belvans', 'Graphic designer', 'Course announcements and corporate training campaigns.'],
  ['motlha', 'Independent brand study', 'A studio launch, a service reveal and a publishing campaign.'],
  ['peo', 'Independent brand study', 'Three posters about learning, teaching and play.'],
  ['tati', 'Independent brand study', 'Retail offers and everyday life told through social graphics.']
];
for (const [id, role, summary] of pathway) {
  const project = projects.find(p => p.id === id);
  const row = document.createElement('button');
  row.className = 'path-row';
  row.innerHTML = '<span class="path-label"></span><strong></strong><span class="path-desc"></span><span class="path-arrow" aria-hidden="true">→</span>';
  row.querySelector('.path-label').textContent = role;
  row.querySelector('strong').textContent = project.title;
  row.querySelector('.path-desc').textContent = summary;
  row.onclick = () => openCollection(project, row);
  $('experience').append(row);
}

function resetTilt() {
  tiltOrigin = null;
  art.style.transform = '';
}
function showArt() {
  const [src, title, alt] = active.imgs[variant];
  resetTilt();
  art.src = src;
  art.alt = alt;
  $('art-title').textContent = title;
  $('full').href = src;
  $('count').textContent = (variant + 1) + ' / ' + active.imgs.length;
  document.querySelector('.variants').hidden = active.imgs.length < 2;
}
function coverOffset(cover) {
  const from = cover.getBoundingClientRect();
  const to = stage.getBoundingClientRect();
  return {
    x: from.left + from.width / 2 - to.left - to.width / 2,
    y: from.top + from.height / 2 - to.top - to.height / 2,
    scale: from.height / Math.max(1, to.height)
  };
}
function openCollection(project, trigger, index = 0) {
  if (dialog.open) return;
  active = project;
  variant = index;
  opener = trigger;
  spread?.pause();
  $('ptitle').textContent = project.title;
  $('cat').textContent = project.label;
  $('desc').textContent = project.desc;
  $('fb').hidden = project.id !== 'belvans';
  showArt();
  document.body.style.overflow = 'hidden';
  dialog.showModal();
  dialog.scrollTop = 0;
  $('close').focus({preventScroll: true});
  if (!canAnimate()) return;
  const cover = trigger.querySelector('.cover');
  const start = cover ? coverOffset(cover) : {y: 32, scale: .86};
  if (cover) {
    const cardIndex = [...cards.children].indexOf(trigger);
    [...cards.children].forEach((card, i) => {
      card.style.setProperty('--push', (Math.sign(i - cardIndex) * 65) + 'px');
    });
    cards.classList.add('focused');
  }
  gsap.fromTo(stage, {...start, rotationY: -32}, {x: 0, y: 0, rotationY: 0, scale: 1, duration: .58, ease: easer, clearProps: 'transform'});
  gsap.fromTo('.notes, .dhead, figcaption', {opacity: 0, y: 9}, {opacity: 1, y: 0, delay: .15, duration: .35, overwrite: true, clearProps: 'transform,opacity'});
}
function closeCollection() {
  if (closing) return;
  if (!canAnimate()) { dialog.close(); return; }
  closing = true;
  const cover = opener?.querySelector('.cover');
  const target = cover ? coverOffset(cover) : {y: 16, scale: .94};
  gsap.to(stage, {...target, rotationY: 20, opacity: .2, duration: .32, overwrite: true, ease: 'power2.inOut'});
  gsap.to(dialog, {opacity: 0, delay: .12, duration: .21, onComplete: () => dialog.close()});
}
function changeArt(step) {
  if (closing || active.imgs.length < 2) return;
  variant = (variant + step + active.imgs.length) % active.imgs.length;
  showArt();
  if (canAnimate()) gsap.fromTo(art, {rotationY: step * -68, opacity: .5}, {rotationY: 0, opacity: 1, duration: .42, overwrite: true, ease: easer, clearProps: 'transform,opacity'});
}
$('back').onclick = () => changeArt(-1);
$('forward').onclick = () => changeArt(1);
$('close').onclick = closeCollection;
dialog.addEventListener('cancel', event => { event.preventDefault(); closeCollection(); });
dialog.addEventListener('close', () => {
  closing = false;
  cards.classList.remove('focused');
  if (deckVisible && canAnimate()) spread?.resume();
  document.body.style.overflow = '';
  if (window.gsap) {
    gsap.killTweensOf([stage, art, dialog]);
    gsap.set([stage, art, dialog], {clearProps: 'transform,opacity'});
  }
  opener?.focus({preventScroll: true});
});
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') changeArt(1);
  if (event.key === 'ArrowLeft') changeArt(-1);
});
$('reset').onclick = resetTilt;
stage.onpointerdown = event => {
  if (!canAnimate() || closing) return;
  tiltOrigin = [event.clientX, event.clientY];
  stage.setPointerCapture(event.pointerId);
};
stage.onpointermove = event => {
  if (!tiltOrigin) return;
  const clamp = n => Math.max(-28, Math.min(28, n));
  art.style.transform = 'rotateY(' + clamp((event.clientX - tiltOrigin[0]) * .23) + 'deg) rotateX(' + clamp((tiltOrigin[1] - event.clientY) * .18) + 'deg)';
};
stage.onpointerup = stage.onpointercancel = () => { tiltOrigin = null; };

const portrait = document.querySelector('.portrait img');
const heroReturn = 120;
let portraitReady = false;

function playIntro() {
  introMotion?.progress(1).kill();
  const smallScreen = matchMedia('(max-width: 700px)').matches;
  introMotion = gsap.timeline({defaults: {ease: easer}});
  introMotion.fromTo('.hero-word span',
    {opacity: 0, x: 24, y: 45, rotation: 5},
    {opacity: 1, x: 0, y: 0, rotation: 0, stagger: .11, duration: .85}, .12)
    .fromTo(portrait, {opacity: 0, yPercent: 55, x: 0, scale: 1, transformOrigin: '50% 22%'},
      {opacity: 1, yPercent: 0, duration: 1.55}, .32)
    .fromTo('.intro > :not(.role)', {opacity: 0, y: 28},
      {opacity: 1, y: 0, stagger: .16, duration: .6}, .72)
    .fromTo('aside li, aside a', {opacity: 0, x: 22}, {opacity: 1, x: 0, stagger: .2, duration: .6}, 1.21)
    .addLabel('pushIn', 1.6)
    .fromTo('.role', {opacity: 0, y: 18}, {opacity: 1, y: 0, duration: .42}, 'pushIn')
    .to(portrait, {scale: smallScreen ? 2.4 : 2.85, x: smallScreen ? -innerWidth * .055 : 0,
      yPercent: smallScreen ? 13 : 15, duration: .84, ease: 'power2.inOut'}, 'pushIn')
    .to(portrait, {scale: 1, x: 0, yPercent: 0, duration: .89, ease: 'power2.inOut'}, 'pushIn+=1.28');
}
function startIntroWhenVisible() {
  if (!portraitReady || !canAnimate() || scrollY > heroReturn) return;
  if (document.hidden) {
    document.addEventListener('visibilitychange', startIntroWhenVisible, {once: true});
    return;
  }
  if (!introMotion?.isActive()) playIntro();
}

renderCards();
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const word = document.querySelector('.hero-word');
  word.replaceChildren(...Array.from(word.textContent, char => {
    const span = document.createElement('span');
    span.textContent = char;
    return span;
  }));
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    ScrollTrigger.create({
      start: heroReturn, end: 'max',
      onEnter() { introMotion?.progress(1).pause(); },
      onLeaveBack: startIntroWhenVisible
    });
    // The hero stays behind the rising circular edge of the next scene.
    gsap.fromTo('.glow', {opacity: .12, scale: .72}, {opacity: 1, scale: 1.18, ease: 'none',
      scrollTrigger: {trigger: '.sequence', start: 'top top', end: () => '+=' + innerHeight * .33, scrub: true}});
    gsap.fromTo('.portrait', {opacity: .80}, {opacity: 1, ease: 'none',
      scrollTrigger: {trigger: '.sequence', start: 'top top', end: () => '+=' + innerHeight * .24, scrub: true}});
    gsap.fromTo('.work', {clipPath: 'circle(0% at 50% 12%)'}, {clipPath: 'circle(130% at 50% 12%)', ease: 'none',
      scrollTrigger: {trigger: '.work', start: 'top bottom', end: 'top 35%', scrub: true}});
    fanCards({paused: true});
    ScrollTrigger.create({trigger: cards, start: 'top 84%', onEnter() { deckVisible = true; fanCards(); },
      onEnterBack() { deckVisible = true; fanCards(); },
      onLeaveBack() { deckVisible = false; fanCards({paused: true}); }});
    gsap.to('.work-inner', {y: 32, opacity: .3, ease: 'none',
      scrollTrigger: {trigger: '.work', start: 'bottom 38%', end: 'bottom 7%', scrub: true}});
    gsap.from('.path-row', {opacity: 0, y: 18, stagger: .1, duration: .5, scrollTrigger: {trigger: '#experience', start: 'top 88%', once: true}});
    gsap.from('.contact-copy > *', {opacity: 0, y: 25, stagger: .13, duration: .65,
      scrollTrigger: {trigger: '#contact', start: 'top 85%', toggleActions: 'play none none reverse'}});
    return () => {
      deckVisible = false;
      introMotion?.progress(1).kill();
      spread?.kill();
      gsap.set(cards.querySelectorAll('button, .cover, .caption, small'), {clearProps: 'transform,opacity'});
    };
  });
  $('replay-intro').hidden = false;
  $('replay-cards').hidden = false;
  $('replay-intro').onclick = () => {
    window.scrollTo({top: 0, behavior: 'instant'});
    playIntro();
  };
  $('replay-cards').onclick = () => {
    $('work').scrollIntoView({behavior: 'instant'});
    ScrollTrigger.update();
    fanCards({replay: true});
  };
  // Start the sequence only after the portrait can be painted.
  portrait.decode().catch(() => {}).then(() => requestAnimationFrame(() => {
    portraitReady = true;
    ScrollTrigger.refresh();
    startIntroWhenVisible();
  }));
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    ScrollTrigger.refresh();
    if (scrollY <= heroReturn && canAnimate()) playIntro();
    else if (deckVisible) fanCards();
  });
  window.addEventListener('load', () => ScrollTrigger.refresh());
}
