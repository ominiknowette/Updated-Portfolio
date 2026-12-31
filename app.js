import {projects,graphics,workPage,casePage,graphicPage,experiencePage,toolboxPage,offClockPage,contactPage,assetSize} from './content.js?v=20261231icons';
import {icon} from './icons.js?v=20261231icons';
const A = '/assets/';
const chapters = [
  {path:'/',name:'Cover',number:'00',deck:'An introduction'},
  {path:'/contents',name:'Contents',number:'01',deck:'Find your way around'},
  {path:'/about',name:'About',number:'02',deck:'A little about me'},
  {path:'/work',name:'Selected Works',number:'03',deck:'Projects and the stories behind them'},
  {path:'/graphic-design',name:'Graphic Design',number:'04',deck:'A folder of things I made'},
  {path:'/experience',name:'Experience & Education',number:'05',deck:'Where I have worked and learned'},
  {path:'/toolbox',name:'Toolbox',number:'06',deck:'The tools I use'},
  {path:'/off-the-clock',name:'Off the Clock',number:'07',deck:'Football, anime and the rest'},
  {path:'/contact',name:'Contact',number:'08',deck:'Let us make something'},
];

const app = document.getElementById('app');
if('scrollRestoration' in history)history.scrollRestoration='manual';
let currentPath = normalize(location.pathname);
let turning = false;
let turnPhase = 'idle';
let queuedNavigation = null;
const scrollMemory = new Map();
const forceReduced=new URLSearchParams(location.search).get('motion')==='reduce';
document.documentElement.classList.toggle('force-reduced',forceReduced);
let folderOpen=false,folderNeat=false,viewerIndex=-1,viewerMode='art',returnFocus=null;
let viewerScrollSnapshot=null;
let mapFocusSlug=null;
let revealObserver=null;
let suppressScrollPersistence=false;
let scrollPersistTimer=0;
let idlePrefetchHandle=0;
let idlePrefetchUsesTimeout=false;
let mapDrawFrame=0;

