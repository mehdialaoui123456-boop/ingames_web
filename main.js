/* InGames landing — interactions (plain JS, no dependencies) */
(function(){
  'use strict';

  const REDUCE=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HAS_IO='IntersectionObserver' in window;
  const PLAY_URL='https://play.google.com/store/apps/details?id=com.ingames.app';

  /* ── nav background firms up once the page is scrolled (readability over content) ── */
  (function(){
    const nav=document.querySelector('.nav');
    const onScroll=()=>{ if(nav) nav.classList.toggle('scrolled', window.scrollY>20); };
    window.addEventListener('scroll',onScroll,{passive:true}); onScroll();
  })();

  /* ── hero scene — pointer parallax + idle drift (no scroll-driven motion) ── */
  (function(){
    const orbits=[...document.querySelectorAll('.orbit')];
    const phones=[...document.querySelectorAll('.phone')];
    const scene=document.querySelector('.scene');
    let mx=0,my=0,tmx=0,tmy=0;

    if(scene && !REDUCE){
      scene.addEventListener('pointermove',(e)=>{
        const r=scene.getBoundingClientRect();
        tmx=((e.clientX-r.left)/r.width-.5)*2;
        tmy=((e.clientY-r.top)/r.height-.5)*2;
      });
      const rest=()=>{ tmx=0; tmy=0; };
      scene.addEventListener('pointerleave',rest);
      scene.addEventListener('pointercancel',rest);
      scene.addEventListener('pointerup',(e)=>{ if(e.pointerType!=='mouse') rest(); });
    }

    orbits.forEach((o,i)=>{ o._ph=i*1.3; o._sp=.5+(i%3)*.18; o._amp=6+(i%4)*3; });

    let running=false, onScreen=true;
    function raf(now){
      if(!running) return;
      const t=(now||0)/1000;
      mx+=(tmx-mx)*.07; my+=(tmy-my)*.07;
      orbits.forEach(o=>{
        const d=parseFloat(o.dataset.depth||'1');
        const fx=parseFloat(o.dataset.fx||'0');
        const fy=parseFloat(o.dataset.fy||'0');
        const driftY=Math.sin(t*o._sp+o._ph)*o._amp;
        const driftX=Math.cos(t*o._sp*.8+o._ph)*o._amp*.5;
        const px=mx*d*18 + fx + driftX;
        const py=my*d*18 + fy + driftY;
        o.style.transform=`translate3d(${px}px,${py}px,0)`;
      });
      /* the back phone reacts a little less, which reads as depth */
      phones.forEach(p=>{
        const k=p.classList.contains('phone-back') ? .6 : 1;
        const rx=6 - my*4*k, ry=-18 + mx*6*k;
        p.style.transform=`translate(var(--px,-50%),-50%) translateZ(var(--pz,0px)) rotateY(${ry}deg) rotateX(${rx}deg) rotateZ(var(--prz,-3deg))`;
      });
      requestAnimationFrame(raf);
    }
    function start(){ if(!running && !REDUCE && onScreen && !document.hidden){ running=true; requestAnimationFrame(raf); } }
    function stop(){ running=false; }

    if(REDUCE){
      orbits.forEach(o=>{ o.style.transform='none'; });
      return;
    }
    start();
    /* save battery on phones: pause the loop while the tab is hidden or the hero is scrolled away */
    document.addEventListener('visibilitychange',()=>{ document.hidden ? stop() : start(); });
    if(scene && HAS_IO){
      new IntersectionObserver((entries)=>{
        onScreen=entries[entries.length-1].isIntersecting;
        onScreen ? start() : stop();
      }).observe(scene);
    }
  })();

  /* ── mobile menu (hamburger drawer) ── */
  (function(){
    const burger=document.getElementById('navBurger');
    const menu=document.getElementById('mMenu');
    const overlay=document.getElementById('mOverlay');
    const closeBtn=document.getElementById('mClose');
    if(!burger||!menu||!overlay) return;

    const isOpen=()=>menu.classList.contains('open');
    function open(){
      burger.classList.add('open');
      burger.setAttribute('aria-expanded','true');
      menu.classList.add('open');
      menu.setAttribute('aria-hidden','false');
      menu.removeAttribute('inert');
      overlay.classList.add('open');
      document.body.classList.add('menu-open');
      if(closeBtn) closeBtn.focus({preventScroll:true});
    }
    function close(){
      if(!isOpen()) return;
      const hadFocus=menu.contains(document.activeElement);
      burger.classList.remove('open');
      burger.setAttribute('aria-expanded','false');
      menu.classList.remove('open');
      menu.setAttribute('aria-hidden','true');
      menu.setAttribute('inert','');
      overlay.classList.remove('open');
      document.body.classList.remove('menu-open');
      if(hadFocus) burger.focus({preventScroll:true});
    }
    function toggle(){ isOpen() ? close() : open(); }

    burger.addEventListener('click',toggle);
    overlay.addEventListener('click',close);
    if(closeBtn) closeBtn.addEventListener('click',close);
    menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));
    document.addEventListener('keydown',e=>{
      if(!isOpen()) return;
      if(e.key==='Escape'){ close(); return; }
      /* keep Tab inside the open drawer */
      if(e.key==='Tab'){
        const f=[...menu.querySelectorAll('a[href],button:not([disabled])')];
        const first=f[0], last=f[f.length-1];
        if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
        else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
      }
    });
    /* auto-close if resized up to desktop (same 980px breakpoint as the CSS) */
    window.addEventListener('resize',()=>{ if(window.innerWidth>980) close(); });
  })();

  /* ── one-time reveal (section heads, feature rows, game + mode cards) ──
     CSS does the work via animation-timeline:view() where supported; otherwise an
     IntersectionObserver adds .in once and unobserves. Nothing is hidden until
     <html> gets the .js class here, so content stays visible if this file fails. */
  (function(){
    const els=[...document.querySelectorAll('.rv')];
    if(!els.length || REDUCE) return;
    const sda=!!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
    if(!sda && !HAS_IO) return;

    /* small stagger: position within the row of siblings */
    const seen=new Map();
    els.forEach(el=>{
      const n=seen.get(el.parentElement)||0;
      seen.set(el.parentElement,n+1);
      el.style.setProperty('--i', n%3);
    });
    document.documentElement.classList.add('js');
    if(sda) return;

    const io=new IntersectionObserver((entries)=>{
      let k=0;
      entries.forEach(e=>{
        if(!e.isIntersecting) return;
        e.target.style.setProperty('--i', Math.min(k++,4));   /* stagger whatever arrives together */
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    },{rootMargin:'0px 0px -6% 0px',threshold:.12});
    els.forEach(el=>io.observe(el));
  })();

  /* ── nav: highlight the link of the section in view ── */
  (function(){
    if(!HAS_IO) return;
    const links=[...document.querySelectorAll('.nav-links a[href^="#"], .m-links a[href^="#"]')];
    const ids=[...new Set(links.map(a=>a.getAttribute('href').slice(1)).filter(Boolean))];
    const sections=ids.map(id=>document.getElementById(id)).filter(Boolean);
    if(!sections.length) return;
    const inBand=new Set();
    const mark=(id)=>links.forEach(a=>{
      if(id && a.getAttribute('href')==='#'+id) a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
    });
    /* a thin band ~40% down the viewport decides which section is "current" */
    const io=new IntersectionObserver((entries)=>{
      entries.forEach(e=> e.isIntersecting ? inBand.add(e.target) : inBand.delete(e.target));
      const cur=sections.find(s=>inBand.has(s));
      mark(cur ? cur.id : null);
    },{rootMargin:'-40% 0px -55% 0px'});
    sections.forEach(s=>io.observe(s));
  })();

  /* ── sticky mobile download bar: shown after the hero, hidden over #download ── */
  (function(){
    const bar=document.getElementById('dlBar');
    const hero=document.querySelector('.hero');
    const dl=document.getElementById('download');
    if(!bar||!hero||!dl||!HAS_IO) return;
    let heroIn=true, dlIn=false;
    const update=()=>{
      const show=!heroIn && !dlIn;
      bar.classList.toggle('show',show);
      bar.setAttribute('aria-hidden',String(!show));
      bar.toggleAttribute('inert',!show);
    };
    new IntersectionObserver((en)=>{ heroIn=en[en.length-1].isIntersecting; update(); }).observe(hero);
    new IntersectionObserver((en)=>{ dlIn=en[en.length-1].isIntersecting; update(); }).observe(dl);
  })();

  /* ── games: filter chips + details modal ── */
  (function(){
    const grid=document.getElementById('gamesGrid');
    if(!grid) return;

    /* filter */
    const chips=[...document.querySelectorAll('.chip[data-filter]')];
    const status=document.getElementById('gamesStatus');
    chips.forEach(chip=>chip.addEventListener('click',()=>{
      const f=chip.dataset.filter;
      chips.forEach(c=>c.setAttribute('aria-pressed',String(c===chip)));
      let n=0;
      grid.querySelectorAll('.game[data-mode]').forEach(card=>{
        const show=(f==='all' || card.dataset.mode===f);
        card.hidden=!show;
        if(show) n++;
      });
      if(status) status.textContent='عدد الألعاب المعروضة: '+n;
      if(grid.scrollWidth>grid.clientWidth) grid.scrollTo({left:0});   /* carousel back to its start */
    }));

    /* modal */
    const dlg=document.getElementById('gameModal');
    if(!dlg) return;
    const q=(s)=>dlg.querySelector(s);
    const img=q('#gmImg'), src=q('#gmSrc'), badge=q('#gmBadge'), title=q('#gmTitle'), desc=q('#gmDesc');
    let opener=null;

    grid.addEventListener('click',(e)=>{
      const card=e.target.closest('.game[data-mode]');
      if(!card) return;
      if(typeof dlg.showModal!=='function'){ window.open(PLAY_URL,'_blank','noopener'); return; }   /* very old browsers */
      const d=card.dataset;
      opener=card;
      title.textContent=d.name;
      desc.textContent=d.desc;
      badge.textContent=d.label;
      badge.className='badge '+d.mode;
      src.srcset=d.webp;
      img.src=d.img;
      img.alt=d.name;
      dlg.showModal();
      document.body.classList.add('modal-open');
    });
    q('.gm-close').addEventListener('click',()=>dlg.close());
    /* backdrop click: the dialog box itself is only ever the target outside .gm-card */
    dlg.addEventListener('click',(e)=>{ if(e.target===dlg) dlg.close(); });
    /* Esc is handled natively (cancel → close) */
    dlg.addEventListener('close',()=>{
      document.body.classList.remove('modal-open');
      if(opener){ opener.focus({preventScroll:true}); opener=null; }
    });
  })();

  /* ── games marquee: fill the strip, duplicate it once, loop (static under reduced motion) ── */
  (function(){
    const mq=document.querySelector('.marquee');
    if(!mq || REDUCE) return;
    const track=mq.querySelector('.marquee-track');
    const group=track && track.querySelector('.marquee-group');
    if(!group) return;
    const items=[...group.children];
    const need=Math.max(window.innerWidth,window.innerHeight)*1.15;   /* survives a rotate */
    for(let guard=0; group.getBoundingClientRect().width<need && guard<12; guard++){
      items.forEach(li=>group.appendChild(li.cloneNode(true)));
    }
    track.appendChild(group.cloneNode(true));
    const w=group.getBoundingClientRect().width;
    track.style.setProperty('--marquee-dur', Math.max(20,Math.round(w/45))+'s');   /* ~45px per second */
    mq.classList.add('is-on');
    if(HAS_IO){
      new IntersectionObserver((en)=>{ mq.classList.toggle('is-off',!en[en.length-1].isIntersecting); }).observe(mq);
    }
  })();

  /* ── hero phone: optional muted looping video, image stays as the fallback ── */
  (function(){
    const box=document.querySelector('.phone-screen[data-video="on"]');
    const video=box && box.querySelector('video');
    if(!video || REDUCE) return;                                    /* reduced motion: poster image only */
    const conn=navigator.connection;
    if(conn && conn.saveData) return;                              /* respect data saver */

    const fail=()=>{ box.classList.remove('has-video'); video.remove(); };
    function begin(){
      video.muted=true;
      if(video.dataset.poster) video.poster=video.dataset.poster;
      const sources=[...video.querySelectorAll('source[data-src]')];
      sources.forEach(s=>{ s.src=s.dataset.src; });
      if(sources.length) sources[sources.length-1].addEventListener('error',fail);   /* every source failed */
      video.addEventListener('playing',()=>box.classList.add('has-video'),{once:true});
      video.load();
      const p=video.play();
      if(p && p.catch) p.catch(()=>{});                            /* autoplay blocked → keep the image */
      if(HAS_IO){
        new IntersectionObserver((en)=>{
          if(!video.isConnected) return;
          en[en.length-1].isIntersecting ? video.play().catch(()=>{}) : video.pause();
        }).observe(box);
      }
    }
    /* don't compete with the LCP image */
    if(document.readyState==='complete') begin(); else window.addEventListener('load',begin,{once:true});
  })();
})();
