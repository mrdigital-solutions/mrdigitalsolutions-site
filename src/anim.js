import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import Lenis from 'lenis';
import { filtrerProjets } from './main.js';

gsap.registerPlugin(ScrollTrigger, SplitText, Flip);
gsap.defaults({ ease: 'expo.out', duration: 1 });

const html = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function demarrer() {
  const mm = gsap.matchMedia();
  let lenis = null;

  /* ═════ Partout (sauf mouvement réduit) ═════ */
  gsap.to('.progression', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  gsap.fromTo('.mot-geant span', { yPercent: 100 }, {
    yPercent: 0, ease: 'none',
    scrollTrigger: { trigger: '.mot-geant', start: 'top bottom', end: () => Math.min(ScrollTrigger.maxScroll(window), document.querySelector('.mot-geant').getBoundingClientRect().bottom + scrollY - innerHeight * 0.85), scrub: true },
  });

  $$('.compteur').forEach((el) => {
    const cible = Number(el.dataset.cible), o = { v: 0 };
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el, start: 'top 88%', once: true,
      onEnter: () => gsap.to(o, { v: cible, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } }),
    });
  });

  /* Filtres animés (GSAP Flip) */
  window.__filtreAnime = true;
  $('.filtres').addEventListener('click', (e) => {
    const b = e.target.closest('.filtre');
    if (!b || b.getAttribute('aria-pressed') === 'true') return;
    const etat = Flip.getState('.projet');
    filtrerProjets(b.dataset.filtre);
    Flip.from(etat, {
      duration: 0.7, ease: 'power3.inOut', absolute: true, scale: true,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1, duration: 0.6, delay: 0.15 }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.85, duration: 0.4 }),
      onComplete: () => {
        ScrollTrigger.refresh();
        const fen = $('.piste-fenetre');
        if (fen.scrollLeft) fen.scrollTo({ left: 0, behavior: 'smooth' });
        const st = ScrollTrigger.getById('piste');
        if (st && scrollY > st.start) (lenis ? lenis.scrollTo(st.start) : scrollTo(0, st.start));
      },
    });
  });

  /* ═════ Grand écran avec souris : l'expérience complète ═════ */
  mm.add('(min-width: 1024px) and (pointer: fine)', () => {
    /* Défilement fluide Lenis, synchronisé avec ScrollTrigger */
    lenis = new Lenis({ lerp: 0.1, anchors: { offset: -90 } });
    lenis.on('scroll', ScrollTrigger.update);
    const tic = (t) => lenis.raf(t * 1000);
    gsap.ticker.add(tic);
    gsap.ticker.lagSmoothing(0);
    html.classList.add('lenis');
    window.__lenis = lenis;

    /* Préchargement + entrée du hero */
    const titre = SplitText.create('.hero-titre', { type: 'words', mask: 'words', aria: 'auto' });
    const tl = gsap.timeline({ paused: true });
    if (html.classList.contains('pre')) {
      tl.to('.pre-barre i', { scaleX: 1, duration: 0.55, ease: 'power2.inOut' })
        .to('.prechargement', { clipPath: 'inset(0 0 100% 0)', duration: 0.75, ease: 'expo.inOut' }, '+=0.05')
        .add(() => html.classList.remove('pre'));
    }
    tl.from(titre.words, { yPercent: 115, rotate: 4, duration: 1.15, stagger: 0.055 }, html.classList.contains('pre') ? '-=0.45' : 0)
      .from('.hero-texte > *', { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, '-=0.8')
      .from('.hero-points li', { y: 14, autoAlpha: 0, scale: 0.9, duration: 0.7, stagger: 0.07, ease: 'back.out(2)' }, '-=0.6')
      .from('.scene-ordi', { y: 90, rotationX: 22, autoAlpha: 0, duration: 1.4, transformPerspective: 1200 }, '-=1.3')
      .from('.scene-tel', { y: 160, rotation: 6, autoAlpha: 0, duration: 1.3 }, '-=1.15')
      .from('.scene-icone', { scale: 0, rotation: -25, duration: 0.9, stagger: 0.09, ease: 'back.out(2.2)' }, '-=0.9');
    html.classList.remove('anim-attente');
    requestAnimationFrame(() => tl.play());

    /* Parallaxe à la souris : la scène et les taches de lumière suivent le pointeur */
    const couches = $$('.profondeur').map((el) => ({
      p: Number(el.dataset.p),
      x: gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3' }),
    }));
    const taches = $$('.tache').map((el, i) => ({
      x: gsap.quickTo(el, 'x', { duration: 2.4 + i * 0.4, ease: 'power2' }),
      y: gsap.quickTo(el, 'y', { duration: 2.4 + i * 0.4, ease: 'power2' }),
      f: [70, -50, 40][i],
    }));
    const scene = $('.hero-scene');
    const rotY = gsap.quickTo(scene, 'rotationY', { duration: 1.2, ease: 'power3' });
    const rotX = gsap.quickTo(scene, 'rotationX', { duration: 1.2, ease: 'power3' });
    const surHero = (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      couches.forEach((c) => { c.x(nx * 26 * c.p); c.y(ny * 20 * c.p); });
      taches.forEach((t) => { t.x(nx * t.f * 3); t.y(ny * t.f * 2); });
      rotY(nx * 8); rotX(-ny * 6);
    };
    let heroVisible = true;
    ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', onToggle: (s) => { heroVisible = s.isActive; } });
    const surBouge = (e) => { if (heroVisible) surHero(e); };
    addEventListener('pointermove', surBouge, { passive: true });

    gsap.to('.hero-scene', { yPercent: -14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero-titre', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* Curseur personnalisé */
    const curseur = $('.curseur');
    const px = gsap.quickTo('.curseur-point', 'x', { duration: 0.12, ease: 'power3' });
    const py = gsap.quickTo('.curseur-point', 'y', { duration: 0.12, ease: 'power3' });
    const ax = gsap.quickTo('.curseur-anneau', 'x', { duration: 0.5, ease: 'power3' });
    const ay = gsap.quickTo('.curseur-anneau', 'y', { duration: 0.5, ease: 'power3' });
    let premier = true;
    const bouge = (e) => {
      if (premier) { premier = false; gsap.set(['.curseur-point', '.curseur-anneau'], { x: e.clientX, y: e.clientY }); gsap.to(curseur, { autoAlpha: 1, duration: 0.3 }); }
      px(e.clientX); py(e.clientY); ax(e.clientX); ay(e.clientY);
    };
    const survol = (e) => {
      const t = e.target;
      curseur.classList.toggle('survol', !!t.closest('a, button, select, label'));
      curseur.classList.toggle('carte', !t.closest('a, button') && !!t.closest('.projet, .tuile'));
    };
    const sortie = () => gsap.to(curseur, { autoAlpha: 0, duration: 0.3 });
    const entree = () => gsap.to(curseur, { autoAlpha: 1, duration: 0.3 });
    addEventListener('pointermove', bouge, { passive: true });
    document.addEventListener('pointerover', survol);
    document.addEventListener('pointerleave', sortie);
    document.addEventListener('pointerenter', entree);

    /* Boutons magnétiques */
    const aimants = $$('.aimant').map((el) => {
      const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
      const y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
      const m = (e) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.32); y((e.clientY - r.top - r.height / 2) * 0.4); };
      const l = () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
      el.addEventListener('pointermove', m); el.addEventListener('pointerleave', l);
      return () => { el.removeEventListener('pointermove', m); el.removeEventListener('pointerleave', l); };
    });

    /* Services : projecteur qui suit la souris + légère inclinaison 3D */
    const tuiles = $$('.projecteur').map((el) => {
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.8, ease: 'power3' });
      const ry = gsap.quickTo(el, 'rotationY', { duration: 0.8, ease: 'power3' });
      gsap.set(el, { transformPerspective: 1100 });
      const m = (e) => {
        const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        el.style.setProperty('--mx', `${x}px`); el.style.setProperty('--my', `${y}px`);
        ry((x / r.width - 0.5) * 6); rx(-(y / r.height - 0.5) * 6);
      };
      const l = () => { rx(0); ry(0); };
      el.addEventListener('pointermove', m); el.addEventListener('pointerleave', l);
      return () => { el.removeEventListener('pointermove', m); el.removeEventListener('pointerleave', l); };
    });
    gsap.from('.tuile', { y: 80, autoAlpha: 0, duration: 1.2, stagger: 0.12, scrollTrigger: { trigger: '.bento', start: 'top 80%' } });

    /* Méthode : le titre reste en place, la ligne se dessine, les étapes s'allument une à une */
    gsap.to('.methode-ligne i', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.etapes', start: 'top 60%', end: 'bottom 60%', scrub: true } });
    $$('.etape').forEach((et) => {
      const plein = $('.plein', et);
      ScrollTrigger.create({
        trigger: et, start: 'top 62%', end: 'bottom 38%',
        onToggle: (s) => {
          et.classList.toggle('actif', s.isActive || s.progress === 1);
          gsap.to(plein, { opacity: s.isActive || s.direction === 1 ? 1 : 0, scale: s.isActive ? 1 : 0.92, duration: 0.6, transformOrigin: 'left bottom' });
        },
      });
    });

    return () => {
      removeEventListener('pointermove', surBouge); removeEventListener('pointermove', bouge);
      document.removeEventListener('pointerover', survol);
      document.removeEventListener('pointerleave', sortie); document.removeEventListener('pointerenter', entree);
      aimants.forEach((f) => f()); tuiles.forEach((f) => f());
      gsap.ticker.remove(tic); lenis.destroy(); lenis = null; window.__lenis = null; html.classList.remove('lenis');
      titre.revert();
    };
  });

  /* ═════ Réalisations : défilement horizontal épinglé ═════
     Seulement si l'écran est assez haut pour montrer les cartes en entier ;
     sinon les cartes passent en grille et défilent normalement. */
  mm.add('(min-width: 1024px) and (pointer: fine) and (min-height: 720px)', () => {
    html.classList.add('piste-epinglee');
    const piste = $('.piste');
    /* Épinglée centrée sous le menu (80 px) : pas de vide au-dessus ni en dessous */
    const epingle = $('.realisations-epingle');
    const distance = () => Math.max(1, piste.scrollWidth - innerWidth);
    const horiz = gsap.to(piste, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: { id: 'piste', trigger: epingle, start: () => `top ${Math.max(80, (innerHeight + 80 - epingle.offsetHeight) / 2)}px`, end: () => `+=${distance()}`, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
    });
    $$('.projet').forEach((p) => {
      gsap.from($('.projet-visuel img', p), {
        rotation: -12, scale: 0.7, ease: 'none',
        scrollTrigger: { trigger: p, containerAnimation: horiz, start: 'left right', end: 'left 45%', scrub: true },
      });
    });
    return () => html.classList.remove('piste-epinglee');
  });

  html.classList.remove('anim-attente');
}