function normalize(path){const normalized=path === '/' ? '/' : path.replace(/\/+$/,'');return normalized==='/work/smart-leads'?'/work':normalized}
function chapter(path){return chapters.find(c=>c.path===path)}
function projectFor(path){return projects.find(p=>path===`/work/${p.slug}`)}
function routeTurn(from,to){
  if(to==='/')return 'close';
  if(from==='/'&&to==='/contents')return 'open';
  if(from==='/work'&&projectFor(to))return 'forward';
  if(projectFor(from)&&to==='/work')return 'back';
  const fromProject=projectFor(from),toProject=projectFor(to);
  if(fromProject&&toProject)return projects.indexOf(toProject)<projects.indexOf(fromProject)?'back':'forward';
  const fromIndex=chapters.findIndex(item=>item.path===from),toIndex=chapters.findIndex(item=>item.path===to);
  const fromOrder=fromProject?chapters.findIndex(item=>item.path==='/work'):fromIndex;
  const toOrder=toProject?chapters.findIndex(item=>item.path==='/work'):toIndex;
  if(to==='/work'&&fromProject)return 'back';
  if(from==='/work'&&toProject)return 'forward';
  if(fromOrder<0||toOrder<0)return 'forward';
  return toOrder<fromOrder?'back':'forward';
}
function resolvedTurn(from,to,requested){return requested==='direct'||!requested?routeTurn(from,to):requested}
function markedScroller(root=app){
  const elements=[...(root?.querySelectorAll?.('[data-scroll-container]')||[])];
  if(root?.matches?.('[data-scroll-container]'))elements.unshift(root);
  return elements.find(el=>/^(auto|scroll|overlay)$/.test(getComputedStyle(el).overflowY)&&el.scrollHeight>el.clientHeight+1)||elements[0]||null;
}
function captureScrollPosition(root=app){
  const container=markedScroller(root);
  return {windowY:window.scrollY,containerY:container?.scrollTop??0,containerId:container?.id||null,containerKey:container?.dataset.scrollContainer||null};
}
function restoreScrollPosition(snapshot,root=app){
  const value=snapshot||{windowY:0,containerY:0};
  window.scrollTo(0,Math.max(0,Number(value.windowY)||0));
  let container=null;
  if(value.containerId)container=root?.querySelector?.(`#${CSS.escape(value.containerId)}`)||null;
  if(!container&&value.containerKey)container=root?.querySelector?.(`[data-scroll-container="${CSS.escape(value.containerKey)}"]`)||null;
  container ||= markedScroller(root);
  if(container)container.scrollTop=Math.max(0,Number(value.containerY)||0);
}
function topScrollPosition(root=app){
  window.scrollTo(0,0);
  root?.querySelectorAll?.('[data-scroll-container]').forEach(container=>{container.scrollTop=0});
  if(root?.matches?.('[data-scroll-container]'))root.scrollTop=0;
}
function historyScrollState(){return {...(history.state||{}),path:currentPath,scrollPosition:captureScrollPosition(app)}}
function persistScrollPosition(){
  if(suppressScrollPersistence||turning)return;
  // Keep the in-session return point current without mutating browser history
  // while the user is scrolling. Navigation and pagehide save exact positions.
  scrollMemory.set(currentPath,captureScrollPosition(app));
}
function scheduleScrollPersistence(){
  if(suppressScrollPersistence||turning||scrollPersistTimer)return;
  // History state only needs a recent checkpoint while scrolling; replacing
  // it every animation frame forced synchronous work during mobile momentum.
  scrollPersistTimer=setTimeout(()=>{scrollPersistTimer=0;persistScrollPosition()},180);
}
function routeLink(path,label,mode='',klass=''){
  return `<a href="${path}" data-route="${path}"${mode?` data-turn="${mode}"`:''}${klass?` class="${klass}"`:''}>${label}</a>`;
}
function utility(c){
  if(c.path==='/')return `<header class="utility utility-cover"><a href="/" data-route="/" class="wordmark">By David</a><span>An ongoing personal publication.</span>${routeLink('/contents','Contents '+icon('book'),'direct','utility-link')}</header>`;
  return `<header class="utility"><a href="/" data-route="/" class="wordmark">By David</a><span class="chapter-indicator">${c.number} / ${c.name}</span><nav aria-label="Publication controls">${routeLink('/contents','Contents '+icon('book'),'direct','utility-link')}${routeLink('/','Close the publication '+icon('close'),'close','utility-link')}</nav></header>`;
}
function pageNav(c){
  if(c.path==='/')return '';
  const index=chapters.findIndex(x=>x.path===c.path);
  const prev=chapters[index-1],next=chapters[index+1];
  return `<nav class="page-nav" aria-label="Chapter navigation">${prev?routeLink(prev.path,icon('back')+`<span>Previous <strong>${prev.name}</strong></span>`,'back','previous'):''}</nav>`;
}
function furniture(c){return `<div class="sheet-folio"><span>BY DAVID</span><span>${c.number}</span></div>`}
function cover(){
  return `<div class="cover-layout"><div class="cover-intro"><div class="cover-copy"><p class="eyebrow">A little introduction, before we get into everything</p><h1 tabindex="-1">Hello,<br>I'm <em>David.</em></h1><p class="lead">I make websites, mobile experiences and graphics with a little personality. Come in, have a look around.</p></div><div class="cover-actions">${routeLink('/contents','Open the edition '+icon('arrow'),'open','button button-ink')}${routeLink('/work','Explore my work '+icon('external'),'direct','under-link')}</div></div><div class="cover-photo-group"><img class="cover-person" src="${A}cover-cutout.webp" width="900" height="1200" fetchpriority="high" alt="David in a blue sweatshirt giving a thumbs-up"><svg class="cover-doodle cover-doodle-desktop" viewBox="0 0 380 110" aria-hidden="true"><path d="M3 10C86 0 181 16 320 52M297 38l27 15-26 13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><svg class="cover-doodle cover-doodle-mobile" viewBox="0 0 110 60" preserveAspectRatio="none" aria-hidden="true"><path d="M3 3C40 4 55 46 96 50M84 39l13 11-14 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="cover-caption">David Okafor<span>That’s me.</span></div></div><div class="cover-bottom"><span>WEB / MOBILE / GRAPHIC DESIGN</span><span>OPEN AT ANY CHAPTER</span></div>${routeLink('/contents','<span>Open the edition</span><i></i>','open','corner-turn corner-open')}</div>`;
}
function contents(){
  const rows=chapters.slice(2).map(c=>`<li><span>${c.number}</span>${routeLink(c.path,`<strong>${c.name}</strong><small>${c.deck}</small>`,'direct')}<span class="contents-arrow">${icon('external')}</span></li>`).join('');
  return `<div class="chapter-body contents-body"><div class="chapter-kicker"><span>01 / THE INDEX</span><span>YOU CAN START ANYWHERE</span></div><h1 tabindex="-1">Make yourself<br><em>at home.</em></h1><p class="contents-deck">This edition is a little of what I make and a little of who I am. Pick a chapter, or keep turning.</p><ol class="contents-list">${rows}</ol><div class="contents-side"><img src="${A}outdoor-portrait.webp" ${assetSize('outdoor-portrait.webp')} alt="David outdoors in a cap and blue patterned shirt"><span>A note from the margins: there is no required reading order.</span></div><div class="contents-extra"><a href="/assets/david-okafor-cv-public.pdf" download>Download my CV ${icon('download')}</a><a href="mailto:okaforo253@gmail.com">Email me ${icon('external')}</a></div></div>`;
}
function about(){
  return `<div class="chapter-body about-body"><div class="chapter-kicker"><span>02 / ABOUT</span><span>HELLO AGAIN / I'M GLAD YOU'RE HERE</span></div><div class="about-grid"><div class="about-portrait"><img src="${A}about-cutout.webp" width="674" height="1200" fetchpriority="high" alt="David standing in a dark outfit"></div><div class="about-writing"><h1 tabindex="-1">A work<br>in <em>progress.</em></h1><div class="about-copy"><p>I'm Onyekachukwu David Okafor, a Computer Science student at the University of Port Harcourt, originally from Delta State, Nigeria.</p><p>I find myself somewhere between frontend development, mobile applications, full-stack engineering and design. I enjoy exploring how things work, bringing ideas to life and figuring out how different pieces of technology fit together.</p><p>I'm currently a Mobile App Developer Intern at Bincom ICT Solutions, working across live web and mobile applications, backend and data systems, authentication, and deployments. Alongside maintaining existing codebases and fixing production issues, I collaborate with other developers and help guide mobile development trainees through practical sessions. It has given me a better sense of what it means to build and keep software running for real people, beyond just writing code.</p><p>I'm still figuring things out, learning new things and finding my way through technology. I don't have everything figured out, and I think that's part of the fun.</p><p>This is a little record of what I've made, what I'm learning and where I'm headed.</p></div><div class="about-facts"><span>Mobile, web & visual design<br>B.Sc. Computer Science in progress, 2023–2027</span></div></div></div><aside class="about-sticker"><img src="${A}outdoor-portrait.webp" ${assetSize('outdoor-portrait.webp')} alt="David outdoors in a cap and blue patterned shirt"></aside></div>`;
}
function buildPage(path){
  const project=projectFor(path);
  const c=chapter(path)||(project?{path,name:project.name,number:project.number,deck:project.kind}:{path,name:'Page not found',number:'?',deck:''});
  const section=document.createElement('section');section.className='chapter-page';section.dataset.path=path;
  const content=path==='/'?cover():path==='/contents'?contents():path==='/about'?about():path==='/work'?workPage():project?casePage(project):path==='/graphic-design'?graphicPage():path==='/experience'?experiencePage():path==='/toolbox'?toolboxPage():path==='/off-the-clock'?offClockPage():path==='/contact'?contactPage():`<div class="chapter-body"><h1 tabindex="-1">Page not found.</h1><p><a href="/contents" data-route="/contents">Go to Contents</a></p></div>`;
  const isChapter=!!chapter(path),index=chapters.findIndex(x=>x.path===path);
  const followingProject=project?projects[projects.indexOf(project)+1]:null;
  const next=followingProject
    ?{path:`/work/${followingProject.slug}`,name:followingProject.name}
    :project?chapter('/graphic-design'):chapters[index+1];
  const cornerLabel=followingProject?'Next project':'Next chapter';
  section.innerHTML=`${utility(c)}<main class="sheet ${path==='/'?'sheet-cover':`sheet-${c.number}`}" id="main">${content}${path==='/'?'':furniture(c)}${isChapter?pageNav(c):''}${next&&path!=='/'?routeLink(next.path,`<span>${cornerLabel}: ${next.name}</span><i></i>`,'forward','corner-turn corner-next'):''}</main>`;
  return section;
}
const ICON_PREFETCH = ['html5','css','javascript','typescript','react','nextdotjs','vite','nodedotjs','express','mongodb','tailwindcss','supabase','git','github','docker','apachecordova','email','whatsapp','linkedin'].map(name=>`${A}icon-${name}.svg`);
const POSTER_PREFETCH = graphics.map(g=>`${A}${g.file}`);
const PROJECT_PREFETCH = projects.filter(p=>p.image).map(p=>`${A}${p.image}`);
const CHAPTER_PREFETCH = {
  '/': [`${A}outdoor-portrait.webp`, `${A}about-cutout.webp`, ...ICON_PREFETCH],
  '/contents': [`${A}about-cutout.webp`, `${A}auto-job-serve-landing.webp`, `${A}boi-dashboard.jpg`, ...ICON_PREFETCH],
  '/about': [`${A}auto-job-serve-landing.webp`, `${A}boi-dashboard.jpg`, `${A}south-side-home.jpg`, ...ICON_PREFETCH],
  '/work': [...PROJECT_PREFETCH, ...POSTER_PREFETCH],
  '/graphic-design': [...POSTER_PREFETCH, `${A}avatar-afterhours.webp`, `${A}manchester-city-crest.webp`],
  '/experience': [...ICON_PREFETCH, `${A}avatar-afterhours.webp`],
  '/toolbox': [...ICON_PREFETCH, `${A}avatar-afterhours.webp`, `${A}manchester-city-crest.webp`, `${A}sticker-luffy.webp`, `${A}sticker-naruto.webp`, `${A}sticker-manga.webp`],
  '/off-the-clock': [`${A}avatar-afterhours.webp`, `${A}manchester-city-crest.webp`, `${A}sticker-luffy.webp`, `${A}sticker-naruto.webp`, `${A}sticker-manga.webp`, `${A}icon-email.svg`, `${A}icon-whatsapp.svg`, `${A}icon-github.svg`, `${A}icon-linkedin.svg`],
  '/contact': [`${A}icon-email.svg`, `${A}icon-whatsapp.svg`, `${A}icon-github.svg`, `${A}icon-linkedin.svg`]
};
async function prepareDestination(page, destinationY=0){
  const candidates=destinationY>0
    ?[...page.querySelectorAll('img')]
    :[...page.querySelectorAll('img:not([loading="lazy"])')];
  if(!candidates.length)return;
  if(destinationY>0)candidates.forEach(image=>{image.loading='eager'});
  await Promise.race([
    Promise.allSettled(candidates.map(image=>image.complete?image.decode?.().catch(()=>{}):(image.decode?image.decode().catch(()=>{}):new Promise(resolve=>{image.addEventListener('load',resolve,{once:true});image.addEventListener('error',resolve,{once:true})})))),
    new Promise(resolve=>setTimeout(resolve,180))
  ]);
}
const PRELOADED_ASSETS = new Set();
function prefetchAssets(urls){
  for(const url of urls){
    if(!url || PRELOADED_ASSETS.has(url)) continue;
    PRELOADED_ASSETS.add(url);
    const img = new Image();
    img.decoding='async';img.fetchPriority='low';
    img.src = url;
  }
}
function scheduleIdlePrefetch(path){
  if(idlePrefetchHandle){idlePrefetchUsesTimeout?clearTimeout(idlePrefetchHandle):cancelIdleCallback(idlePrefetchHandle);idlePrefetchHandle=0}
  const schedule = window.requestIdleCallback || (cb => setTimeout(cb, 600));
  idlePrefetchUsesTimeout=!window.requestIdleCallback;
  idlePrefetchHandle=schedule(()=>{
    idlePrefetchHandle=0;
    if(normalize(location.pathname)!==path)return;
    const list = [...(CHAPTER_PREFETCH[path] || [])];
    const idx = chapters.findIndex(c => c.path === path);
    if(idx !== -1){
      const next = chapters[idx + 1]?.path;
      if(next && CHAPTER_PREFETCH[next]) list.push(...CHAPTER_PREFETCH[next]);
      const prev = chapters[idx - 1]?.path;
      if(prev && CHAPTER_PREFETCH[prev]) list.push(...CHAPTER_PREFETCH[prev]);
    }
    prefetchAssets(list);
  },{timeout:1600});
}

