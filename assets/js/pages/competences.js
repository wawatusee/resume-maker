// pages/competences.js
async function renderCompetences() {
  const list = await API.get('competences');

  document.getElementById('topbarActions').innerHTML = `
    <button class="btn btn-primary" onclick="openCompForm()">+ Ajouter un groupe</button>
  `;

  const body = document.getElementById('pageBody');

  if (!list.length) {
    body.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">◇</div>
        <p class="empty-text">Aucun groupe de compétences</p>
        <button class="btn btn-primary" onclick="openCompForm()">+ Ajouter</button>
      </div>`;
    return;
  }

  body.innerHTML = `<div class="item-list" id="compList"></div>`;
  const container = document.getElementById('compList');

  list.forEach(cat => {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.style.flexDirection = 'column';
    row.style.alignItems = 'stretch';
    row.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <div class="item-row-title">◇ ${escHtml(cat.categorie)}</div>
        <div class="item-row-actions">
          <button class="btn btn-secondary btn-sm" onclick="openCompForm('${cat.id}')">✎ Modifier</button>
          <button class="btn btn-danger btn-sm" onclick="deleteComp('${cat.id}','${escHtml(cat.categorie)}')">✕</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 20px">
        ${(cat.competences||[]).map(c => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <span style="font-size:13px">${escHtml(c.nom)}</span>
            <div style="display:flex;gap:3px">
              ${[1,2,3,4,5].map(i => `<div style="width:10px;height:10px;border-radius:50%;background:${i<=c.niveau?'var(--c-accent)':'var(--c-border)'}"></div>`).join('')}
            </div>
          </div>`).join('')}
      </div>`;
    container.appendChild(row);
  });
}

async function openCompForm(id) {
  const list = await API.get('competences');
  const cat  = id ? list.find(c => c.id === id) : null;
  const isNew = !cat;
  const skills = cat?.competences || [{ nom: '', niveau: 3 }];

  function skillRows(skills) {
    return skills.map((s, i) => `
      <div class="comp-skill-row" data-idx="${i}">
        <input type="text" class="skill-nom" value="${escHtml(s.nom)}" placeholder="Nom de la compétence">
        <div class="stars-editor" data-level="${s.niveau}">
          ${[1,2,3,4,5].map(n => `<div class="star ${n<=s.niveau?'on':''}" data-n="${n}"></div>`).join('')}
        </div>
        <button class="btn btn-danger btn-sm skill-del" title="Supprimer">✕</button>
      </div>`).join('');
  }

  const html = `
    <div class="form-group" style="margin-bottom:16px">
      <label>Nom du groupe *</label>
      <input type="text" id="cf_categorie" value="${escHtml(cat?.categorie||'')}" placeholder="Ex : Développement Web">
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
      <label style="margin:0">Compétences</label>
      <button class="btn btn-secondary btn-sm" id="addSkillBtn">+ Ajouter</button>
    </div>
    <div id="skillRows">${skillRows(skills)}</div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="Modal.close()">Annuler</button>
      <button class="btn btn-primary" onclick="saveComp('${id||''}')">💾 ${isNew?'Créer':'Enregistrer'}</button>
    </div>
  `;

  Modal.open(isNew ? 'Nouveau groupe de compétences' : 'Modifier le groupe', html, {
    onOpen() {
      initStarsInModal();

      document.getElementById('addSkillBtn').addEventListener('click', () => {
        const container = document.getElementById('skillRows');
        const div = document.createElement('div');
        div.innerHTML = skillRows([{ nom: '', niveau: 3 }]);
        container.appendChild(div.firstElementChild);
        initStarsInModal();
      });

      document.getElementById('skillRows').addEventListener('click', e => {
        if (e.target.classList.contains('skill-del')) {
          e.target.closest('.comp-skill-row').remove();
        }
      });
    }
  });
}

function initStarsInModal() {
  document.querySelectorAll('.stars-editor').forEach(editor => {
    let level = parseInt(editor.dataset.level) || 3;
    const stars = editor.querySelectorAll('.star');

    function update(n) {
      level = n;
      editor.dataset.level = n;
      stars.forEach((s, i) => s.classList.toggle('on', i < n));
    }

    stars.forEach((s, i) => {
      s.onclick = () => update(i + 1);
      s.onmouseenter = () => stars.forEach((ss, ii) => ss.classList.toggle('on', ii <= i));
      s.onmouseleave = () => update(level);
    });
  });
}

async function saveComp(id) {
  const categorie = document.getElementById('cf_categorie').value.trim();
  if (!categorie) { toast('Nom du groupe obligatoire', 'error'); return; }

  const rows = document.querySelectorAll('#skillRows .comp-skill-row');
  const competences = [...rows].map(row => ({
    nom:    row.querySelector('.skill-nom').value.trim(),
    niveau: parseInt(row.querySelector('.stars-editor').dataset.level) || 1,
  })).filter(c => c.nom);

  const item = {
    id:         id || await API.generateId('comp'),
    categorie,
    competences,
  };

  const r = await API.saveItem('competences', item);
  if (r.ok) { Modal.close(); toast('Compétences enregistrées ✓'); renderCompetences(); }
  else toast('Erreur : ' + r.error, 'error');
}

async function deleteComp(id, name) {
  confirmDelete(name, async () => {
    const r = await API.deleteItem('competences', id);
    if (r.ok) { toast('Groupe supprimé'); renderCompetences(); }
    else toast('Erreur', 'error');
  });
}
