(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vh = () => innerHeight;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const nav = document.getElementById('nav');

  /* split hero headline into words */
  document.querySelectorAll('.split').forEach(el=>{
    const walk = node => {
      [...node.childNodes].forEach(n=>{
        if(n.nodeType===3){
          const frag=document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(t=>{
            if(!t) return;
            if(/^\s+$/.test(t)){frag.appendChild(document.createTextNode(t));return;}
            const w=document.createElement('span');w.className='w';const i=document.createElement('span');i.textContent=t;w.appendChild(i);frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if(n.nodeType===1) walk(n);
      });
    };
    walk(el);
    el.querySelectorAll('.w>span').forEach((s,i)=>s.style.transitionDelay=(i*0.05)+'s');
  });

  /* dispatch words */
  const say = document.getElementById('say');
  (function(){
    const out=[];
    [...say.childNodes].forEach(n=>{
      if(n.nodeType===3){ n.textContent.split(/\s+/).filter(Boolean).forEach(t=>out.push(['',t])); }
      else out.push(['hl',n.textContent]);
    });
    say.innerHTML = out.map(([c,t])=>`<span class="${c}">${t}</span>`).join(' ');
  })();
  const sayWords=[...say.querySelectorAll('span')];

  /* reveal on view */
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.18,rootMargin:'0px 0px -6% 0px'});
  document.querySelectorAll('.rv,.reveal-img,.split').forEach(el=>io.observe(el));

  /* counters */
  const cio=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting) return; cio.unobserve(e.target);
    const el=e.target, end=+el.dataset.count, t0=performance.now(), d=reduce?0:1800;
    const tick=t=>{const p=d?clamp((t-t0)/d,0,1):1; el.textContent=Math.round(end*(1-Math.pow(1-p,3))).toLocaleString(); if(p<1) requestAnimationFrame(tick);};
    requestAnimationFrame(tick);
  }),{threshold:.6});
  document.querySelectorAll('[data-count]').forEach(el=>cio.observe(el));

  /* quotes rotate */
  const qs=[...document.querySelectorAll('.q')], qb=[...document.querySelectorAll('#qnav button')]; let qi=0, qt;
  const showQ=i=>{qi=i;qs.forEach((q,k)=>q.classList.toggle('on',k===i));qb.forEach((b,k)=>b.classList.toggle('on',k===i));};
  qb.forEach((b,i)=>b.onclick=()=>{showQ(i);clearInterval(qt);});
  qt=setInterval(()=>showQ((qi+1)%qs.length),7000);

  /* youtube click to play */
  const yv=document.getElementById('ytv');
  yv.addEventListener('click',()=>{ if(yv.querySelector('iframe')) return;
    yv.insertAdjacentHTML('beforeend',`<iframe src="https://www.youtube-nocookie.com/embed/${yv.dataset.id}?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Why Serve Source"></iframe>`);});

  /* hero video: hide poster once playing */
  const hv=document.getElementById('heroVid');
  hv.addEventListener('playing',()=>{document.querySelector('.hero .poster').style.opacity=0;});
  if(reduce){hv.pause();}

  const heroSec=document.querySelector('.hero'), frame=document.getElementById('heroFrame'), copy=document.getElementById('heroCopy'), after=document.getElementById('heroAfter');
  const disp=document.querySelector('.dispatch');
  const cards=[...document.querySelectorAll('.card')];
  const field=document.getElementById('field'), track=document.getElementById('track'), bar=document.getElementById('bar');
  const par=[...document.querySelectorAll('[data-speed]')];
  const spin=document.querySelector('[data-spin]');

  function sizeField(){
    const extra = track.scrollWidth - innerWidth;
    field.style.height = (vh() + Math.max(0,extra)) + 'px';
  }
  sizeField(); addEventListener('resize',sizeField); addEventListener('load',sizeField);

  function frameLoop(){
    const y=scrollY, H=vh();
    nav.classList.toggle('solid', y > heroSec.offsetHeight - H*1.05);

    if(!reduce){
      /* hero: video shrinks into a rounded frame */
      const hp=clamp(y/(heroSec.offsetHeight-H),0,1);
      const e=hp*hp*(3-2*hp);
      const ix=e*6, iy=e*9, ib=e*16;
      frame.style.clipPath=`inset(${iy*0.6}vh ${ix}vw ${ib}vh ${ix}vw round ${e*28}px)`;
      hv.style.transform=`scale(${1.12-e*0.12})`;
      copy.style.transform=`translateY(${-e*60}px)`;
      copy.style.opacity=1-clamp((hp-.35)/.4,0,1);
      after.style.opacity=clamp((hp-.55)/.3,0,1);

      /* dispatch words */
      const r=disp.getBoundingClientRect();
      const dp=clamp(-r.top/(disp.offsetHeight-H),0,1);
      const n=Math.round(dp*1.15*sayWords.length);
      sayWords.forEach((w,i)=>w.classList.toggle('on',i<n));

      /* stacked cards scale back as the next one arrives */
      cards.forEach((c,i)=>{
        const next=cards[i+1]; if(!next){c.style.transform='';return;}
        const nr=next.getBoundingClientRect(), cr=c.getBoundingClientRect();
        const p=clamp(1-(nr.top-cr.top)/cr.height,0,1);
        c.style.transform=`scale(${1-p*0.06})`; c.style.filter=`brightness(${1-p*0.25})`;
      });

      /* horizontal field */
      const fr=field.getBoundingClientRect();
      const extra=track.scrollWidth-innerWidth+innerWidth*0.04;
      const fp=clamp(-fr.top/(field.offsetHeight-H),0,1);
      track.style.transform=`translate3d(${-fp*Math.max(0,extra)}px,0,0)`;
      bar.style.width=(fp*100)+'%';
      track.querySelectorAll('.shot img').forEach(img=>{
        const b=img.parentElement.getBoundingClientRect();
        const c=(b.left+b.width/2-innerWidth/2)/innerWidth;
        img.style.transform=`translateX(${c*-40}px)`;
      });

      /* parallax */
      par.forEach(el=>{
        const b=el.parentElement.getBoundingClientRect();
        if(b.bottom<-200||b.top>H+200) return;
        const c=(b.top+b.height/2-H/2);
        el.style.transform=`translate3d(0,${c*-parseFloat(el.dataset.speed)}px,0)`;
      });
      if(spin) spin.style.transform=`rotate(${y*0.03}deg)`;
    }
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);
})();