function clearTemporaryTurnStyles(page){
  for(const property of ['position','left','right','top','bottom','width','height','zIndex','transform','transformOrigin','transformStyle','backfaceVisibility','transition','filter','pointerEvents'])page.style[property]='';
}

async function animateDomTurn(outgoing,incoming,mode,destinationPosition,outgoingPosition){
  if(incoming.parentElement)incoming.remove();
  clearTemporaryTurnStyles(outgoing);
  clearTemporaryTurnStyles(incoming);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || forceReduced;
  if(reduced){
    app.replaceChildren(incoming);
    restoreScrollPosition(destinationPosition,incoming);
    return;
  }

  const backwards = mode === 'back' || mode === 'close';
  const isCover = mode === 'open' || mode === 'close';
  const duration = innerWidth < 700 ? (isCover ? 880 : 760) : (isCover ? 980 : 860);
  const easing = 'cubic-bezier(0.42, 0, 0.25, 1)';

  const sheet = outgoing.querySelector('.sheet') || outgoing;
  const sheetRect = sheet.getBoundingClientRect();
  const spineX = innerWidth > 1464 ? Math.max(0, Math.round(sheetRect.left)) : 0;
  const sheetWidth = sheetRect.width || innerWidth;

  const scrollY = Math.max(0, Number(outgoingPosition?.windowY) || 0);
  const destY = Math.max(0, Number(destinationPosition?.windowY) || 0);

  const stage = document.createElement('div');
  stage.className = 'paper-turn-stage';
  stage.style.perspectiveOrigin = `${Math.round(spineX + sheetWidth * 0.16)}px 46%`;

  const underShadow = document.createElement('div');
  underShadow.className = 'paper-turn-under-shadow';
  stage.appendChild(underShadow);

  const leaf = document.createElement('div');
  leaf.className = 'paper-turn-leaf';
  leaf.style.transformOrigin = `${spineX}px 50%`;

  const front = document.createElement('div');
  front.className = 'paper-turn-front';

  const shadeFront = document.createElement('div');
  shadeFront.className = 'paper-turn-shade-front';

  const curlLight = document.createElement('div');
  curlLight.className = 'paper-turn-curl-light';

  const curlEdge = document.createElement('div');
  curlEdge.className = 'paper-turn-edge';
  if(innerWidth > 1464) curlEdge.style.right = `${Math.max(0, Math.round(innerWidth - sheetRect.right))}px`;

  // Forward: outgoing leaf lifts left to reveal incoming underneath.
  // Backward: incoming leaf swings back right from the spine onto outgoing.
  const leafPage = backwards ? incoming : outgoing;
  const underPage = backwards ? outgoing : incoming;
  const leafY = backwards ? destY : scrollY;
  const underY = backwards ? scrollY : destY;

  underPage.style.position = 'fixed';
  underPage.style.left = '0';
  underPage.style.top = `${-underY}px`;
  underPage.style.width = '100%';
  underPage.style.zIndex = '1';
  underPage.style.pointerEvents = 'none';
  if(!backwards) app.insertBefore(incoming, outgoing);

  leafPage.style.position = 'absolute';
  leafPage.style.left = '0';
  leafPage.style.top = `${-leafY}px`;
  leafPage.style.width = '100%';
  leafPage.style.pointerEvents = 'none';
  front.appendChild(leafPage);
  front.appendChild(shadeFront);
  front.appendChild(curlLight);
  front.appendChild(curlEdge);
  leaf.appendChild(front);
  stage.appendChild(leaf);
  document.body.appendChild(stage);

  turnPhase = 'turning';
  const fwdLeafFrames = [
    { transform: 'translateZ(0px) rotateY(0deg) rotateX(0deg) skewY(0deg) scaleX(1)', offset: 0 },
    { transform: 'translateZ(20px) rotateY(-22deg) rotateX(0.9deg) skewY(-0.8deg) scaleX(0.992)', offset: 0.28 },
    { transform: 'translateZ(30px) rotateY(-56deg) rotateX(1.3deg) skewY(-1.2deg) scaleX(0.978)', offset: 0.58 },
    { transform: 'translateZ(14px) rotateY(-82deg) rotateX(0.6deg) skewY(-0.5deg) scaleX(0.99)', offset: 0.84 },
    { transform: 'translateZ(0px) rotateY(-96deg) rotateX(0deg) skewY(0deg) scaleX(1)', offset: 1 }
  ];
  const leafFrames = backwards ? [...fwdLeafFrames].reverse().map(f => ({ transform: f.transform, offset: 1 - f.offset })) : fwdLeafFrames;

  const fwdLightFrames = [
    { transform: 'translateX(42%)', opacity: 0, offset: 0 },
    { transform: 'translateX(12%)', opacity: 0.85, offset: 0.35 },
    { transform: 'translateX(-18%)', opacity: 0.95, offset: 0.65 },
    { transform: 'translateX(-46%)', opacity: 0.4, offset: 1 }
  ];
  const lightFrames = backwards ? [...fwdLightFrames].reverse().map(f => ({ transform: f.transform, opacity: f.opacity, offset: 1 - f.offset })) : fwdLightFrames;

  const edgeFrames = [
    { transform: 'scaleX(0.12)', opacity: backwards ? 0.2 : 0, offset: 0 },
    { transform: 'scaleX(0.95)', opacity: 0.95, offset: 0.35 },
    { transform: 'scaleX(1.15)', opacity: 1, offset: 0.6 },
    { transform: 'scaleX(0.25)', opacity: backwards ? 0 : 0.35, offset: 1 }
  ];

  const fwdUnderFrames = [
    { transform: 'translateX(18%)', opacity: 0.44, offset: 0 },
    { transform: 'translateX(4%)', opacity: 0.32, offset: 0.45 },
    { transform: 'translateX(-18%)', opacity: 0, offset: 1 }
  ];
  const underFrames = backwards ? [...fwdUnderFrames].reverse().map(f => ({ transform: f.transform, opacity: f.opacity, offset: 1 - f.offset })) : fwdUnderFrames;

  try {
    const leafAnim = leaf.animate(leafFrames, { duration, easing, fill: 'forwards' });
    curlLight.animate(lightFrames, { duration, easing, fill: 'forwards' });
    curlEdge.animate(edgeFrames, { duration, easing, fill: 'forwards' });

    shadeFront.animate([
      { opacity: backwards ? 0.32 : 0 },
      { opacity: backwards ? 0.18 : 0.22, offset: 0.45 },
      { opacity: backwards ? 0 : 0.36 }
    ], { duration, easing, fill: 'forwards' });

    underShadow.animate(underFrames, { duration, easing: 'ease-out', fill: 'forwards' });

    await new Promise(resolve => {
      let settled = false;
      const finish = () => {
        if(settled) return;
        settled = true;
        resolve();
      };
      leafAnim.onfinish = finish;
      leafAnim.oncancel = finish;
      setTimeout(finish, duration + 120);
    });
  } catch {
  } finally {
    turnPhase = 'settling';
    stage.remove();
    clearTemporaryTurnStyles(outgoing);
    clearTemporaryTurnStyles(incoming);
    app.replaceChildren(incoming);
    restoreScrollPosition(destinationPosition, incoming);
  }
}

