import './style.css';

const html = document.documentElement;
const calme = matchMedia('(prefers-reduced-motion: reduce)');

/* ───── Menu mobile plein écran ───── */
(() => {
  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu-mobile');
  const ouvrir = (o) => {
    document.body.classList.toggle('menu-ouvert', o);
    btn.setAttribute('aria-expanded', String(o));
    btn.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu');
    if (o) { menu.hidden = false; requestAnimationFrame(() => menu.querySelector('a').focus()); }
    else setTimeout(() => { if (!document.body.classList.contains('menu-ouvert')) menu.hidden = true; }, 700);
  };
  btn.addEventListener('click', () => ouvrir(!document.body.classList.contains('menu-ouvert')));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => ouvrir(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-ouvert')) { ouvrir(false); btn.focus(); }
  });
})();

/* ───── En-tête qui se rétracte, bouton WhatsApp flottant ───── */
(() => {
  const entete = document.querySelector('.entete');
  const wa = document.querySelector('.wa-flottant');
  const hero = document.querySelector('.hero');
  let dernier = 0, attente = false;
  const maj = () => {
    const y = scrollY;
    entete.classList.toggle('compact', y > 40);
    entete.classList.toggle('cache', y > 400 && y > dernier && !document.body.classList.contains('menu-ouvert'));
    dernier = y; attente = false;
  };
  addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
  entete.addEventListener('focusin', () => entete.classList.remove('cache'));
  new IntersectionObserver(([e]) => wa.classList.toggle('visible', !e.isIntersecting), { rootMargin: '-40% 0px 0px 0px' }).observe(hero);
})();

/* ───── Filtres des réalisations (sans animation ; l'animation Flip est ajoutée par anim.js) ───── */
export const filtrerProjets = (cle) => {
  document.querySelectorAll('.filtre').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtre === cle)));
  document.querySelectorAll('.projet').forEach((p) => p.classList.toggle('masque', cle !== 'tous' && !p.dataset.cat.split(' ').includes(cle)));
};
document.querySelector('.filtres').addEventListener('click', (e) => {
  const b = e.target.closest('.filtre');
  if (!b || window.__filtreAnime) return;
  filtrerProjets(b.dataset.filtre);
});

/* ───── Formulaire de contact : même envoi qu'avant, validation en direct ───── */
(() => {
  const f = document.getElementById('formContact');
  const etat = document.getElementById('formEtat');
  const succes = document.querySelector('.form-succes');
  const debut = Date.now();
  const msg = (t, c) => { etat.textContent = t; etat.className = 'form-etat ' + (c || ''); };
  const regles = {
    nom: (v) => v.trim().length >= 2,
    email: (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim()),
    message: (v) => v.trim().length >= 10,
  };
  const verifier = (nom, montrer) => {
    const el = f.elements[nom];
    const champ = el.closest('.champ');
    const ok = regles[nom](el.value);
    champ.classList.toggle('valide', ok);
    if (montrer || champ.classList.contains('erreur')) {
      champ.classList.toggle('erreur', !ok);
      el.setAttribute('aria-invalid', String(!ok));
    }
    return ok;
  };
  Object.keys(regles).forEach((n) => {
    const el = f.elements[n];
    el.addEventListener('input', () => {
      verifier(n, false);
      if (etat.classList.contains('err') && !f.querySelector('.champ.erreur')) msg('');
    });
    el.addEventListener('blur', () => { if (el.value) verifier(n, true); });
  });

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    const erreurs = Object.keys(regles).filter((n) => !verifier(n, true));
    if (erreurs.length) {
      const champ = f.elements[erreurs[0]].closest('.champ');
      champ.classList.remove('secoue'); void champ.offsetWidth; champ.classList.add('secoue');
      f.elements[erreurs[0]].focus();
      return msg(erreurs[0] === 'email' ? 'Vérifiez votre adresse e-mail.' : erreurs[0] === 'message' ? 'Votre message est un peu court.' : 'Indiquez votre nom.', 'err');
    }
    const b = f.querySelector('button[type=submit]');
    b.disabled = true; msg('Envoi en cours…');
    try {
      const r = await fetch('https://mygaragepro-verif.mrdigitalsolutions.workers.dev/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, duree: Date.now() - debut }),
      });
      const j = await r.json().catch(() => ({}));
      if (j.ok) {
        f.reset(); msg('');
        f.querySelectorAll('.champ').forEach((c) => c.classList.remove('valide', 'erreur'));
        f.hidden = true; succes.hidden = false; succes.focus();
      } else if (j.erreur === 'limite') msg('Trop de messages envoyés pour le moment. Réessayez plus tard ou écrivez-nous par e-mail.', 'err');
      else msg("Le message n'a pas pu partir. Réessayez, ou écrivez-nous par e-mail.", 'err');
    } catch { msg('Pas de connexion. Réessayez, ou écrivez-nous par e-mail.', 'err'); }
    b.disabled = false;
  });
  succes.querySelector('.form-nouveau').addEventListener('click', () => {
    succes.hidden = true; f.hidden = false; f.elements.nom.focus();
  });
})();

/* ───── Animations : chargées à part, jamais si l'utilisateur demande moins de mouvement ───── */
const lancer = () => import('./anim.js').then((m) => m.demarrer()).catch(() => html.classList.remove('anim-attente', 'pre'));
if (!calme.matches) {
  if (html.classList.contains('anim')) lancer();
  else {
    const auRepos = window.requestIdleCallback || ((cb) => setTimeout(cb, 1200));
    addEventListener('load', () => auRepos(lancer, { timeout: 2500 }), { once: true });
  }
}

/* Mentions légales : repliées, ouvertes au clic (ou via le lien #mentions) */
const btnMentions = document.querySelector('.pied-mentions');
const mentions = document.getElementById('mentions');
if (btnMentions && mentions) {
  const ouvrir = (oui, defiler) => {
    mentions.hidden = !oui;
    btnMentions.setAttribute('aria-expanded', String(oui));
    if (!oui || !defiler) return;
    requestAnimationFrame(() => {
      const l = window.__lenis;
      if (l) { l.resize(); l.scrollTo(document.documentElement.scrollHeight); return; }
      mentions.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'end' });
    });
  };
  btnMentions.addEventListener('click', () => ouvrir(mentions.hidden, true));
  const parAncre = () => { if (location.hash === '#mentions') ouvrir(true, true); };
  addEventListener('hashchange', parAncre);
  parAncre();
}
