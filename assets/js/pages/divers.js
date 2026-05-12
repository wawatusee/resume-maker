// pages/divers.js
async function renderDivers() {
  const data = await API.get('divers');

  document.getElementById('topbarActions').innerHTML = `
    <button class="btn btn-primary" onclick="saveDivers()">💾 Enregistrer</button>
  `;

  document.getElementById('pageBody').innerHTML = `
    <div class="card" style="margin-bottom:20px">
      <div class="card-header"><span class="card-title">Permis de conduire</span></div>
      <div class="card-body">
        <div class="form-group">
          <label>Permis (séparés par une virgule)</label>
          <input type="text" id="d_permis" value="${escHtml((data.permis||[]).join(', '))}" placeholder="Ex : A1, B, C">
        </div>
      </div>
    </div>

    <div class="card" style="margin-bottom:20px">
      <div class="card-header"><span class="card-title">Centres d'intérêt</span></div>
      <div class="card-body">
        <div class="form-group">
          <label>Loisirs / Passions (Entrée pour ajouter)</label>
          <div class="tags-editor" id="d_interets_editor">
            <input type="text" class="tag-input" placeholder="Ex : Photographie, Randonnée…">
          </div>
        </div>
      </div>
    </div>

    <div class="card" style="margin-bottom:20px">
      <div class="card-header">
        <span class="card-title">Références professionnelles</span>
        <button class="btn btn-secondary btn-sm" id="addRefBtn">+ Ajouter</button>
      </div>
      <div class="card-body">
        <div id="refList"></div>
      </div>
    </div>

    <div style="text-align:right">
      <button class="btn btn-primary" onclick="saveDivers()">💾 Enregistrer</button>
    </div>
  `;

  // Centres d'intérêt
  const te = document.getElementById('d_interets_editor');
  initTagsEditor(te);
  if (data.centres_interet) setTags(te, data.centres_interet);

  // Références
  renderRefs(data.references || []);

  document.getElementById('addRefBtn').addEventListener('click', () => {
    const refs = getCurrentRefs();
    refs.push({ nom: '', poste: '', email: '', telephone: '' });
    renderRefs(refs);
  });
}

function renderRefs(refs) {
  const container = document.getElementById('refList');
  if (!refs.length) {
    container.innerHTML = `<p class="text-muted text-sm">Aucune référence ajoutée.</p>`;
    return;
  }
  container.innerHTML = refs.map((r, i) => `
    <div class="item-row" style="margin-bottom:10px;flex-direction:column;align-items:stretch" data-ref-idx="${i}">
      <div style="display:flex;justify-content:flex-end;margin-bottom:8px">
        <button class="btn btn-danger btn-sm ref-del" data-idx="${i}">✕ Supprimer</button>
      </div>
      <div class="form-grid">
        <div class="form-group">
          <label>Nom</label>
          <input type="text" class="ref-nom" value="${escHtml(r.nom||'')}">
        </div>
        <div class="form-group">
          <label>Poste / Société</label>
          <input type="text" class="ref-poste" value="${escHtml(r.poste||'')}">
        </div>
        <div class="form-group">
          <label>Email</label>
          <input type="email" class="ref-email" value="${escHtml(r.email||'')}">
        </div>
        <div class="form-group">
          <label>Téléphone</label>
          <input type="tel" class="ref-tel" value="${escHtml(r.telephone||'')}">
        </div>
      </div>
    </div>`).join('');

  container.querySelectorAll('.ref-del').forEach(btn => {
    btn.addEventListener('click', () => {
      const refs = getCurrentRefs();
      refs.splice(parseInt(btn.dataset.idx), 1);
      renderRefs(refs);
    });
  });
}

function getCurrentRefs() {
  return [...document.querySelectorAll('#refList [data-ref-idx]')].map(row => ({
    nom:       row.querySelector('.ref-nom')?.value || '',
    poste:     row.querySelector('.ref-poste')?.value || '',
    email:     row.querySelector('.ref-email')?.value || '',
    telephone: row.querySelector('.ref-tel')?.value || '',
  }));
}

async function saveDivers() {
  const data = {
    permis: document.getElementById('d_permis').value
      .split(',').map(s=>s.trim()).filter(Boolean),
    centres_interet: getTags(document.getElementById('d_interets_editor')),
    references: getCurrentRefs().filter(r => r.nom),
  };

  const r = await API.save('divers', data);
  if (r.ok) toast('Informations complémentaires enregistrées ✓');
  else toast('Erreur : ' + r.error, 'error');
}
