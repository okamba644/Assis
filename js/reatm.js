(function(){
  'use strict';
  var root=document.documentElement;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Thème clair / sombre ---------- */
  var btn=document.getElementById('themeToggle');
  var icon=btn.querySelector('#themeIcon use');
  var meta=document.getElementById('metaTheme');
  function apply(t){
    root.setAttribute('data-theme',t);
    icon.setAttribute('href',(t==='dark')?'#ic-sun':'#ic-moon');
    if(meta) meta.setAttribute('content',t==='dark'?'#000000':'#ffffff');
  }
  /* Une page peut imposer son thème : elle porte alors data-theme-lock.
     La préférence enregistrée n'est ni lue ni modifiée, et le bouton de
     bascule est retiré puisqu'il n'aurait aucun effet. */
  var verrou=root.getAttribute('data-theme-lock');
  if(verrou){
    apply(verrou);
    if(btn&&btn.parentNode)btn.parentNode.removeChild(btn);
  }else{
    var saved=root.getAttribute('data-theme')||'light';
    try{var ls=localStorage.getItem('reatm-theme');if(ls)saved=ls;}catch(e){}
    apply(saved);
    btn.addEventListener('click',function(){
      var next=root.getAttribute('data-theme')==='dark'?'light':'dark';
      apply(next);
      try{localStorage.setItem('reatm-theme',next);}catch(e){}
      btn.classList.remove('spin');void btn.offsetWidth;btn.classList.add('spin');
    });
  }

  /* ---------- Menu hamburger plein écran ---------- */
  var burger=document.getElementById('burger');
  var panel=document.getElementById('mobileNav');
  var lastFocus=null;

  function focusables(){
    return [burger].concat(Array.prototype.slice.call(
      panel.querySelectorAll('a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])')
    ));
  }
  function openNav(){
    lastFocus=document.activeElement;
    burger.classList.add('open');
    burger.setAttribute('aria-expanded','true');
    burger.setAttribute('aria-label','Fermer le menu');
    panel.classList.add('open');
    panel.setAttribute('aria-hidden','false');
    document.body.classList.add('no-scroll');
  }
  function closeNav(){
    burger.classList.remove('open');
    burger.setAttribute('aria-expanded','false');
    burger.setAttribute('aria-label','Ouvrir le menu');
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden','true');
    document.body.classList.remove('no-scroll');
    if(lastFocus&&lastFocus.focus)lastFocus.focus();
  }
  function isOpen(){return panel.classList.contains('open');}
  burger.addEventListener('click',function(){isOpen()?closeNav():openNav();});
  panel.querySelectorAll('a[href]').forEach(function(a){
    a.addEventListener('click',function(){if(a.getAttribute('href').charAt(0)==='#')closeNav();});
  });
  document.addEventListener('keydown',function(e){
    if(!isOpen())return;
    if(e.key==='Escape'){closeNav();return;}
    if(e.key==='Tab'){
      var f=focusables();
      if(!f.length)return;
      var first=f[0],last=f[f.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  var mq=window.matchMedia('(min-width:1081px)');
  function onBreak(){if(mq.matches&&isOpen())closeNav();}
  if(mq.addEventListener)mq.addEventListener('change',onBreak);
  else if(mq.addListener)mq.addListener(onBreak);

  /* ---------- Header au défilement + bouton flottant ---------- */
  var header=document.getElementById('header');
  var fab=document.getElementById('fab');
  var heroImg=document.querySelector('.hero-media .ph');
  var ticking=false;
  function onScroll(){
    var y=window.pageYOffset||document.documentElement.scrollTop;
    if(header)header.classList.toggle('scrolled',y>12);
    if(fab)fab.classList.toggle('show',y>600);
    if(heroImg&&!reduce)heroImg.style.setProperty('--par',(Math.min(y,520)*0.07).toFixed(1)+'px');
    ticking=false;
  }
  window.addEventListener('scroll',function(){
    if(!ticking){ticking=true;window.requestAnimationFrame(onScroll);}
  },{passive:true});
  onScroll();

  function toTop(){window.scrollTo({top:0,behavior:reduce?'auto':'smooth'});}
  if(fab)fab.addEventListener('click',toTop);
  var topBtn=document.getElementById('toTopFooter');
  if(topBtn)topBtn.addEventListener('click',toTop);

  /* ---------- « Accueil » ne doit rien laisser dans l'adresse ----------
     Un lien qui pointe vers la page déjà ouverte ne recharge rien : on
     remonte en douceur et l'adresse reste propre, sans fragment #top.
     Ouvert depuis le disque, un lien vers un dossier n'ouvre pas
     index.html tout seul : on complète alors le chemin. */
  (function(){
    var surDisque=(location.protocol==='file:');
    document.querySelectorAll('a[href]').forEach(function(a){
      var href=a.getAttribute('href');
      if(!href||href.charAt(0)==='#')return;
      if(surDisque){
        /* « ../ » comme « ../#contact » visent un dossier : sur disque il
           faut nommer le fichier, sinon le navigateur liste le répertoire. */
        var coupe=href.indexOf('#');
        var chemin=(coupe<0)?href:href.slice(0,coupe);
        var ancre=(coupe<0)?'':href.slice(coupe);
        if(chemin&&chemin.charAt(chemin.length-1)==='/')
          a.setAttribute('href',chemin+'index.html'+ancre);
      }
      var cible;
      try{cible=new URL(a.href,location.href);}catch(e){return;}
      if(cible.pathname!==location.pathname||cible.search!==location.search)return;
      a.addEventListener('click',function(e){
        if(e.metaKey||e.ctrlKey||e.shiftKey||e.button!==0)return;
        e.preventDefault();
        if(isOpen())closeNav();
        toTop();
        if(location.hash&&history.replaceState)
          history.replaceState(null,'',location.pathname+location.search);
      });
    });
  })();

  /* ---------- Révélations au défilement ---------- */
  /* reveal-raw : l'élément ne reçoit que la classe « in », sa mise en scène
   lui appartient. Utile quand l'animation porte sur ses enfants. */
  var items=document.querySelectorAll('.reveal,.reveal-x,.reveal-right,.reveal-zoom,.reveal-raw');
  if('IntersectionObserver' in window && !reduce){
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){
          var el=en.target;
          el.classList.add('in');
          io.unobserve(el);
          if(el.classList.contains('reveal-card')){
            var d=parseInt(getComputedStyle(el).transitionDelay,10)||0;
            setTimeout(function(){el.classList.remove('reveal-card','reveal');},1100+Math.abs(d));
          }
        }
      });
    },{threshold:.12,rootMargin:'0px 0px -8% 0px'});
    items.forEach(function(el){io.observe(el);});
  }else{
    items.forEach(function(el){el.classList.add('in');});
  }

  /* ---------- Effet 3D sur les cartes (pointeur fin uniquement) ---------- */
  var fine=window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if(fine&&!reduce){
    document.querySelectorAll('[data-tilt]').forEach(function(card){
      card.addEventListener('pointermove',function(e){
        var r=card.getBoundingClientRect();
        var px=(e.clientX-r.left)/r.width-.5;
        var py=(e.clientY-r.top)/r.height-.5;
        card.style.transform='translateY(-12px) perspective(1000px) rotateX('+(-py*6).toFixed(2)+'deg) rotateY('+(px*7).toFixed(2)+'deg)';
      });
      card.addEventListener('pointerleave',function(){card.style.transform='';});
    });
  }

  /* ---------- Newsletter (démo front) ---------- */
  var form=document.getElementById('newsForm');
  var note=document.getElementById('newsNote');
  if(form&&note)form.addEventListener('submit',function(e){
    e.preventDefault();
    var input=document.getElementById('newsEmail');
    var ok=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
    note.innerHTML=ok
      ? '<i class="fas fa-check-circle" style="color:#4ade80"></i> Merci ! Votre inscription est bien prise en compte.'
      : '<i class="fas fa-exclamation-circle" style="color:#e11b22"></i> Merci de saisir une adresse e-mail valide.';
    if(ok)form.reset();
  });

  /* ---------- Année courante ---------- */
  /* ---------- Hero : un seul cadre, les univers et les logos défilent ---------- */
  (function(){
    var gal=document.getElementById('hsMain');
    if(!gal)return;
    var slides=gal.querySelectorAll('.hs-slide');
    if(slides.length<2)return;
    var cap=document.getElementById('hsCap');
    var capNom=cap&&cap.querySelector('em');
    var i=0,t=1;
    /* Le nom vit dans le cadre et non dans le plan : un plan porte une
       transformation, donc son propre contexte d'empilement, et tout ce
       qu'il contient passerait sous le voile quoi qu'on fasse. */
    function sync(){
      var s=slides[i];
      gal.classList.toggle('on-mark',s.hasAttribute('data-mark'));
      gal.setAttribute('data-ent',s.getAttribute('data-ent')||'');
      if(!capNom)return;
      /* Un plan sans nom — la photo d'ouverture — n'affiche pas de cartouche. */
      var nom=s.getAttribute('data-nom')||'';
      cap.hidden=!nom;
      if(!nom)return;
      capNom.textContent=nom;
      cap.classList.remove('in');void cap.offsetWidth;cap.classList.add('in');
    }
    /* Un pas, dans un sens ou dans l'autre. Le reste du cadre n'a pas à savoir
       s'il vient du minuteur ou d'un clic. */
    function pas(sens){
      t=(t%4)+1;
      gal.classList.remove('tx-1','tx-2','tx-3','tx-4');
      gal.classList.add('tx-'+t);
      slides[i].classList.remove('is-on');
      i=(i+sens+slides.length)%slides.length;
      slides[i].classList.add('is-on');
      sync();
    }
    sync();
    /* Cliquer sur le plan affiché envoie directement vers la page de
       l'entité montrée (hors flèches de navigation). */
    var LIENS_ENT={studio:'studio/',academy:'academy/',store:'store/',production:'production/',events:'events/'};
    gal.style.cursor='pointer';
    gal.addEventListener('click',function(e){
      if(e.target.closest('.hs-nav'))return;
      var ent=slides[i].getAttribute('data-ent');
      var href=LIENS_ENT[ent];
      if(href)location.href=href;
    });
    /* Les flèches servent même quand l'animation est coupée : elles ne
       défilent pas toutes seules, elles répondent à une intention. */
    var minuteur=null;
    function relance(){
      if(reduce)return;
      if(minuteur)clearInterval(minuteur);
      minuteur=setInterval(function(){pas(1);},3000);
    }
    [['hsPrec',-1],['hsSuiv',1]].forEach(function(p){
      var b=document.getElementById(p[0]);
      if(!b)return;
      b.addEventListener('click',function(){pas(p[1]);relance();});
    });
    relance();
  })();

  /* ---------- Effet magnétique sur les boutons ----------
     L'anneau qui doublait le curseur du système a été retiré ; seul reste
     l'aimant, qui attire légèrement vers la souris le bouton survolé. */
  var finePointer=window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if(finePointer&&!reduce){
    document.addEventListener('pointermove',function(e){
      var m=e.target.closest&&e.target.closest('.btn,.icon-btn,.ucard-cta,.mnav-soc a,.f-soc a');
      if(m){
        var r=m.getBoundingClientRect();
        var dx=(e.clientX-(r.left+r.width/2))*.28, dy=(e.clientY-(r.top+r.height/2))*.28;
        m.style.transform='translate('+dx.toFixed(1)+'px,'+dy.toFixed(1)+'px)';
        m.__magnet=true;
      }
      document.querySelectorAll('.btn,.icon-btn,.ucard-cta').forEach(function(el){
        if(el!==m&&el.__magnet){el.style.transform='';el.__magnet=false;}
      });
    },{passive:true});
  }

  /* ---------- Visionneuse : plusieurs vues d'un même objet ----------
     Un déclencheur porte data-vues, la liste de ses images séparées par des
     barres verticales. La visionneuse est montée une seule fois et sert
     tous les déclencheurs de la page. */
  (function(){
    var ouvreurs=document.querySelectorAll('[data-vues]');
    if(!ouvreurs.length)return;

    var lb=document.createElement('div');
    lb.className='lb'; lb.hidden=true;
    lb.setAttribute('role','dialog'); lb.setAttribute('aria-modal','true');
    lb.setAttribute('aria-labelledby','lbTitre');
    lb.innerHTML=
      '<div class="lb-fond"></div><div class="lb-boite">'
      +'<h3 class="lb-titre" id="lbTitre"></h3>'
      +'<button class="lb-x" type="button" aria-label="Fermer la visionneuse">'
      +'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg></button>'
      +'<div class="lb-vue"><img alt=""/>'
      +'<button class="lb-nav lb-prec" type="button" aria-label="Vue précédente">'
      +'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
      +'<button class="lb-nav lb-suiv" type="button" aria-label="Vue suivante">'
      +'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
      +'</div><p class="lb-compte" role="status" aria-live="polite"></p><div class="lb-mini"></div></div>';
    document.body.appendChild(lb);

    var img=lb.querySelector('.lb-vue img'), titre=lb.querySelector('.lb-titre'),
        compte=lb.querySelector('.lb-compte'), mini=lb.querySelector('.lb-mini'),
        prec=lb.querySelector('.lb-prec'), suiv=lb.querySelector('.lb-suiv');
    var vues=[], i=0, nom='', rendu=null;

    function montre(n){
      i=(n+vues.length)%vues.length;
      img.src=vues[i];
      img.alt=nom+' — vue '+(i+1)+' sur '+vues.length;
      compte.textContent=(i+1)+' / '+vues.length;
      [].forEach.call(mini.children,function(b,k){b.setAttribute('aria-current',String(k===i));});
    }
    function ouvre(d){
      vues=d.getAttribute('data-vues').split('|').filter(Boolean);
      nom=d.getAttribute('data-nom')||'';
      titre.textContent=nom;
      mini.innerHTML='';
      /* une seule vue : les commandes de défilement n'auraient rien à faire */
      var plusieurs=vues.length>1;
      prec.hidden=suiv.hidden=!plusieurs;
      compte.hidden=!plusieurs;
      vues.forEach(function(u,k){
        if(!plusieurs)return;
        var b=document.createElement('button');
        b.type='button'; b.style.backgroundImage='url("'+u+'")';
        b.setAttribute('aria-label','Vue '+(k+1));
        b.addEventListener('click',function(){montre(k);});
        mini.appendChild(b);
      });
      montre(0);
      rendu=d;
      lb.hidden=false;
      document.body.classList.add('lb-ouvert');
      lb.querySelector('.lb-x').focus();
    }
    function ferme(){
      lb.hidden=true;
      document.body.classList.remove('lb-ouvert');
      if(rendu&&rendu.focus)rendu.focus();
      rendu=null;
    }
    [].forEach.call(ouvreurs,function(d){
      d.addEventListener('click',function(){ouvre(d);});
    });
    lb.querySelector('.lb-x').addEventListener('click',ferme);
    lb.querySelector('.lb-fond').addEventListener('click',ferme);
    prec.addEventListener('click',function(){montre(i-1);});
    suiv.addEventListener('click',function(){montre(i+1);});
    document.addEventListener('keydown',function(e){
      if(lb.hidden)return;
      if(e.key==='Escape')ferme();
      else if(e.key==='ArrowLeft'&&vues.length>1)montre(i-1);
      else if(e.key==='ArrowRight'&&vues.length>1)montre(i+1);
    });
  })();

  /* ---------- Arrivée sur une page : le voile de l'entité se retire ---------- */
  if(document.querySelector('.veil-in')){
    requestAnimationFrame(function(){
      setTimeout(function(){root.classList.add('tx-ready');},40);
    });
  }

  /* ---------- Retour arrière : rien de la transition ne doit subsister ----------
     Un navigateur qui restaure la page depuis son cache la rend telle qu'elle a
     été quittée, donc avec le calque plein écran de la transition encore posé.
     On nettoie à chaque affichage, y compris lors d'une restauration. */
  function clearTransition(){
    document.querySelectorAll('.tx-clone').forEach(function(el){
      if(el.parentNode)el.parentNode.removeChild(el);
    });
    document.body.classList.remove('no-scroll');
    root.classList.remove('tx-leaving');
    if(document.querySelector('.veil-in'))root.classList.add('tx-ready');
  }
  window.addEventListener('pageshow',clearTransition);
  window.addEventListener('popstate',clearTransition);

  /* ---------- Transition card → plein écran → page ---------- */
  function goTo(url){ window.location.href=url; }
  document.querySelectorAll('a[data-transition]').forEach(function(link){
    link.addEventListener('click',function(e){
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.button!==0)return;
      if(reduce)return;
      var card=link.closest('.ucard');
      if(!card)return;
      e.preventDefault();
      var media=card.querySelector('.ucard-media');
      var img=card.querySelector('.ucard-img');
      var r=media.getBoundingClientRect();
      var cs=getComputedStyle(card);
      var acc=(cs.getPropertyValue('--acc-img')||'#050505').trim();
      var label=link.getAttribute('data-label')||'';

      var clone=document.createElement('div');
      clone.className='tx-clone';
      clone.style.left=r.left+'px';clone.style.top=r.top+'px';
      clone.style.width=r.width+'px';clone.style.height=r.height+'px';
      clone.style.borderRadius='20px';
      clone.style.backgroundImage=getComputedStyle(img).backgroundImage;
      clone.style.setProperty('--tx-acc',acc);
      clone.innerHTML='<div class="tx-flood"></div><div class="tx-label">'+label+'</div>';
      document.body.appendChild(clone);
      document.body.classList.add('no-scroll');

      requestAnimationFrame(function(){
        clone.classList.add('go');
        clone.style.left='0px';clone.style.top='0px';
        clone.style.width='100vw';clone.style.height='100vh';
        clone.style.borderRadius='0px';
      });
      setTimeout(function(){goTo(link.href);},820);
    });
  });

  var yearEl=document.getElementById('year');
  if(yearEl)yearEl.textContent=new Date().getFullYear();
})();
