// app.js — Routeur principal et utilitaires globaux

// ─── ROUTER ──────────────────────────────────────────
const PAGES = {
  dashboard:   { title: 'Tableau de bord',          render: renderDashboard },
  personal:    { title: 'Informations personnelles', render: renderPersonal },
  accroches:   { title: 'Accroches & Titres',        render: renderAccroches },
  experiences: { title: 'Expériences professionnelles', render: renderExperiences },
  formations:  { title: 'Formations & Éducation',   render: renderFormations },
  competences: { title: 'Compétences',               render: renderCompetences },
  langues:     { title: 'Langues',                   render: renderLangues },
  divers:      { title: 'Informations complémentaires', render: renderDivers },
  composer:    { title: 'Composer un CV',            render: renderComposer },
  cvlist:      { title: 'Mes CV',                    render: renderCvList },
};

let currentPage = 'dashboard';

function navigate(page) {
  if (!PAGES[page]) return;
  currentPage = page;

  // Mise à jour sidebar
  document.querySelectorAll('.nav-link').forEach(l => {
    l.classList.toggle('active', l.dataset.page === page);
  });

  document.getElementById('pageTitle').textContent = PAGES[page].title;
  document.getElementById('topbarActions').innerHTML = '';
  document.getElementById('pageBody').innerHTML = '<div class="empty-state"><div class="empty-icon">⟳</div><p>Chargement…</p></div>';

  PAGES[page].render();
}

// Liens sidebar
document.querySelectorAll('.nav-link[data-page]').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    navigate(link.dataset.page);
  });
});

// ─── MODAL ───────────────────────────────────────────
const Modal = {
  open(title, bodyHtml, options = {}) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = bodyHtml;
    document.getElementById('modalOverlay').style.display = 'flex';
    if (options.onOpen) options.onOpen();
  },
  close() {
    document.getElementById('modalOverlay').style.display = 'none';
    document.getElementById('modalBody').innerHTML = '';
  }
};

document.getElementById('modalClose').addEventListener('click', Modal.close);
document.getElementById('modalOverlay').addEventListener('click', e => {
  if (e.target === document.getElementById('modalOverlay')) Modal.close();
});

// ─── TOAST ───────────────────────────────────────────
function toast(msg, type = 'success') {
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  document.getElementById('toastContainer').appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// ─── UTILS ───────────────────────────────────────────
function formatDate(str) {
  if (!str) return '';
  const [y, m] = str.split('-');
  const months = ['','jan.','fév.','mar.','avr.','mai','juin','juil.','août','sep.','oct.','nov.','déc.'];
  return `${months[+m] || m} ${y}`;
}

function dateRange(debut, fin, enCours) {
  const d = formatDate(debut) || '?';
  const f = enCours ? 'En cours' : (formatDate(fin) || '?');
  return `${d} – ${f}`;
}

function escHtml(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function el(sel) { return document.querySelector(sel); }
function els(sel) { return document.querySelectorAll(sel); }

// ─── TAGS WIDGET ─────────────────────────────────────
function initTagsEditor(container) {
  const inp = container.querySelector('.tag-input');
  inp.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ',') && inp.value.trim()) {
      e.preventDefault();
      addTag(container, inp.value.trim());
      inp.value = '';
    }
    if (e.key === 'Backspace' && !inp.value) {
      const pills = container.querySelectorAll('.tag-pill');
      if (pills.length) pills[pills.length-1].remove();
    }
  });
  container.addEventListener('click', () => inp.focus());
}

function addTag(container, text) {
  const pill = document.createElement('span');
  pill.className = 'tag-pill';
  pill.innerHTML = `${escHtml(text)} <span class="tag-remove" data-tag="${escHtml(text)}">✕</span>`;
  pill.querySelector('.tag-remove').addEventListener('click', () => pill.remove());
  container.insertBefore(pill, container.querySelector('.tag-input'));
}

function getTags(container) {
  return [...container.querySelectorAll('.tag-pill')].map(p => p.dataset?.tag || p.textContent.replace('✕','').trim());
}

function setTags(container, tags) {
  container.querySelectorAll('.tag-pill').forEach(p => p.remove());
  (tags || []).forEach(t => addTag(container, t));
}

// ─── STARS WIDGET ────────────────────────────────────
function initStars(container, value = 0) {
  const stars = container.querySelectorAll('.star');
  let current = value;
  function update(n) {
    current = n;
    stars.forEach((s, i) => s.classList.toggle('on', i < n));
  }
  update(value);
  stars.forEach((s, i) => {
    s.addEventListener('click', () => update(i + 1));
    s.addEventListener('mouseenter', () => stars.forEach((ss, ii) => ss.classList.toggle('on', ii <= i)));
    s.addEventListener('mouseleave', () => update(current));
  });
  container.getValue = () => current;
}

function starsHtml(value = 3) {
  return `<div class="stars-editor">${[1,2,3,4,5].map(i =>
    `<div class="star ${i <= value ? 'on' : ''}" title="${i}/5"></div>`).join('')}</div>`;
}

// ─── CONFIRM ─────────────────────────────────────────
function confirmDelete(name, onConfirm) {
  if (confirm(`Supprimer « ${name} » ? Cette action est irréversible.`)) {
    onConfirm();
  }
}

// ─── BOOT ─────────────────────────────────────────────
navigate('dashboard');
