// pages/composer.js

const SECTION_DEFS = [
  { type: 'personal',    label: 'Informations personnelles', hasIds: false },
  { type: 'accroche',   label: 'Accroche / Profil',         hasIds: false },
  { type: 'experiences',label: 'Expériences professionnelles', hasIds: true, file: 'experiences', idLabel: exp => `${exp.poste} – ${exp.employeur}` },
  { type: 'formations', label: 'Formations & Éducation',    hasIds: true, file: 'formations',  idLabel: f => `${f.diplome} – ${f.etablissement}` },
  { type: 'competences',label: 'Compétences',               hasIds: true, file: 'competences', idLabel: c => c.categorie },
  { type: 'langues',    label: 'Langues',                   hasIds: false },
  { type: 'divers',     label: 'Informations complémentaires', hasIds: false },
];

const TEMPLATES = ['classic', 'modern', 'minimal'];

let composerState = {
  id: null,
  nom: 'Nouveau CV',
  description: '',
  template: 'classic',
  sections: SECTION_DEFS.map(s => ({
    type: s.type,
    visible: true,
    ids: [],
  }))
};

let composerData = {}; // cache des listes

async function renderComposer() {
  document.getElementById('topbarActions').innerHTML = `
    <button class="btn btn-secondary" onclick="newComposer()">+ Nouveau</button>
    <button class="btn btn-secondary" onclick="loadCvInComposer()">📂 Charger un CV</button>
    <button class="btn btn-primary" onclick="saveComposer()">💾 Enregistrer sous…</button>
  `;

  // Charger toutes les données
  const [exps, forms, comps] = await Promise.all([
    API.get('experiences'),
    API.get('formations'),
    API.get('competences'),
  ]);
  composerData = { experiences: exps, formations: forms, competences: comps };

  renderComposerUI();
}

