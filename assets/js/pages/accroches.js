// pages/accroches.js
async function renderAccroches() {
  const list = await API.get('accroches');

  document.getElementById('topbarActions').innerHTML = `
    <button class="btn btn-primary" onclick="openAccrocheForm()">+ Nouvelle accroche</button>
  `;

  const body = document.getElementById('pageBody');

  if (!list.length) {
    body.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">✦</div>
        <p class="empty-text">Aucune accroche enregistrée</p>
        <button class="btn btn-primary" onclick="openAccrocheForm()">+ Créer une accroche</button>
      </div>`;
    return;
  }

  body.innerHTML = `<div class="item-list" id="accList"></div>`;
  const container = document.getElementById('accList');

  list.forEach(acc => {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.style.flexDirection = 'column';
    row.style.alignItems = 'stretch';
    row.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px">
        <div style="flex:1;min-width:0">
          <div class="item-row-title">✦ ${escHtml(acc.nom)}</div>
          <div class="item-row-sub" style="margin:4px 0;font-style:italic">${escHtml(acc.titre)}</div>
          <div style="font-size:13px;color:var(--c-text2);margin-top:6px;line-height:1.5;border-left:2px solid var(--c-border);padding-left:10px">
            ${escHtml(acc.texte)}
          </div>
        </div>
        <div class="item-row-actions" style="flex-shrink:0">
          <button class="btn btn-secondary btn-sm" onclick="openAccrocheForm('${acc.id}')">✎ Modifier</button>
          <button class="btn btn-danger btn-sm" onclick="deleteAccroche('${acc.id}','${escHtml(acc.nom)}')">✕</button>
        </div>
      </div>`;
    container.appendChild(row);
  });
}

async function openAccrocheForm(id) {
  const list = await API.get('accroches');
  const acc  = id ? list.find(a => a.id === id) : null;
  const isNew = !acc;

  const html = `
    <div class="form-grid full">
      <div class="form-group">
        <label>Nom de l'accroche (usage interne) *</label>
        <input type="text" id="af_nom" value="${escHtml(acc?.nom||'')}"
          placeholder="Ex : Accroche Régisseur, Accroche Développeur…">
      </div>
      <div class="form-group">
        <label>Titre / Fonction affiché dans le CV *</label>
        <input type="text" id="af_titre" value="${escHtml(acc?.titre||'')}"
          placeholder="Ex : Régisseur de plateau & logistique tournage">
      </div>
      <div class="form-group">
        <label>Texte d'accroche *</label>
        <textarea id="af_texte" rows="5"
          placeholder="Courte présentation orientée métier (3-5 lignes recommandées)…">${escHtml(acc?.texte||'')}</textarea>
        <span class="text-muted text-sm" id="af_count">0 caractères</span>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="Modal.close()">Annuler</button>
      <button class="btn btn-primary" onclick="saveAccroche('${id||''}')">
        💾 ${isNew ? 'Créer' : 'Enregistrer'}
      </button>
    </div>
  `;

  Modal.open(isNew ? 'Nouvelle accroche' : "Modifier l'accroche", html, {
    onOpen() {
      const ta = document.getElementById('af_texte');
      const counter = document.getElementById('af_count');
      const updateCount = () => counter.textContent = ta.value.length + ' caractères';
      updateCount();
      ta.addEventListener('input', updateCount);
    }
  });
}

async function saveAccroche(id) {
  const item = {
    id:    id || await API.generateId('acc'),
    nom:   document.getElementById('af_nom').value.trim(),
    titre: document.getElementById('af_titre').value.trim(),
    texte: document.getElementById('af_texte').value.trim(),
  };

  if (!item.nom || !item.titre || !item.texte) {
    toast('Tous les champs sont obligatoires', 'error');
    return;
  }

  const r = await API.saveItem('accroches', item);
  if (r.ok) {
    Modal.close();
    toast('Accroche enregistrée ✓');
    renderAccroches();
  } else {
    toast('Erreur : ' + r.error, 'error');
  }
}

async function deleteAccroche(id, name) {
  confirmDelete(name, async () => {
    const r = await API.deleteItem('accroches', id);
    if (r.ok) { toast('Accroche supprimée'); renderAccroches(); }
    else toast('Erreur', 'error');
  });
}
