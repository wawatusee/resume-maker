// pages/composer.js — avec gestion accroche/titre par CV (Option C)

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
  accroche_mode: 'libre',
  accroche_id: null,
  titre_libre: '',
  accroche_libre: '',
  sections: SECTION_DEFS.map(s => ({ type: s.type, visible: true, ids: [] }))
};

let composerData = {};

async function renderComposer() {
  document.getElementById('topbarActions').innerHTML = `
    <button class="btn btn-secondary" onclick="newComposer()">+ Nouveau</button>
    <button class="btn btn-secondary" onclick="loadCvInComposer()">📂 Charger un CV</button>
    <button class="btn btn-primary" onclick="saveComposer()">💾 Enregistrer sous…</button>
  `;

  const [exps, forms, comps, accroches] = await Promise.all([
    API.get('experiences'),
    API.get('formations'),
    API.get('competences'),
    API.get('accroches'),
  ]);
  composerData = { experiences: exps, formations: forms, competences: comps, accroches };

  renderComposerUI();
}

function renderComposerUI() {
  const body = document.getElementById('pageBody');
  const accroches = composerData.accroches || [];
  const isBib   = composerState.accroche_mode === 'bibliotheque';
  const isLibre = !isBib;

  const bibOptions = accroches.map(a =>
    `<option value="${a.id}" ${composerState.accroche_id === a.id ? 'selected' : ''}>
      ${escHtml(a.nom)} — ${escHtml(a.titre)}
    </option>`
  ).join('');

  let bibTitrePreview = '', bibTextePreview = '';
  if (isBib && composerState.accroche_id) {
    const found = accroches.find(a => a.id === composerState.accroche_id);
    if (found) { bibTitrePreview = found.titre; bibTextePreview = found.texte; }
  }

  body.innerHTML = `
    <div class="composer-layout">
      <div>

        <!-- Identité + Accroche fusionnées -->
        <div class="card" style="margin-bottom:16px">
          <div class="card-header">
            <span class="card-title">Identité du CV</span>
            <a href="#" class="text-muted text-sm" onclick="navigate('accroches');return false">Gérer les accroches →</a>
          </div>
          <div class="card-body">

            <div class="form-group" style="margin-bottom:12px">
              <label>Nom du CV *</label>
              <input type="text" id="cv_nom" value="${escHtml(composerState.nom)}" placeholder="Ex : CV Régisseur">
            </div>
            <div class="form-group" style="margin-bottom:16px">
              <label>Description interne</label>
              <input type="text" id="cv_desc" value="${escHtml(composerState.description)}" placeholder="Ex : Orienté production audiovisuelle">
            </div>

            <div style="border-top:1px solid var(--c-border);padding-top:16px">
              <div class="form-group" style="margin-bottom:12px">
                <label>✦ Titre &amp; Accroche</label>
                <select id="acc_select" onchange="onAccrocheSelect(this.value)">
                  <option value="">— Texte libre (saisie ci-dessous) —</option>
                  ${bibOptions}
                </select>
              </div>

              <div id="acc_bib_preview" style="${bibTitrePreview?'':'display:none'}">
                <div style="background:var(--c-bg);border:1px solid var(--c-border);border-radius:6px;padding:12px;margin-bottom:12px">
                  <div style="font-weight:600;font-size:13px;margin-bottom:5px">${escHtml(bibTitrePreview)}</div>
                  <div style="font-size:12.5px;color:var(--c-text2);line-height:1.5;font-style:italic">${escHtml(bibTextePreview)}</div>
                </div>
                <p class="text-muted text-sm" style="margin-bottom:12px">
                  💡 Pour modifier ce texte pour ce CV uniquement, utilisez la saisie libre ci-dessous.
                </p>
              </div>

              <div id="accroche_libre_panel" style="display:${!bibTitrePreview || isLibre?'block':'none'}">
                <div class="form-group" style="margin-bottom:10px">
                  <label>Titre personnalisé <span class="text-muted text-sm">(laissez vide pour utiliser celui de la bibliothèque)</span></label>
                  <input type="text" id="acc_titre_libre" value="${escHtml(composerState.titre_libre)}"
                    placeholder="Ex : Régisseur de plateau & logistique tournage">
                </div>
                <div class="form-group">
                  <label>Texte d'accroche personnalisé <span class="text-muted text-sm">(laissez vide pour utiliser celui de la bibliothèque)</span></label>
                  <textarea id="acc_texte_libre" rows="3"
                    placeholder="Laissez vide pour utiliser l'accroche sélectionnée ci-dessus…">${escHtml(composerState.accroche_libre)}</textarea>
                </div>
              </div>

              ${!accroches.length ? `<p class="text-muted text-sm" style="margin-top:4px">
                Bibliothèque vide — <a href="#" onclick="navigate('accroches');return false">créer des accroches →</a></p>` : ''}
            </div>

          </div>
        </div>

        <!-- Template -->
        <div class="card" style="margin-bottom:16px">
          <div class="card-header"><span class="card-title">Template visuel</span></div>
          <div class="card-body">
            <div class="template-selector">
              ${TEMPLATES.map(t => `
                <div class="template-opt ${composerState.template===t?'selected':''}"
                  data-tpl="${t}" onclick="selectTemplate('${t}')">
                  ${t.charAt(0).toUpperCase()+t.slice(1)}
                </div>`).join('')}
            </div>
          </div>
        </div>

        <!-- Sections -->
        <div class="card">
          <div class="card-header"><span class="card-title">Sections &amp; contenu</span></div>
          <div class="card-body">
            <div class="section-toggle-list" id="sectionToggles">
              ${composerState.sections.map(sec => renderSectionToggle(sec)).join('')}
            </div>
          </div>
        </div>

      </div>

      <!-- Prévisualisation -->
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
            <p class="text-muted text-sm" style="margin-bottom:12px">Enregistrez le CV avant d'exporter.</p>
            <div class="export-actions">
              <button class="btn btn-accent" onclick="exportPdf()">⬇ Exporter PDF</button>
              <button class="btn btn-secondary" onclick="exportWord()">⬇ Exporter Word</button>
              <button class="btn btn-secondary" onclick="openPreviewTab()">↗ Plein écran</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Init toggles
  document.querySelectorAll('.section-toggle input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', function() {
      const sec = composerState.sections.find(s => s.type === this.dataset.type);
      if (sec) sec.visible = this.checked;
      const panel = document.getElementById('panel_' + this.dataset.type);
      if (panel) panel.style.display = this.checked ? 'block' : 'none';
    });
  });

  document.querySelectorAll('.id-checkbox input').forEach(cb => {
    cb.addEventListener('change', function() {
      const sec = composerState.sections.find(s => s.type === this.dataset.type);
      if (!sec) return;
      if (!sec.ids) sec.ids = [];
      if (this.checked && !sec.ids.includes(this.dataset.id)) sec.ids.push(this.dataset.id);
      if (!this.checked) sec.ids = sec.ids.filter(x => x !== this.dataset.id);
    });
  });
}

function renderSectionToggle(sec) {
  const def = SECTION_DEFS.find(d => d.type === sec.type);
  if (!def) return '';
  let idsPanel = '';
  if (def.hasIds) {
    const items = composerData[def.file] || [];
    const currentIds = sec.ids || [];
    idsPanel = `
      <div class="section-ids-panel" id="panel_${sec.type}" style="display:${sec.visible?'block':'none'}">
        <p class="text-muted text-sm" style="margin-bottom:8px">Éléments à inclure :</p>
        <div class="id-checkbox-list">
          ${items.map(item => `
            <label class="id-checkbox">
              <input type="checkbox" data-type="${sec.type}" data-id="${item.id}"
                ${currentIds.includes(item.id) ? 'checked' : ''}>
              ${escHtml(def.idLabel(item))}
            </label>`).join('')}
          ${!items.length ? '<p class="text-muted text-sm">Aucun élément.</p>' : ''}
        </div>
      </div>`;
  }
  return `
    <div class="section-toggle">
      <div class="section-toggle-header">
        <span class="section-toggle-name">${def.label}</span>
        <label class="toggle-switch">
          <input type="checkbox" data-type="${sec.type}" ${sec.visible ? 'checked' : ''}>
          <span class="toggle-slider"></span>
        </label>
      </div>
      ${idsPanel}
    </div>`;
}

function switchAccrocheMode(mode) {
  composerState.accroche_mode = mode;
  const isBib = mode === 'bibliotheque';
  document.getElementById('accroche_bib_panel').style.display   = isBib ? 'block' : 'none';
  document.getElementById('accroche_libre_panel').style.display = isBib ? 'none'  : 'block';
}

function onAccrocheSelect(id) {
  composerState.accroche_id   = id || null;
  composerState.accroche_mode = id ? 'bibliotheque' : 'libre';

  const found   = (composerData.accroches || []).find(a => a.id === id);
  const preview = document.getElementById('acc_bib_preview');
  const librePanel = document.getElementById('accroche_libre_panel');

  if (found && preview) {
    // Afficher l'aperçu de l'accroche choisie
    preview.style.display = 'block';
    preview.innerHTML = `
      <div style="background:var(--c-bg);border:1px solid var(--c-border);border-radius:6px;padding:12px;margin-bottom:12px">
        <div style="font-weight:600;font-size:13px;margin-bottom:5px">${escHtml(found.titre)}</div>
        <div style="font-size:12.5px;color:var(--c-text2);line-height:1.5;font-style:italic">${escHtml(found.texte)}</div>
      </div>
      <p class="text-muted text-sm" style="margin-bottom:12px">
        💡 Pour adapter ce texte à ce CV uniquement, utilisez les champs ci-dessous.
      </p>`;
    // Vider les champs libres pour ne pas laisser une surcharge involontaire
    const tl = document.getElementById('acc_titre_libre');
    const al = document.getElementById('acc_texte_libre');
    if (tl && !tl.value) tl.placeholder = found.titre;
    if (al && !al.value) al.placeholder = found.texte.substring(0, 80) + '…';
  } else if (preview) {
    preview.style.display = 'none';
    // Remettre les placeholders par défaut
    const tl = document.getElementById('acc_titre_libre');
    const al = document.getElementById('acc_texte_libre');
    if (tl) tl.placeholder = 'Ex : Régisseur de plateau & logistique tournage';
    if (al) al.placeholder = 'Présentation personnalisée…';
  }

  // Toujours afficher les champs libres (pour surcharge optionnelle)
  if (librePanel) librePanel.style.display = 'block';
}

function preloadFromBib(id) {
  if (!id) return;
  const found = (composerData.accroches || []).find(a => a.id === id);
  if (!found) return;
  const tf = document.getElementById('acc_titre_libre');
  const ta = document.getElementById('acc_texte_libre');
  if (tf) tf.value = found.titre;
  if (ta) ta.value = found.texte;
  const sel = document.getElementById('acc_preload_select');
  if (sel) sel.value = '';
  toast('Accroche importée — modifiez-la librement');
}

function selectTemplate(tpl) {
  composerState.template = tpl;
  document.querySelectorAll('.template-opt').forEach(el => {
    el.classList.toggle('selected', el.dataset.tpl === tpl);
  });
}

function syncComposerState() {
  composerState.nom         = document.getElementById('cv_nom')?.value.trim()  || 'Mon CV';
  composerState.description = document.getElementById('cv_desc')?.value.trim() || '';

  // Nouveau modèle fusionné : acc_select + champs libres optionnels
  const accSelect  = document.getElementById('acc_select');
  const selectedId = accSelect?.value || null;

  // Si une accroche de bibliothèque est sélectionnée → mode bibliothèque
  // Les champs libres peuvent surcharger titre/texte si remplis
  if (selectedId) {
    composerState.accroche_mode = 'bibliotheque';
    composerState.accroche_id   = selectedId;
  } else {
    composerState.accroche_mode = 'libre';
    composerState.accroche_id   = null;
  }

  // Champs libres : toujours lus, servent de surcharge si remplis
  composerState.titre_libre    = document.getElementById('acc_titre_libre')?.value.trim()  || '';
  composerState.accroche_libre = document.getElementById('acc_texte_libre')?.value.trim() || '';

  document.querySelectorAll('.id-checkbox input').forEach(cb => {
    const sec = composerState.sections.find(s => s.type === cb.dataset.type);
    if (!sec) return;
    if (!sec.ids) sec.ids = [];
    if (cb.checked && !sec.ids.includes(cb.dataset.id)) sec.ids.push(cb.dataset.id);
    if (!cb.checked) sec.ids = sec.ids.filter(x => x !== cb.dataset.id);
  });
}

async function saveComposer() {
  syncComposerState();
  if (!composerState.nom) { toast('Nom du CV obligatoire', 'error'); return; }
  const cv = {
    id: composerState.id || 'cv_' + Date.now(),
    nom: composerState.nom,
    description: composerState.description,
    template: composerState.template,
    accroche_mode:  composerState.accroche_mode,
    accroche_id:    composerState.accroche_id,
    titre_libre:    composerState.titre_libre,
    accroche_libre: composerState.accroche_libre,
    sections: composerState.sections,
  };
  composerState.id = cv.id;
  const r = await API.saveCv(cv);
  if (r.ok) toast(`CV « ${cv.nom} » enregistré ✓`);
  else toast('Erreur : ' + r.error, 'error');
}

async function refreshPreview() {
  syncComposerState();
  if (!composerState.id) await saveComposer();
  else await API.saveCv({ id: composerState.id, nom: composerState.nom, description: composerState.description,
    template: composerState.template, accroche_mode: composerState.accroche_mode,
    accroche_id: composerState.accroche_id, titre_libre: composerState.titre_libre,
    accroche_libre: composerState.accroche_libre, sections: composerState.sections });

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
    id: null, nom: 'Nouveau CV', description: '', template: 'classic',
    accroche_mode: 'libre', accroche_id: null, titre_libre: '', accroche_libre: '',
    sections: SECTION_DEFS.map(s => ({ type: s.type, visible: true, ids: [] }))
  };
  renderComposerUI();
}

async function loadCvInComposer() {
  const list = await API.get('cv_list');
  if (!list.length) { toast('Aucun CV enregistré', 'error'); return; }
  Modal.open('Charger un CV', `
    <div class="item-list">
      ${list.map(cv => `
        <div class="item-row" style="cursor:pointer" onclick="loadCv('${cv.id}')">
          <div class="item-row-content">
            <div class="item-row-title">${escHtml(cv.nom)}</div>
            <div class="item-row-sub">${escHtml(cv.description||'')} · ${escHtml(cv.template)}</div>
          </div>
          <span class="badge">${escHtml(cv.date_modification||'')}</span>
        </div>`).join('')}
    </div>`);
}

async function loadCv(id) {
  const list = await API.get('cv_list');
  const cv   = list.find(c => c.id === id);
  if (!cv) return;
  const sections = SECTION_DEFS.map(def => {
    const existing = cv.sections?.find(s => s.type === def.type);
    return existing || { type: def.type, visible: false, ids: [] };
  });
  composerState = {
    ...cv, sections,
    accroche_mode:   cv.accroche_mode   || 'libre',
    accroche_id:     cv.accroche_id     || null,
    titre_libre:     cv.titre_libre     || '',
    accroche_libre:  cv.accroche_libre  || '',
  };
  Modal.close();
  renderComposerUI();
  toast(`CV « ${cv.nom} » chargé`);
}
