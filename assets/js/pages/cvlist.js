// pages/cvlist.js
async function renderCvList() {
  const list = await API.get('cv_list');

  document.getElementById('topbarActions').innerHTML = `
    <button class="btn btn-primary" onclick="navigate('composer')">+ Composer un CV</button>
  `;

  const body = document.getElementById('pageBody');

  if (!list.length) {
    body.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">☰</div>
        <p class="empty-text">Aucun CV enregistré</p>
        <button class="btn btn-primary" onclick="navigate('composer')">Composer mon premier CV</button>
      </div>`;
    return;
  }

  body.innerHTML = `<div class="cv-cards" id="cvCards"></div>`;
  const container = document.getElementById('cvCards');

  list.forEach(cv => {
    const card = document.createElement('div');
    card.className = 'cv-card';
    card.innerHTML = `
      <div>
        <div class="cv-card-name">${escHtml(cv.nom)}</div>
        <div class="cv-card-desc">${escHtml(cv.description || '—')}</div>
        <div class="cv-card-meta" style="margin-top:8px">
          Template : <strong>${escHtml(cv.template)}</strong> ·
          Modifié : ${escHtml(cv.date_modification || '?')}
        </div>
        <div style="margin-top:8px;display:flex;flex-wrap:wrap;">
          ${(cv.sections||[]).filter(s=>s.visible).map(s=>`<span class="badge" style="margin:2px">${escHtml(s.type)}</span>`).join('')}
        </div>
      </div>
      <div class="cv-card-actions">
        <button class="btn btn-secondary btn-sm" onclick="previewCvCard('${cv.id}')">👁 Aperçu</button>
        <button class="btn btn-secondary btn-sm" onclick="editCvCard('${cv.id}')">✎ Éditer</button>
        <button class="btn btn-accent btn-sm" onclick="exportPdfCard('${cv.id}')">PDF</button>
        <button class="btn btn-secondary btn-sm" onclick="exportWordCard('${cv.id}')">Word</button>
        <button class="btn btn-danger btn-sm" onclick="deleteCvCard('${cv.id}','${escHtml(cv.nom)}')">✕</button>
      </div>
    `;
    container.appendChild(card);
  });
}

async function previewCvCard(id) {
  const r = await API.renderCv(id);
  if (!r.ok) { toast('Erreur de rendu', 'error'); return; }

  Modal.open('Aperçu du CV', `
    <div style="background:#fff;border-radius:6px;overflow:hidden">
      <iframe id="previewIframe" style="width:100%;height:70vh;border:none"></iframe>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="Modal.close()">Fermer</button>
      <button class="btn btn-accent" onclick="exportPdfCard('${id}')">⬇ PDF</button>
      <button class="btn btn-secondary" onclick="exportWordCard('${id}')">⬇ Word</button>
      <a class="btn btn-secondary" href="preview.php?cv_id=${id}" target="_blank">↗ Plein écran</a>
    </div>
  `);

  // Injecter après ouverture
  setTimeout(() => {
    const iframe = document.getElementById('previewIframe');
    if (iframe) {
      iframe.contentDocument.open();
      iframe.contentDocument.write(r.html);
      iframe.contentDocument.close();
    }
  }, 50);
}

async function editCvCard(id) {
  // Charger dans le composer
  const list = await API.get('cv_list');
  const cv   = list.find(c => c.id === id);
  if (!cv) return;

  const SECTION_DEFS_TYPES = ['personal','accroche','experiences','formations','competences','langues','divers'];
  const sections = SECTION_DEFS_TYPES.map(type => {
    const existing = cv.sections?.find(s => s.type === type);
    return existing || { type, visible: false, ids: [] };
  });

  // Injecter dans composerState (défini dans composer.js)
  composerState.id          = cv.id;
  composerState.nom         = cv.nom;
  composerState.description = cv.description;
  composerState.template    = cv.template;
  composerState.sections    = sections;

  navigate('composer');
}

function exportPdfCard(id) {
  window.open(`export/pdf.php?cv_id=${id}`, '_blank');
}

function exportWordCard(id) {
  window.location.href = `export/word.php?cv_id=${id}`;
}

async function deleteCvCard(id, name) {
  confirmDelete(name, async () => {
    const r = await API.deleteCv(id);
    if (r.ok) { toast(`CV « ${name} » supprimé`); renderCvList(); }
    else toast('Erreur', 'error');
  });
}
