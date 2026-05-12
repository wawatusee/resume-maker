// pages/formations.js
async function renderFormations() {
  const list = await API.get('formations');

  document.getElementById('topbarActions').innerHTML = `
    <button class="btn btn-primary" onclick="openFormForm()">+ Ajouter une formation</button>
  `;

  const body = document.getElementById('pageBody');

  if (!list.length) {
    body.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">◉</div>
        <p class="empty-text">Aucune formation enregistrée</p>
        <button class="btn btn-primary" onclick="openFormForm()">+ Ajouter</button>
      </div>`;
    return;
  }

  body.innerHTML = `<div class="item-list" id="formList"></div>`;
  const container = document.getElementById('formList');

  list.forEach(f => {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.innerHTML = `
      <div class="item-row-content">
        <div class="item-row-title">${escHtml(f.diplome)} <span class="text-muted">— ${escHtml(f.etablissement)}</span></div>
        <div class="item-row-sub">
          ${dateRange(f.date_debut, f.date_fin, f.en_cours)}
          ${f.lieu ? ' · ' + escHtml(f.lieu) : ''}
        </div>
        ${f.matieres?.length ? `<div style="margin-top:6px">${f.matieres.map(m=>`<span class="badge">${escHtml(m)}</span>`).join(' ')}</div>` : ''}
      </div>
      <div class="item-row-actions">
        <button class="btn btn-secondary btn-sm" onclick="openFormForm('${f.id}')">✎ Modifier</button>
        <button class="btn btn-danger btn-sm" onclick="deleteForm('${f.id}','${escHtml(f.diplome)}')">✕</button>
      </div>`;
    container.appendChild(row);
  });
}

async function openFormForm(id) {
  const list = await API.get('formations');
  const f    = id ? list.find(x => x.id === id) : null;
  const isNew = !f;

  const html = `
    <div class="form-grid">
      <div class="form-group span2">
        <label>Diplôme / Intitulé *</label>
        <input type="text" id="ff_diplome" value="${escHtml(f?.diplome||'')}" placeholder="Ex : Licence Informatique">
      </div>
      <div class="form-group">
        <label>Établissement *</label>
        <input type="text" id="ff_etab" value="${escHtml(f?.etablissement||'')}">
      </div>
      <div class="form-group">
        <label>Lieu</label>
        <input type="text" id="ff_lieu" value="${escHtml(f?.lieu||'')}">
      </div>
      <div class="form-group">
        <label>Date de début</label>
        <input type="date" id="ff_debut" value="${f?.date_debut||''}">
      </div>
      <div class="form-group">
        <label>Date de fin</label>
        <input type="date" id="ff_fin" value="${f?.date_fin||''}" ${f?.en_cours?'disabled':''}>
      </div>
      <div class="form-group span2">
        <div class="form-check">
          <input type="checkbox" id="ff_encours" ${f?.en_cours?'checked':''}>
          <label for="ff_encours">Formation en cours</label>
        </div>
      </div>
      <div class="form-group">
        <label>Adresse</label>
        <input type="text" id="ff_adresse" value="${escHtml(f?.adresse||'')}">
      </div>
      <div class="form-group">
        <label>Site web</label>
        <input type="url" id="ff_web" value="${escHtml(f?.site_web||'')}">
      </div>
      <div class="form-group span2">
        <label>Description</label>
        <textarea id="ff_desc" rows="3">${escHtml(f?.description||'')}</textarea>
      </div>
      <div class="form-group span2">
        <label>Matières / Compétences acquises (Entrée pour ajouter)</label>
        <div class="tags-editor" id="ff_tags_editor">
          <input type="text" class="tag-input" placeholder="Ex : PHP, SQL, JavaScript…">
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="Modal.close()">Annuler</button>
      <button class="btn btn-primary" onclick="saveFormation('${id||''}')">💾 ${isNew?'Créer':'Enregistrer'}</button>
    </div>
  `;

  Modal.open(isNew ? 'Nouvelle formation' : 'Modifier la formation', html, {
    onOpen() {
      document.getElementById('ff_encours').addEventListener('change', function() {
        document.getElementById('ff_fin').disabled = this.checked;
        if (this.checked) document.getElementById('ff_fin').value = '';
      });
      const te = document.getElementById('ff_tags_editor');
      initTagsEditor(te);
      if (f?.matieres) setTags(te, f.matieres);
    }
  });
}

async function saveFormation(id) {
  const enCours = document.getElementById('ff_encours').checked;
  const item = {
    id:          id || await API.generateId('form'),
    diplome:     document.getElementById('ff_diplome').value.trim(),
    etablissement: document.getElementById('ff_etab').value.trim(),
    lieu:        document.getElementById('ff_lieu').value.trim(),
    date_debut:  document.getElementById('ff_debut').value,
    date_fin:    enCours ? null : document.getElementById('ff_fin').value || null,
    en_cours:    enCours,
    adresse:     document.getElementById('ff_adresse').value.trim(),
    site_web:    document.getElementById('ff_web').value.trim(),
    description: document.getElementById('ff_desc').value.trim(),
    matieres:    getTags(document.getElementById('ff_tags_editor')),
  };

  if (!item.diplome || !item.etablissement) {
    toast('Diplôme et établissement sont obligatoires', 'error');
    return;
  }

  const r = await API.saveItem('formations', item);
  if (r.ok) { Modal.close(); toast('Formation enregistrée ✓'); renderFormations(); }
  else toast('Erreur : ' + r.error, 'error');
}

async function deleteForm(id, name) {
  confirmDelete(name, async () => {
    const r = await API.deleteItem('formations', id);
    if (r.ok) { toast('Formation supprimée'); renderFormations(); }
    else toast('Erreur', 'error');
  });
}