async function navigate(path,mode='direct',push=true,restore=null){
  path=normalize(path);
  if(turning){
    if(path !== currentPath && (!queuedNavigation || queuedNavigation.path !== path)){
      queuedNavigation = {path, mode, push, restore};
    }
    return;
  }
  if(path===currentPath){
    if(restore?.scrollPosition)restoreScrollPosition(restore.scrollPosition,app);
    else topScrollPosition(app);
    const heading=app.querySelector('.chapter-page h1');
    requestAnimationFrame(()=>heading?.focus({preventScroll:true}));
    return;
  }
  mode=resolvedTurn(currentPath,path,mode);
  closeViewer(false);
  const old=app.firstElementChild,next=buildPage(path),oldPath=currentPath;
  const outgoingPosition=captureScrollPosition(old);
  scrollMemory.set(oldPath,outgoingPosition);
  if(push){
    if(scrollPersistTimer){clearTimeout(scrollPersistTimer);scrollPersistTimer=0}
    history.replaceState({...history.state,path:oldPath,scrollPosition:outgoingPosition},'',location.href);
  }
  const destinationPosition=mode==='restore'
    ?(scrollMemory.get(path)||restore?.scrollPosition||{windowY:0,containerY:0})
    :(restore?.scrollPosition||{windowY:0,containerY:0});
  if(projectFor(path))mapFocusSlug=projectFor(path).slug;
  const isTurn=['open','forward','back','close'].includes(mode);
  turning=true;turnPhase='preparing';suppressScrollPersistence=true;document.body.classList.add('is-turning');app.inert=true;
  try{
    await prepareDestination(next, Math.max(0, Number(destinationPosition?.windowY)||0));
    try{
      if(isTurn&&old?.isConnected)await animateDomTurn(old,next,mode,destinationPosition,outgoingPosition);
      else{app.replaceChildren(next);restoreScrollPosition(destinationPosition,next)}
    }catch(error){
      console.warn('Page-turn animation could not finish; restoring the destination page.',error);
      app.replaceChildren(next);restoreScrollPosition(destinationPosition,next);
    }
    currentPath=path;
    if(push&&queuedNavigation?.push!==false){
      history.pushState({path,scrollPosition:destinationPosition},'',path);
    }else if(!push){
      history.replaceState({...history.state,path,scrollPosition:destinationPosition},'',location.href);
    }
    const c=chapter(path);document.title=`${c?.name||projectFor(path)?.name||'Page not found'} | By David`;
  }finally{
    document.querySelectorAll('.turn-canvas,.paper-turn-stage').forEach(el=>el.remove());
    document.querySelectorAll('.chapter-page').forEach(page=>{page.style.position='';page.style.left='';page.style.top='';page.style.width='';page.style.zIndex=''});
    app.inert=false;document.body.classList.remove('is-turning');document.documentElement.style.overflow='';document.body.style.overflow='';turning=false;turnPhase='idle';suppressScrollPersistence=false;
  }
  afterRender(path);
  const focusTarget=path==='/work'&&mapFocusSlug?document.querySelector(`#stop-${mapFocusSlug} .project-link`):next.querySelector('h1');
  if(path==='/work'||(!projectFor(path)&&path!=='/work'))mapFocusSlug=null;
  requestAnimationFrame(()=>{if(currentPath===path)focusTarget?.focus({preventScroll:true})});
  if(queuedNavigation){const queued=queuedNavigation;queuedNavigation=null;navigate(queued.path,queued.mode,queued.push,queued.restore)}
}