function renderComposerUI() {
  const body = document.getElementById('pageBody');
  body.innerHTML = `
    <div class="composer-layout">
      <!-- Panneau gauche : configuration -->
      <div>
        <!-- Méta CV -->
        <div class="card" style="margin-bottom:16px">
          <div class="card-header"><span class="card-title">Identité du CV</span></div>
          <div class="card-body">
            <div class="form-group" style="margin-bottom:12px">
              <label>Nom du CV *</label>
              <input type="text" id="cv_nom" value="${escHtml(composerState.nom)}" placeholder="Ex : CV Régisseur">
            </div>
            <div class="form-group">
              <label>Description</label>
              <input type="text" id="cv_desc" value="${escHtml(composerState.description)}" placeholder="Ex : Orienté production audiovisuelle">
            </div>
          </div>
        </div>

        <!-- Template -->
        <div class="card" style="margin-bottom:16px">
          <div class="card-header"><span class="card-title">Template visuel</span></div>
          <div class="card-body">
            <div class="template-selector">
              ${TEMPLATES.map(t => `
                <div class="template-opt ${composerState.template===t?'selected':''}" data-tpl="${t}" onclick="selectTemplate('${t}')">
                  ${t.charAt(0).toUpperCase()+t.slice(1)}
                </div>`).join('')}
            </div>
          </div>
        </div>

        <!-- Sections -->
        <div class="card">
          <div class="card-header"><span class="card-title">Sections & contenu</span></div>
          <div class="card-body">
            <div class="section-toggle-list" id="sectionToggles">
              ${composerState.sections.map(sec => renderSectionToggle(sec)).join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- Panneau droit : prévisualisation -->
      <div>
        <div class="card">
          <div class="card-header">
            <span class="card-title">Aperçu</span>
            <button class="btn btn-secondary btn-sm" onclick="refreshPreview()">↺ Actualiser</button>
          </div>
          <div class="preview-frame" id="previewFrame">
            <div class="preview-placeholder">
              <div class="placeholder-icon">▣</div>
              <p>Cliquez sur "Aperçu" pour prévisualiser</p>
              <button class="btn btn-secondary" onclick="refreshPreview()">Générer l'aperçu</button>
            </div>
          </div>
        </div>

        <div class="card" style="margin-top:16px">
          <div class="card-header"><span class="card-title">Export</span></div>
          <div class="card-body">
            <p class="text-muted text-sm" style="margin-bottom:12px">
              Enregistrez le CV avant d'exporter. L'export utilise le HTML généré.
            </p>
            <div class="export-actions">
              <button class="btn btn-accent" onclick="exportPdf()">⬇ Exporter PDF</button>
              <button class="btn btn-secondary" onclick="exportWord()">⬇ Exporter Word</button>
              <button class="btn btn-secondary" onclick="openPreviewTab()">↗ Ouvrir en plein écran</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Init toggles
  document.querySelectorAll('.section-toggle input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', function() {
      const type = this.dataset.type;
      const sec  = composerState.sections.find(s => s.type === type);
      if (sec) sec.visible = this.checked;
      const panel = document.getElementById('panel_' + type);
      if (panel) panel.style.display = this.checked ? 'block' : 'none';
    });
  });

  // Init ID checkboxes
  document.querySelectorAll('.id-checkbox input').forEach(cb => {
    cb.addEventListener('change', function() {
      const type = this.dataset.type;
      const id   = this.dataset.id;
      const sec  = composerState.sections.find(s => s.type === type);
      if (!sec) return;
      if (!sec.ids) sec.ids = [];
      if (this.checked) {
        if (!sec.ids.includes(id)) sec.ids.push(id);
      } else {
        sec.ids = sec.ids.filter(x => x !== id);
      }
    });
  });
}

function renderSectionToggle(sec) {
  const def   = SECTION_DEFS.find(d => d.type === sec.type);
  if (!def) return '';

  let idsPanel = '';
  if (def.hasIds) {
    const items = composerData[def.file] || [];
    const currentIds = sec.ids || [];
    idsPanel = `
      <div class="section-ids-panel" id="panel_${sec.type}" style="display:${sec.visible?'block':'none'}">
        <p class="text-muted text-sm" style="margin-bottom:8px">Sélectionner les éléments à inclure :</p>
        <div class="id-checkbox-list">
          ${items.map(item => `
            <label class="id-checkbox">
              <input type="checkbox" data-type="${sec.type}" data-id="${item.id}" ${currentIds.includes(item.id)?'checked':''}>
              ${escHtml(def.idLabel(item))}
            </label>`).join('')}
          ${!items.length ? '<p class="text-muted text-sm">Aucun élément disponible.</p>' : ''}
        </div>
      </div>`;
  }

  return `
    <div class="section-toggle">
      <div class="section-toggle-header">
        <span class="section-toggle-name">${def.label}</span>
        <label class="toggle-switch">
          <input type="checkbox" data-type="${sec.type}" ${sec.visible?'checked':''}>
          <span class="toggle-slider"></span>
        </label>
      </div>
      ${idsPanel}
    </div>`;
}

function selectTemplate(tpl) {
  composerState.template = tpl;
  document.querySelectorAll('.template-opt').forEach(el => {
    el.classList.toggle('selected', el.dataset.tpl === tpl);
  });
}

function syncComposerState() {
  composerState.nom         = document.getElementById('cv_nom').value.trim() || 'Mon CV';
  composerState.description = document.getElementById('cv_desc').value.trim();

  // Sync IDs from checkboxes
  document.querySelectorAll('.id-checkbox input').forEach(cb => {
    const type = cb.dataset.type;
    const id   = cb.dataset.id;
    const sec  = composerState.sections.find(s => s.type === type);
    if (!sec) return;
    if (!sec.ids) sec.ids = [];
    if (cb.checked && !sec.ids.includes(id)) sec.ids.push(id);
    if (!cb.checked) sec.ids = sec.ids.filter(x => x !== id);
  });
}

async function saveComposer() {
  syncComposerState();
  if (!composerState.nom) { toast('Nom du CV obligatoire', 'error'); return; }

  const cv = {
    id:          composerState.id || 'cv_' + Date.now(),
    nom:         composerState.nom,
    description: composerState.description,
    template:    composerState.template,
    sections:    composerState.sections,
  };
  composerState.id = cv.id;

  const r = await API.saveCv(cv);
  if (r.ok) toast(`CV « ${cv.nom} » enregistré ✓`);
  else toast('Erreur : ' + r.error, 'error');
}

async function refreshPreview() {
  if (!composerState.id) {
    await saveComposer();
  }
  const frame = document.getElementById('previewFrame');
  frame.innerHTML = `<div class="preview-placeholder"><div class="placeholder-icon">⟳</div><p>Génération…</p></div>`;

  const r = await API.renderCv(composerState.id);
  if (!r.ok) { toast('Erreur de rendu', 'error'); return; }

  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'width:100%;height:600px;border:none;display:block';
  frame.innerHTML = '';
  frame.appendChild(iframe);
  iframe.contentDocument.open();
  iframe.contentDocument.write(r.html);
  iframe.contentDocument.close();
}

async function openPreviewTab() {
  if (!composerState.id) await saveComposer();
  window.open(`preview.php?cv_id=${composerState.id}`, '_blank');
}

async function exportPdf() {
  if (!composerState.id) await saveComposer();
  window.open(`export/pdf.php?cv_id=${composerState.id}`, '_blank');
}

async function exportWord() {
  if (!composerState.id) await saveComposer();
  window.location.href = `export/word.php?cv_id=${composerState.id}`;
}

function newComposer() {
  composerState = {
    id: null,
    nom: 'Nouveau CV',
    description: '',
    template: 'classic',
    sections: SECTION_DEFS.map(s => ({ type: s.type, visible: true, ids: [] }))
  };
  renderComposerUI();
}

async function loadCvInComposer() {
  const list = await API.get('cv_list');
  if (!list.length) { toast('Aucun CV enregistré', 'error'); return; }

  const html = `
    <div class="item-list">
      ${list.map(cv => `
        <div class="item-row" style="cursor:pointer" onclick="loadCv('${cv.id}')">
          <div class="item-row-content">
            <div class="item-row-title">${escHtml(cv.nom)}</div>
            <div class="item-row-sub">${escHtml(cv.description||'')} · ${escHtml(cv.template)}</div>
          </div>
          <span class="badge">${escHtml(cv.date_modification||'')}</span>
        </div>`).join('')}
    </div>
  `;
  Modal.open('Charger un CV', html);
}

async function loadCv(id) {
  const list = await API.get('cv_list');
  const cv   = list.find(c => c.id === id);
  if (!cv) return;

  // Merge sections avec les defs pour ajouter les manquantes
  const sections = SECTION_DEFS.map(def => {
    const existing = cv.sections?.find(s => s.type === def.type);
    return existing || { type: def.type, visible: false, ids: [] };
  });

  composerState = { ...cv, sections };
  Modal.close();
  renderComposerUI();
  toast(`CV « ${cv.nom} » chargé`);
}
