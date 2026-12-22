(() => {
  'use strict';
  const one = (s, el = document) => el.querySelector(s);
  const all = (s, el = document) => [...el.querySelectorAll(s)];
  const hero = one('.hero');
  const menu = one('#menu');
  const player = one('#player');
  const video = one('.movie video');
  const error = one('.problem');
  const credits = one('#colophon');
  const keys=all('.project').map(a=>a.id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  const previews = all('[data-teaser]');
  const wrap = n => (n + keys.length) % keys.length;
  let current = '';
  function toggleMenu(open) {
    hero.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }
  menu.addEventListener('click', () => toggleMenu(!hero.classList.contains('menu-open')));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  one('header').addEventListener('focusout', e => {
    if (!e.currentTarget.contains(e.relatedTarget)) toggleMenu(false);
  });
  menu.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey && hero.classList.contains('menu-open')) {
      e.preventDefault();
      one('#nav a').focus();
    }
  });

  document.addEventListener('keydown',e=>{
    if(player.open||credits.open||e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.key==='Escape'&&hero.classList.contains('menu-open')){toggleMenu(false);menu.focus()}
    if(scrollY<innerHeight*.5 && (e.key==='ArrowLeft'||e.key==='ArrowRight')){
      e.preventDefault();nudge(e.key==='ArrowLeft'?-1:1);
    }
  });
  function stop(clip) {
    clip.pause();
    clip.parentElement.classList.remove('running');
  }
  previews.forEach(clip => {
    const link = clip.closest('a');
    function start() {
      if (reduce.matches || !canHover.matches || navigator.connection?.saveData || player.open || credits.open) return;
      if (!clip.hasAttribute('src')) clip.src = clip.dataset.teaser;
      clip.muted = true;
      clip.play().then(() => {
        if (!clip.paused) clip.parentElement.classList.add('running');
      }).catch(() => stop(clip));
    }
    link.addEventListener('pointerenter', start);
    link.addEventListener('pointerleave', () => stop(clip));
    link.addEventListener('focus', start);
    link.addEventListener('blur', () => stop(clip));
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => { if (!e.isIntersecting) stop(e.target); });
    });
    previews.forEach(clip => observer.observe(clip));
  }

  function openFilm(key) {
    endHover();
    const reel = key === 'reel';
    const item = reel ? one('.primary') : document.getElementById(key);
    const url = reel ? item.href : one('.card-link', item).href;
    previews.forEach(stop);
    current = key;
    video.pause();
    error.hidden = true;
    one('a', error).href = url;
    const title = reel ? 'Raunk Yadav / Showreel' : item.dataset.brand + ' / ' + item.dataset.title;
    one('.now').textContent = title;
    video.setAttribute('aria-label', title);
    one('.story').replaceChildren(document.getElementById('case-' + key).content.cloneNode(true));
    one('.other').textContent = document.getElementById(keys[wrap(keys.indexOf(key) + 1)]).dataset.title;
    if (!player.open) player.showModal();
    player.scrollTop = 0;
    one('.dismiss', player).focus({preventScroll:true});
    video.poster = item.dataset.poster;
    video.src = url;
    video.play().catch(() => {
      if (video.error && current === key) error.hidden = false;
    });
  }
  all('a[data-watch]').forEach(link => {
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !player.showModal) return;
      e.preventDefault();
      openFilm(link.dataset.watch);
    });
  });
  video.addEventListener('error', () => {
    if (player.open && video.error) error.hidden = false;
  });
  one('.story').addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.switch) openFilm(button.dataset.switch);
    else if (button.dataset.cue) {
      player.scrollTop = 0;
      video.currentTime = Number(button.dataset.cue);
      video.play().catch(() => {});
    }
  });
  one('.next').addEventListener('click', () => openFilm(keys[wrap(keys.indexOf(current) + 1)]));
  player.addEventListener('close', () => {
    current = '';
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
    one('.story').replaceChildren();
  });
  one('#credits').addEventListener('click', () => credits.showModal());
  all('dialog').forEach(d => {
    one('.dismiss', d).addEventListener('click', () => d.close());
    d.addEventListener('click', e => {
      if (e.target === d || e.target.matches('.screen,.viewer')) d.close();
    });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      endHover();
      previews.forEach(stop);
      if (!document.pictureInPictureElement) video.pause();
    }
  });
  let timer;
  one('#copy').addEventListener('click', async () => {
    const label = one('#copy span');
    const address = one('.email');
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      label.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = document.execCommand('copy') ? 'Copied' : 'Selected';
    }
    clearTimeout(timer);
    timer = setTimeout(() => {label.textContent = 'Copy';}, 2300);
  });

  const journey=one('.journey'),fix=one('.fix'),process=one('.process'),flow=one('.flow');
  const images=all('.plates img'),product=one('.product'),bottle=one('.bottle');
  const plate=one('.take'),shot=one('.take video'),hint=one('.drag-note'),buttons=all('[data-jump]'),beats=all('.beat');
  const clock=one('.clock time');
  const localTime=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'});
  function time(){clock.textContent=localTime.format(Date.now())}
  time();setInterval(time,15000);
  const clamp=x=>Math.max(0,Math.min(1,x));
  function ease(a,b,v){const p=clamp((v-a)/(b-a));return p*p*(3-2*p)}
  function bound(n,max){return Math.min(max,Math.max(-max,n))}
  const still=()=>reduce.matches||navigator.connection?.saveData;
  let drawer,rig,modelRequested=false,modelFailed=false;
  const view={w:0,h:0,tw:0,th:0,speed:0,turn:0,mid:0,leave:0};
  let cardWidth,extent,scrollPhase=0,progress=0,run=0,lagTime=0,opened=0,phase=-1;
  let offset=0,destination=0,tween=0,velocity=0,drag=null,hover=-1,holds=false;
  let dx=0,dy=0,px=0,py=0;
  const cards=images.map((image,index)=>({image,index,x:0,focus:0,glint:0,intro:1}));
  function resize() {
    const w=flow.clientWidth,h=flow.clientHeight,small=w<=600&&h>300;
    extent=journey.offsetHeight-fix.offsetHeight;
    view.w=w;view.h=h;
    view.mid=small ? .553 : .606;
    view.th=small?Math.min(h*.642,w*.99):h*.547;
    view.tw=small?Math.min(w*.58,view.th*.92):Math.min(w*.267,Math.max(h*.475,w*.166));
    cardWidth=view.tw+Math.min(16,Math.max(6,w*.0083));
    scrollYChanged();
  }
  function updateGL(){
    if(location.protocol==='file:')return;
    Promise.all(images.map(i=>i.decode())).then(()=>{
      try{
        drawer=window.FilmStage.gallery(flow,images,()=>{
          flow.classList.remove('gpu');drawer=null;wake();
        });
        if(drawer){flow.classList.add('gpu');wake()}
      }catch(e){console.warn('Using planar gallery',e.message)}
    }).catch(()=>{});
  }
  function beginModel(){
    if(modelRequested||modelFailed)return;
    modelRequested=true;
    if(location.protocol==='file:'){modelFailed=true;return}
    const label=new Image();label.src=product.dataset.label;
    const path=product.dataset.label.replace('ink.png','vessel.bin');
    Promise.all([label.decode(),fetch(path).then(res=>res.arrayBuffer())]).then(([,mesh])=>{
      try{
        rig=window.FilmStage.model(bottle,label,mesh,()=>{
          rig=null;modelFailed=true;bottle.classList.remove('ready');wake();
        });
        if(rig)bottle.classList.add('ready');
        else modelFailed=true;
      }catch(e){console.warn('Using the bottle still',e.message);modelFailed=true}
      wake();
    }).catch(()=>{modelFailed=true;wake()});
  }
  const clip=document.createElement('video');
  clip.playsInline=true;clip.muted=true;clip.loop=true;clip.preload='none';
  Object.assign(view,{clip,playing:false,mix:0,sample:-1});
  let dwell=0,requested=-1;
  function endHover(){
    clearTimeout(dwell);
    clip.pause();
    view.playing=false;
    requested=-1;
  }
  function preview(id){
    if(id===requested)return;
    endHover();
    if(id<0||!canHover.matches||player.open||credits.open||progress>.1)return;
    one('span',hint).textContent='Play '+document.getElementById(images[id].dataset.film).dataset.title;
    if(!drawer||still())return;
    requested=id;
    dwell=setTimeout(()=>{
      if(hover!==id||requested!==id||drag||player.open||still()||progress>.1)return;
      const key=images[id].dataset.film;
      clip.src=one('#'+key+' video').dataset.teaser;
      clip.play().then(()=>{
        if(requested!==id||player.open)return;
        view.sample=id;view.playing=true;view.mix=0;wake();
      }).catch(()=>{});
    },260);
  }
  function renderFlow(t,dt) {
    view.mix+=(Number(view.playing)-view.mix)*(1-Math.exp(-dt*8));
    if(!opened)opened=t;
    const slow=still();
    const entrance=slow?4:(t-opened)*.001;
    const going=ease(.04,.78,progress);
    view.leave=slow?0:going;
    view.turn=slow?0:px*.36;
    const old=offset;
    if(drag&&drag.horizontal){
      offset+=(destination-offset)*(1-Math.exp(-dt*32));
    }else if(tween){
      offset+=(destination-offset)*(1-Math.exp(-dt*7.6));
      if(Math.abs(destination-offset)<.001){offset=destination;tween=0}
    }else{
      velocity=0;
    }
    view.speed=slow?0:bound((offset-old)/Math.max(dt,.001)*.14,1);
    const lead=slow?0:going*.91+Math.cos(Math.min(1,entrance/.78)*Math.PI*.5)**3*.46;
    for (const card of cards){
      const slot=(card.index+offset+lead+4)%8;
      const n=(slot+8)%8-4;
      const glow=hover===card.index&&!drag&&!slow&&progress<.14;
      card.x=n*cardWidth;
      card.intro=slow?1:1-Math.pow(1-clamp((entrance-.045*Math.abs(n)) / .66),4);
      card.focus+=(Number(glow)*.38-card.focus)*(1-Math.exp(-dt*11));
      card.glint=0;
    }
    const visible=cards.filter(card=>Math.abs(card.x)<view.w*.635+view.tw*.66 || card.intro<.955).sort((a,b)=>Math.abs(b.x)-Math.abs(a.x));
    if(drawer)drawer(visible,view);
    else {
      for(const a of cards){
        const u=a.x/view.w*2;
        const y=(view.mid-.079*Math.min(1.2,u*u)-.035*a.focus-view.leave*(.6+.2*u)+.14*(1-a.intro))*view.h;
        const deg=-Math.atan(bound(u*view.h*.48/view.w,.24))*57;
        const el=a.image;
        el.style.width=view.tw+'px';el.style.height=view.th+'px';
        el.style.zIndex=String(Math.round(100-Math.abs(u)*13));
        el.style.transform='translate(-50%,-50%) translate3d('+(a.x*(.13+.87*a.intro))+'px,'+(y-.58*view.h)+'px,0) skewY('+deg+'deg) scale('+(1+.04*a.focus)+')';
      }
    }
  }
  function nudge(n) {
    endHover();hover=-1;flow.classList.remove('over');
    velocity=0;destination=Math.round(tween?destination:offset)-n;
    if(still()){offset=destination;tween=0}else tween=1;
    wake();
  }
  all('[data-step]').forEach(b=>b.addEventListener('click',()=>nudge(Number(b.dataset.step))));
  function pick(e) {
    const r=flow.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    const u=(x-view.w*.5)*2/view.w;
    let choice=null,dist=Infinity;
    for(const obj of cards){
      const v=obj.x/view.w*2;
      const d=Math.abs(obj.x*(1-.052*Math.min(2,v*v))+view.w*.5-x);
      if(d<dist){dist=d;choice=obj}
    }
    if(!choice)return -1;
    const cy=(view.mid-(.084+.076*ease(.99,1.95,view.w/view.h))*u*u+.035*u*view.turn-.043*choice.focus)*view.h;
    if(Math.abs(cy-y)>view.th*(.5+.066*u*u))return -1;
    return choice.index;
  }
  flow.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||progress>.24)return;
    const id=pick(e);
    if(id<0)return;
    endHover();flow.setPointerCapture(e.pointerId);tween=velocity=0;destination=offset;
    drag={x:e.clientX,y:e.clientY,base:offset,prev:e.clientX,when:e.timeStamp,horizontal:false,id};
    flow.classList.add('active');wake();
  });
  flow.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return;
    if(drag){
      const moved=e.clientX-drag.x;
      if(Math.abs(moved)>5)drag.horizontal=true;
      destination=drag.base+moved/cardWidth;
      velocity=bound((e.clientX-drag.prev)/cardWidth*1000/Math.max(10,e.timeStamp-drag.when),5.5);
      drag.prev=e.clientX;drag.when=e.timeStamp;
    }else if(canHover.matches){
      hover=pick(e);holds=hover>=0;preview(hover);
      flow.classList.toggle('over',holds);
      const box=flow.getBoundingClientRect();
      const edge=hint.offsetWidth/2+12;
      const left=Math.min(box.width-edge,Math.max(edge,e.clientX-box.left));
      hint.style.transform='translate3d('+left+'px,'+(e.clientY-box.top)+'px,0)';
    }
    wake();
  });
  function up(e){
    if(!drag)return;
    const {id,x,y,horizontal,when}=drag;drag=null;
    if(flow.hasPointerCapture(e.pointerId))flow.releasePointerCapture(e.pointerId);
    flow.classList.remove('active','over');hover=-1;holds=false;

    if(!horizontal && Math.abs(e.clientY-y)<9 && Math.abs(e.clientX-x)<8 && e.type==='pointerup'){
      velocity=0;
      const key=images[id].dataset.film;
      if(player.showModal)openFilm(key);else location.href=one('#'+key+' .card-link').href;
    }else{
      destination=Math.round(destination+(e.timeStamp-when>75?0:velocity*.19));tween=1;
      if(still()){offset=destination;tween=0}
    }
    wake();
  }
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])flow.addEventListener(evt,up);
  flow.addEventListener('pointerleave',()=>{
    endHover();if(!drag){hover=-1;holds=false;flow.classList.remove('over');wake()}
  });
  fix.addEventListener('pointermove',e=>{
    if(!canHover.matches||still())return;
    dx=bound(e.clientX/innerWidth-.5,.5);dy=bound(e.clientY/innerHeight-.5,.5);
    wake();
  });

  // Load the short, silent insert only when someone reaches the edit.
  let shotTime=0,loading=0;
  function seek(){
    if(shot.seeking||!shot.readyState||!shot.seekable.length)return;
    if(Math.abs(shot.currentTime-shotTime)>.015){shot.currentTime=shotTime;return}
    plate.classList.add('loaded');
  }
  shot.addEventListener('loadeddata',seek);shot.addEventListener('seeked',seek);
  function footage(v){
    if(still()||scrollY>extent+innerHeight*.65||v<.001)return;
    shotTime=Math.round(79*v)/30;
    if(!shot.hasAttribute('src')){
      // Keep a single request outstanding even when the scroll model is still settling.
      if(!loading)loading=setTimeout(async()=>{
        if(still()||progress<=2.14||scrollY>=extent+innerHeight*.67){loading=0;return}
        try{
          const r=await fetch(shot.dataset.scrub);
          if(!r.ok)throw Error('Unable to load insert');
          const blob=await r.blob();
          shot.preload='auto';
          shot.src=URL.createObjectURL(blob);
        }catch{
          // The key frame stays visible with a direct link to the full film.
          setTimeout(()=>{loading=0},6000);
        }
      },130);
    }else seek();
  }
  let activeBeat=-1;
  function renderChapter(){
    const stillMode=still();
    const enter=ease(.36,.83,progress);
    const depart=ease(0,.57,progress);
    const p=progress-.58;
    const chapter=p<.677?0:p<1.677?1:2;
    const movie=stillMode?Number(chapter===2):ease(1.68,2,p);
    hero.style.opacity=1-ease(.19,.71,progress);
    hero.inert=progress>.43;
    hero.style.setProperty('--leave',stillMode?'0px':-depart*innerHeight*.31+'px');
    one('header').style.translate=stillMode?'none':'0 '+(-depart*120)+'%';
    one('.hero-foot').style.opacity=1-ease(0,.29,progress);
    process.classList.toggle('shown',enter>0);
    process.inert=progress<=.43;
    process.style.opacity=enter;
    process.style.transform=stillMode?'none':'translate3d(0,'+((1-enter)*14)+'%,0)';
    if(enter<=0)return;
    if(!modelRequested && progress < 2.85)beginModel();
    if(modelFailed && !bottle.classList.contains('flat'))bottle.classList.add('flat');
    if(rig&&movie<1)rig(stillMode?[.48,1.54,2][chapter]:p,px,py);
    const finish=stillMode ? Number(chapter>0) : ease(.45,1.48,p);
    bottle.style.setProperty('--shade',finish);
    one('.grid').style.opacity=1-finish;
    one('.grid').style.scale=1+finish*.15;
    plate.style.opacity=movie;
    plate.style.setProperty('--cut',clamp((p-1.68)/1.13));
    plate.style.clipPath=stillMode?'none':'inset('+((1-movie)*42)+'% '+((1-movie)*50)+'% round 3px)';
    plate.style.transform='scale('+(1+.08*(1-movie))+')';
    bottle.style.opacity=1-movie;
    one('.see').style.visibility=chapter===2?'visible':'hidden';
    one('.see').style.opacity=movie;
    footage(clamp((p-1.7)/1.07));
    beats.forEach((beat,i)=>{
      if(activeBeat!==chapter){
        const selected=i===chapter;
        beat.style.visibility=selected?'visible':'hidden';
        beat.setAttribute('aria-hidden',String(!selected));
        if(selected && activeBeat!==-1 && !stillMode && beat.animate){
          const dir=activeBeat<chapter ? 1 : -1;
          for(const [k,el] of Array.from(beat.children).entries()){
            el.getAnimations().forEach(anim=>anim.cancel());
            el.animate([{opacity:0,transform:'translateY('+(dir*12)+'px)'},
                        {opacity:1,transform:'translateY(0)'}],
                       {duration:380,delay:45*k,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});
          }
        }
      }
      buttons[i].setAttribute('aria-pressed',String(i===chapter));
      buttons[i].style.setProperty('--fill',String(clamp((p+.27-i)+.13)));
    });
    activeBeat=chapter;
  }
  function scrollYChanged(){
    if(scrollY>5){endHover();holds=false;hover=-1;flow.classList.remove('over')}
    scrollPhase=Math.min(3.42,Math.max(0,scrollY-journey.offsetTop)/Math.max(extent,1)*3.42);
    if(phase<0||Math.abs(progress-scrollPhase)>1.2||still())progress=scrollPhase;
    wake();
  }
  buttons.forEach((b,i)=>b.addEventListener('click',()=>{
    const frac=[1.02,2.02,3.16][i]/3.42;
    scrollTo({top:journey.offsetTop+frac*extent,behavior:still()?'instant':'smooth'});
  }));
  all('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>document.documentElement.classList.add('navigate')));
  function wake(){
    if(!run&&!document.hidden)run=requestAnimationFrame(tick);
  }
  function tick(t){
    run=0;
    if(player.open||credits.open||document.hidden)return;
    const dt=Math.min(.055,Math.max(.001,(t-lagTime)/1000));lagTime=t;
    progress+=(scrollPhase-progress)*(1-Math.exp(-dt*15.7));
    if(Math.abs(scrollPhase-progress)<.00055)progress=scrollPhase;
    px+=(dx-px)*(1-Math.exp(-dt*7));py+=(dy-py)*(1-Math.exp(-dt*7));
    if(progress<.72)renderFlow(t,dt);
    if(progress>.005&&progress<1.7&&!modelRequested)beginModel();
    if(progress!==phase||progress>.34)renderChapter();
    phase=progress;
    // Stop drawing a static film strip after the entrance and preview fades.
    const highlighted=!drag&&!still()&&progress<.14 ? hover : -1;
    const settling=cards.some(c=>Math.abs(c.focus-(c.index===highlighted ? .38 : 0))>.001);
    const changing=(!still()&&t-opened<860)||drag||tween||view.playing||view.mix>.001||settling;
    if(scrollY<extent+innerHeight&&((progress<.72&&changing)||progress!==scrollPhase||Math.abs(dx-px)+Math.abs(dy-py)>.001))wake();
  }
  addEventListener('scroll',scrollYChanged,{passive:true});
  addEventListener('resize',resize);
  addEventListener('pageshow',resize);
  document.addEventListener('visibilitychange',wake);
  player.addEventListener('close',wake);
  credits.addEventListener('close',wake);
  reduce.addEventListener('change',()=>{
    endHover();previews.forEach(stop);resize();
  });
  resize();updateGL();
  if('IntersectionObserver' in window){
    const reveal=new IntersectionObserver(entries=>{
      for(const e of entries)if(e.isIntersecting){e.target.classList.add('visible');reveal.unobserve(e.target)}
    },{rootMargin:'0px 0px -3% 0px'});
    for(const elem of all('.project,.section-top,.quote-grid,.contact-title,.contact-line')){
      elem.classList.add('reveal');reveal.observe(elem);
    }
  }
})();