document.addEventListener('click',e=>{
  const action=e.target.closest('[data-folder-toggle],[data-arrange],[data-view-all],[data-art],[data-project-viewer],[data-viewer-close],[data-viewer-prev],[data-viewer-next],[data-viewer-all]');
  if(action){
    if(action.matches('[data-folder-toggle]'))toggleFolder();
    else if(action.matches('[data-arrange]')){folderOpen=true;folderNeat=true;syncFolder()}
    else if(action.matches('[data-view-all],[data-viewer-all]')){closeViewer();folderOpen=true;syncFolder();document.querySelector('.gallery-index')?.scrollIntoView({block:'start',behavior:'smooth'})}
    else if(action.matches('[data-art]'))openViewer(Number(action.dataset.art),action);
    else if(action.matches('[data-project-viewer]'))openProjectViewer(action.dataset.projectViewer,action.dataset.imageAlt,action);
    else if(action.matches('[data-viewer-close]'))closeViewer();
    else if(action.matches('[data-viewer-prev]'))openViewer((viewerIndex-1+graphics.length)%graphics.length);
    else if(action.matches('[data-viewer-next]'))openViewer((viewerIndex+1)%graphics.length);
    return;
  }
  const link=e.target.closest('a[data-route]');if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  const target=normalize(link.dataset.route),restoreMap=link.hasAttribute('data-scroll-restore');
  navigate(target,resolvedTurn(currentPath,target,link.dataset.turn),true,restoreMap?{scrollPosition:scrollMemory.get(target)||{windowY:0,containerY:0}}:null);
});
addEventListener('popstate',event=>navigate(location.pathname,routeTurn(currentPath,normalize(location.pathname)),false,{scrollPosition:event.state?.scrollPosition||scrollMemory.get(normalize(location.pathname))||{windowY:0,containerY:0}}));
addEventListener('scroll',()=>{scheduleScrollPersistence()},{passive:true,capture:true});
addEventListener('pagehide',()=>{const position=captureScrollPosition(app);scrollMemory.set(currentPath,position);history.replaceState({...historyScrollState(),scrollPosition:position},'',location.href)});
app.replaceChildren(buildPage(currentPath));
topScrollPosition(app);
history.replaceState({...history.state,path:currentPath,scrollPosition:captureScrollPosition(app)},'',location.pathname===currentPath?location.href:currentPath+location.search+location.hash);
document.title=`${chapter(currentPath)?.name||projectFor(currentPath)?.name||'Page not found'} | By David`;
afterRender(currentPath);
function afterRender(path){
  revealObserver?.disconnect();revealObserver=null;
  if(path==='/work'){
    scheduleMapDraw();
  }
  if(path==='/off-the-clock'){
    const body=document.querySelector('.off-body'),groups=[...document.querySelectorAll('.off-body [data-reveal]')];
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window)){groups.forEach(group=>group.classList.add('is-visible'))}
    else{body.classList.add('reveal-ready');revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver?.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -6%'});groups.forEach(group=>revealObserver.observe(group))}
  }
  if(path==='/graphic-design')syncFolder();
  scheduleIdlePrefetch(path);
}
addEventListener('resize',()=>{if(currentPath==='/work')scheduleMapDraw()});
function scheduleMapDraw(){if(mapDrawFrame)return;mapDrawFrame=requestAnimationFrame(()=>{mapDrawFrame=0;drawMap()})}
function drawMap(){
  const map=document.querySelector('#project-map'),svg=map?.querySelector('.map-lines');if(!map||!svg)return;
  const mr=map.getBoundingClientRect(),anchors=[...map.querySelectorAll('.stop-anchor')].map(a=>{const r=a.getBoundingClientRect();return {x:r.left-mr.left+r.width/2,y:r.top-mr.top+r.height/2}});
  svg.setAttribute('viewBox',`0 0 ${mr.width} ${mr.height}`);
  svg.innerHTML=`<defs><marker id="map-arrow" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1 10 6 1 11" fill="none" stroke="currentColor" stroke-width="1.5"/></marker></defs>`+anchors.slice(0,-1).map((a,i)=>{const b=anchors[i+1],mid=(a.y+b.y)/2;return `<path d="M ${a.x} ${a.y} C ${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.y}" marker-end="url(#map-arrow)"/>`}).join('');
}
function syncFolder(){
  const folder=document.querySelector('#folder');if(!folder)return;
  folder.classList.toggle('open',folderOpen);folder.classList.toggle('neat',folderNeat);
  folder.querySelectorAll('.print').forEach(print=>print.disabled=!folderOpen);
  folder.querySelector('.folder-front').setAttribute('aria-expanded',String(folderOpen));
  folder.querySelector('.folder-front b').innerHTML=folderOpen?`Close folder ${icon('folderClose')}`:`Open folder ${icon('folderOpen')}`;
  folder.parentElement.querySelector('.folder-actions [data-folder-toggle]').textContent=folderOpen?'Close folder':'Open folder';
}
function toggleFolder(){folderOpen=!folderOpen;if(!folderOpen)folderNeat=false;syncFolder()}
function openViewer(index,origin){
  let dialog=document.querySelector('#art-viewer');
  if(!dialog){dialog=document.createElement('dialog');dialog.id='art-viewer';dialog.className='art-viewer';document.body.append(dialog)}
  if(!dialog.open){viewerScrollSnapshot=captureScrollPosition(app);returnFocus=origin||document.activeElement}
  else if(origin)returnFocus=origin;
  viewerMode='art';viewerIndex=index;
  const g=graphics[index];
  dialog.innerHTML=`<div class="viewer-bar"><span>${String(index+1).padStart(2,'0')} / ${String(graphics.length).padStart(2,'0')} — ${g.title}</span><button type="button" data-viewer-close aria-label="Close artwork viewer">Close ${icon('close')}</button></div><div class="viewer-art"><img src="${A}${g.file}" ${assetSize(g.file)} alt="${g.alt}"></div><div class="viewer-actions"><button type="button" data-viewer-prev>${icon('previous')} Previous</button><button type="button" data-viewer-all>View all</button><button type="button" data-viewer-next>Next ${icon('next')}</button></div>`;
  if(!dialog.open)dialog.showModal();dialog.oncancel=e=>{e.preventDefault();closeViewer()};dialog.querySelector('[data-viewer-close]').focus();
}
function openProjectViewer(src,alt,origin){
  let dialog=document.querySelector('#art-viewer');
  if(!dialog){dialog=document.createElement('dialog');dialog.id='art-viewer';dialog.className='art-viewer';document.body.append(dialog)}
  if(!dialog.open){viewerScrollSnapshot=captureScrollPosition(app);returnFocus=origin||document.activeElement}
  viewerMode='project';viewerIndex=-1;
  dialog.innerHTML=`<div class="viewer-bar"><span>${alt}</span><button type="button" data-viewer-close aria-label="Close enlarged project image">Close ${icon('close')}</button></div><div class="viewer-art"><img src="${src}" ${assetSize(src)} alt="${alt}"></div>`;
  if(!dialog.open)dialog.showModal();dialog.oncancel=e=>{e.preventDefault();closeViewer()};dialog.querySelector('[data-viewer-close]').focus();
}
function closeViewer(restore=true){const dialog=document.querySelector('#art-viewer');if(dialog?.open)dialog.close();if(restore){restoreScrollPosition(viewerScrollSnapshot,app);if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true})}viewerIndex=-1;viewerScrollSnapshot=null;returnFocus=null;viewerMode='art';}
document.addEventListener('keydown',e=>{
  if(!document.querySelector('#art-viewer')?.open)return;
  if(e.key==='Escape'){e.preventDefault();closeViewer()}
  else if(viewerMode==='art'&&e.key==='ArrowLeft'){e.preventDefault();openViewer((viewerIndex-1+graphics.length)%graphics.length)}
  else if(viewerMode==='art'&&e.key==='ArrowRight'){e.preventDefault();openViewer((viewerIndex+1)%graphics.length)}
});
