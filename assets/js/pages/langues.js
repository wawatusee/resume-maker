// pages/langues.js
const LEVELS = ['A1','A2','B1','B2','C1','C2'];
const LEVEL_COLS = [
  { key: 'comprehension_orale',    label: 'Compréhension orale' },
  { key: 'comprehension_ecrite',   label: 'Compréhension écrite' },
  { key: 'expression_orale_continu', label: 'Expression orale' },
  { key: 'interaction_orale',      label: 'Interaction orale' },
  { key: 'expression_ecrite',      label: 'Expression écrite' },
];

async function renderLangues() {
  const data = await API.get('langues');

  document.getElementById('topbarActions').innerHTML = `
    <button class="btn btn-primary" onclick="saveLangues()">💾 Enregistrer</button>
  `;

  const autres = data.autres || [];

  function levelSelect(id, val) {
    return `<select class="lang-level-select" id="${id}">
      ${LEVELS.map(l => `<option value="${l}" ${l===val?'selected':''}>${l}</option>`).join('')}
    </select>`;
  }

  function langRow(lang, i) {
    return `
      <tr data-lang-id="${lang.id||'new_'+i}">
        <td><input type="text" class="lang-nom" value="${escHtml(lang.langue||'')}" placeholder="Langue" style="width:120px"></td>
        ${LEVEL_COLS.map(c => `<td>${levelSelect(`ll_${lang.id||'new_'+i}_${c.key}`, lang[c.key]||'B1')}</td>`).join('')}
        <td><button class="btn btn-danger btn-sm lang-del">✕</button></td>
      </tr>`;
  }

  document.getElementById('pageBody').innerHTML = `
    <div class="card" style="margin-bottom:20px">
      <div class="card-header"><span class="card-title">Langue(s) maternelle(s)</span></div>
      <div class="card-body">
        <div class="form-group">
          <label>Séparer par une virgule</label>
          <input type="text" id="lang_maternelle" value="${escHtml((data.maternelle||[]).join(', '))}">
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">Autres langues (niveaux CECRL)</span>
        <button class="btn btn-secondary btn-sm" id="addLangBtn">+ Ajouter une langue</button>
      </div>
      <div class="card-body" style="overflow-x:auto">
        <table style="width:100%;border-collapse:collapse;min-width:700px" id="langTable">
          <thead>
            <tr style="background:var(--c-surface2)">
              <th style="padding:8px 10px;text-align:left;font-size:12px">Langue</th>
              ${LEVEL_COLS.map(c=>`<th style="padding:8px 10px;font-size:12px;text-align:center">${c.label}</th>`).join('')}
              <th></th>
            </tr>
          </thead>
          <tbody id="langBody">
            ${autres.map((l,i) => langRow(l, i)).join('')}
          </tbody>
        </table>
        <p class="text-muted text-sm" style="margin-top:10px">A1/A2 : base · B1/B2 : indépendant · C1/C2 : expérimenté</p>
      </div>
    </div>

    <div style="margin-top:20px;text-align:right">
      <button class="btn btn-primary" onclick="saveLangues()">💾 Enregistrer</button>
    </div>
  `;

  let newIdx = autres.length;

  document.getElementById('addLangBtn').addEventListener('click', () => {
    const tr = document.createElement('tr');
    tr.dataset.langId = 'new_' + newIdx;
    tr.innerHTML = langRow({ id: 'lang_' + Date.now(), langue: '', comprehension_orale:'B1', comprehension_ecrite:'B1', expression_orale_continu:'B1', interaction_orale:'B1', expression_ecrite:'B1' }, newIdx).replace(/<tr[^>]*>|<\/tr>/g,'');
    document.getElementById('langBody').appendChild(tr);
    newIdx++;
  });

  document.getElementById('langBody').addEventListener('click', e => {
    if (e.target.classList.contains('lang-del')) {
      e.target.closest('tr').remove();
    }
  });
}

async function saveLangues() {
  const maternelle = document.getElementById('lang_maternelle').value
    .split(',').map(s=>s.trim()).filter(Boolean);

  const rows = document.querySelectorAll('#langBody tr');
  const autres = [...rows].map((row, i) => {
    const nom = row.querySelector('.lang-nom')?.value.trim();
    if (!nom) return null;
    const obj = {
      id: row.dataset.langId || ('lang_' + i),
      langue: nom,
    };
    LEVEL_COLS.forEach(c => {
      const sel = row.querySelector(`[id$="_${c.key}"]`);
      obj[c.key] = sel ? sel.value : 'A1';
    });
    return obj;
  }).filter(Boolean);

  const r = await API.save('langues', { maternelle, autres });
  if (r.ok) toast('Langues enregistrées ✓');
  else toast('Erreur : ' + r.error, 'error');
}
