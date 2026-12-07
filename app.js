const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width:700px)');
const width = () => phone.matches ? 1 : 3;
let opener;
let list = projects, page = 0, current, variant = 0;
const cards = $('cards'), dialog = document.querySelector('dialog');
const word = document.querySelector('.hero-word');
word.replaceChildren(...[...word.textContent].map((c,i) => {
  const s = document.createElement('span'); s.textContent=c; s.style.setProperty('--delay',i*35+'ms'); return s;
}));
function buildCards(animate = false) {
  cards.replaceChildren();
  const start=page*width(), subset=list.slice(start,start+width());
  subset.forEach(p => {
    const card=document.createElement('button');
    card.className='card';
    card.innerHTML='<span class="cover"><img loading="lazy" alt=""></span><span class="caption"><strong></strong><span aria-hidden="true">↗</span></span><small></small>';
    card.querySelector('img').src='art/c'+projects.indexOf(p)+'.webp';
    card.querySelector('strong').textContent=p.title;
    card.querySelector('small').textContent=p.category+' / '+p.imgs.length+(p.imgs.length===1?' artwork':' artworks');
    card.onclick=()=>openProject(p,card); cards.append(card);
  });
  $('range').textContent=(page+1)+' / '+Math.ceil(list.length/width());
  $('prev').disabled=page===0; $('next').disabled=start+width()>=list.length;
  if(animate) fan();
}
function fan() {
  if(reduced.matches)return;
  const items=[...cards.children], center=cards.getBoundingClientRect().x+cards.clientWidth/2;
  for(const [i,el] of items.entries()){
    const r=el.getBoundingClientRect(), x=center-r.x-r.width/2;
    el.animate([{transform:'translateX('+x+'px) translateY(20px) scale(.7) rotate('+((i-1)*6)+'deg) rotateY(28deg)',opacity:.6},{transform:'none',opacity:1}],{duration:760,delay:i*75,fill:'backwards',easing:'cubic-bezier(.18,.82,.24,1)'});
  }
}
function turn(step){const next=Math.max(0,Math.min(Math.ceil(list.length/width())-1,page+step));if(next!==page){page=next;buildCards(true)}}
$('prev').onclick=()=>turn(-1); $('next').onclick=()=>turn(1);
for(const cat of ['All','Campaigns','Posters','Social graphics']){
  const b=document.createElement('button'); b.textContent=cat;b.setAttribute('aria-pressed',cat==='All');
  b.onclick=()=>{for(const s of $('filters').children)s.setAttribute('aria-pressed',s===b);list=cat==='All'?projects:projects.filter(p=>p.category===cat);page=0;buildCards(true)};
  $('filters').append(b);
}
phone.addEventListener('change',()=>{page=0;buildCards()});
let touch;
cards.addEventListener('touchstart',e=>{touch=e.touches[0]}, {passive:true});
cards.addEventListener('touchend',e=>{if(!touch)return;const t=e.changedTouches[0],dx=t.clientX-touch.clientX;if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(t.clientY-touch.clientY))turn(dx<0?1:-1);touch=null},{passive:true});
function showArt(){
  const [src,alt]=current.imgs[variant];$('art').src=src;$('art').alt=alt;$('full').href=src;
  $('count').textContent=(variant+1)+' / '+current.imgs.length;
  document.querySelector('.variants').hidden=current.imgs.length<2;
  resetTilt();
}
function openProject(p,trigger){
  opener=trigger;
  current=p;variant=0;$('ptitle').textContent=p.title;$('cat').textContent=p.category.toUpperCase();$('desc').textContent=p.desc;$('fb').hidden=p!==projects[1];
  showArt();dialog.showModal();document.body.style.overflow='hidden';$('close').focus();
  if(!reduced.matches)dialog.animate([{opacity:0,transform:'perspective(1000px) rotateY(-9deg) scale(.88)'},{opacity:1,transform:'none'}],{duration:350,easing:'ease-out'});
}
function changeArt(step){variant=(variant+step+current.imgs.length)%current.imgs.length;showArt();if(!reduced.matches)$('art').animate([{opacity:.3,transform:'rotateY(-52deg)'},{opacity:1,transform:'none'}],{duration:350})}
$('back').onclick=()=>changeArt(-1);$('forward').onclick=()=>changeArt(1);$('case').onclick=()=>openProject(projects[1],$('case'));$('close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{document.body.style.overflow='';opener?.focus({preventScroll:true})});
dialog.addEventListener('keydown',e=>{if(e.key==='ArrowRight')changeArt(1);if(e.key==='ArrowLeft')changeArt(-1)});
const stage=document.querySelector('.stage');let origin;
function resetTilt(){origin=null;$('art').style.transform='none'}
$('reset').onclick=resetTilt;
stage.onpointerdown=e=>{if(reduced.matches)return;origin=[e.clientX,e.clientY];stage.setPointerCapture(e.pointerId)};
stage.onpointermove=e=>{if(!origin)return;const clamp=n=>Math.max(-28,Math.min(28,n));$('art').style.transform='rotateY('+clamp((e.clientX-origin[0])*.23)+'deg) rotateX('+clamp((origin[1]-e.clientY)*.18)+'deg)'};
stage.onpointerup=stage.onpointercancel=()=>{origin=null};
buildCards();
const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;observer.unobserve(entry.target);if(reduced.matches)continue;if(entry.target===cards){fan();continue}if(entry.target.classList.contains('work-inner'))entry.target.animate([{clipPath:'circle(4% at 50% 0%)'},{clipPath:'circle(155% at 50% 0%)'}],{duration:650,easing:'ease-out'});else entry.target.animate([{opacity:0,transform:'translateY(28px)'},{opacity:1,transform:'none'}],{duration:550})}},{threshold:.08});
for(const el of [cards,document.querySelector('.work-inner'),$('about'),$('contact')])observer.observe(el);
