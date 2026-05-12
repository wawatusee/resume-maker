// pages/experiences.js
async function renderExperiences() {
  const list = await API.get('experiences');

  document.getElementById('topbarActions').innerHTML = `
    <button class="btn btn-primary" onclick="openExpForm()">+ Ajouter une expérience</button>
  `;

  const body = document.getElementById('pageBody');

  if (!list.length) {
    body.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">◈</div>
        <p class="empty-text">Aucune expérience enregistrée</p>
        <button class="btn btn-primary" onclick="openExpForm()">+ Ajouter</button>
      </div>`;
    return;
  }

  body.innerHTML = `<div class="item-list" id="expList"></div>`;
  const container = document.getElementById('expList');

  list.forEach(exp => {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.id = `exp-row-${exp.id}`;
    row.innerHTML = `
      <div class="item-row-content">
        <div class="item-row-title">${escHtml(exp.poste)} <span class="text-muted">— ${escHtml(exp.employeur)}</span></div>
        <div class="item-row-sub">
          ${dateRange(exp.date_debut, exp.date_fin, exp.en_cours)}
          ${exp.lieu ? ' · ' + escHtml(exp.lieu) : ''}
        </div>
        ${exp.tags?.length ? `<div style="margin-top:6px">${exp.tags.map(t=>`<span class="badge">${escHtml(t)}</span>`).join(' ')}</div>` : ''}
      </div>
      <div class="item-row-actions">
        <button class="btn btn-secondary btn-sm" onclick="openExpForm('${exp.id}')">✎ Modifier</button>
        <button class="btn btn-danger btn-sm" onclick="deleteExp('${exp.id}', '${escHtml(exp.poste)}')">✕</button>
      </div>`;
    container.appendChild(row);
  });
}

async function openExpForm(id) {
  const list = await API.get('experiences');
  const exp  = id ? list.find(e => e.id === id) : null;
  const isNew = !exp;

  const formHtml = `
    <div class="form-grid">
      <div class="form-group span2">
        <label>Intitulé du poste *</label>
        <input type="text" id="ef_poste" value="${escHtml(exp?.poste||'')}" placeholder="Ex : Régisseur de plateau">
      </div>
      <div class="form-group">
        <label>Employeur / Organisation *</label>
        <input type="text" id="ef_employeur" value="${escHtml(exp?.employeur||'')}">
      </div>
      <div class="form-group">
        <label>Lieu</label>
        <input type="text" id="ef_lieu" value="${escHtml(exp?.lieu||'')}">
      </div>
      <div class="form-group">
        <label>Date de début</label>
        <input type="date" id="ef_debut" value="${exp?.date_debut||''}">
      </div>
      <div class="form-group">
        <label>Date de fin</label>
        <input type="date" id="ef_fin" value="${exp?.date_fin||''}" ${exp?.en_cours?'disabled':''}>
      </div>
      <div class="form-group span2">
        <div class="form-check">
          <input type="checkbox" id="ef_encours" ${exp?.en_cours?'checked':''}>
          <label for="ef_encours">Poste actuel (en cours)</label>
        </div>
      </div>
      <div class="form-group span2">
        <label>Description / Missions</label>
        <textarea id="ef_desc" rows="4">${escHtml(exp?.description||'')}</textarea>
      </div>
      <div class="form-group span2">
        <label>Tags (appuyer sur Entrée pour ajouter)</label>
        <div class="tags-editor" id="ef_tags_editor">
          <input type="text" class="tag-input" placeholder="Ex : régie, tournage…">
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="Modal.close()">Annuler</button>
      <button class="btn btn-primary" onclick="saveExp('${id||''}')">💾 ${isNew?'Créer':'Enregistrer'}</button>
    </div>
  `;

  Modal.open(isNew ? 'Nouvelle expérience' : 'Modifier l\'expérience', formHtml, {
    onOpen() {
      // Toggle fin/encours
      document.getElementById('ef_encours').addEventListener('change', function() {
        document.getElementById('ef_fin').disabled = this.checked;
        if (this.checked) document.getElementById('ef_fin').value = '';
      });
      // Tags
      const te = document.getElementById('ef_tags_editor');
      initTagsEditor(te);
      if (exp?.tags) setTags(te, exp.tags);
    }
  });
}

async function saveExp(id) {
  const enCours = document.getElementById('ef_encours').checked;
  const item = {
    id:          id || await API.generateId('exp'),
    poste:       document.getElementById('ef_poste').value.trim(),
    employeur:   document.getElementById('ef_employeur').value.trim(),
    lieu:        document.getElementById('ef_lieu').value.trim(),
    date_debut:  document.getElementById('ef_debut').value,
    date_fin:    enCours ? null : document.getElementById('ef_fin').value || null,
    en_cours:    enCours,
    description: document.getElementById('ef_desc').value.trim(),
    tags:        getTags(document.getElementById('ef_tags_editor')),
  };

  if (!item.poste || !item.employeur) {
    toast('Poste et employeur sont obligatoires', 'error');
    return;
  }

  const r = await API.saveItem('experiences', item);
  if (r.ok) {
    Modal.close();
    toast('Expérience enregistrée ✓');
    renderExperiences();
  } else {
    toast('Erreur : ' + r.error, 'error');
  }
}

async function deleteExp(id, name) {
  confirmDelete(name, async () => {
    const r = await API.deleteItem('experiences', id);
    if (r.ok) { toast('Expérience supprimée'); renderExperiences(); }
    else toast('Erreur', 'error');
  });
}
