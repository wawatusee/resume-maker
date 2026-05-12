// pages/personal.js
async function renderPersonal() {
  const data = await API.get('personal');

  document.getElementById('topbarActions').innerHTML = `
    <button class="btn btn-primary" onclick="savePersonal()">💾 Enregistrer</button>
  `;

  document.getElementById('pageBody').innerHTML = `
    <div class="card">
      <div class="card-header"><span class="card-title">Identité</span></div>
      <div class="card-body">
        <div class="form-grid">
          <div class="form-group">
            <label>Nom complet</label>
            <input type="text" id="p_nom" value="${escHtml(data.nom||'')}">
          </div>
          <div class="form-group">
            <label>Date de naissance</label>
            <input type="text" id="p_dob" placeholder="JJ/MM/AAAA" value="${escHtml(data.date_naissance||'')}">
          </div>
          <div class="form-group">
            <label>Nationalité</label>
            <input type="text" id="p_nat" value="${escHtml(data.nationalite||'')}">
          </div>
          <div class="form-group">
            <label>Sexe</label>
            <input type="text" id="p_sex" value="${escHtml(data.sexe||'')}">
          </div>
          <div class="form-group">
            <label>Téléphone</label>
            <input type="tel" id="p_tel" value="${escHtml(data.telephone||'')}">
          </div>
          <div class="form-group">
            <label>Email</label>
            <input type="email" id="p_email" value="${escHtml(data.email||'')}">
          </div>
          <div class="form-group">
            <label>Site web</label>
            <input type="url" id="p_web" value="${escHtml(data.site_web||'')}">
          </div>
          <div class="form-group">
            <label>LinkedIn</label>
            <input type="url" id="p_linkedin" value="${escHtml(data.linkedin||'')}">
          </div>
          <div class="form-group">
            <label>URL Photo (chemin relatif ou URL)</label>
            <input type="text" id="p_photo" value="${escHtml(data.photo||'')}">
          </div>
        </div>
      </div>
    </div>

    <div class="card mt-20">
      <div class="card-header"><span class="card-title">Adresse</span></div>
      <div class="card-body">
        <div class="form-grid">
          <div class="form-group span2">
            <label>Rue</label>
            <input type="text" id="p_rue" value="${escHtml(data.adresse?.rue||'')}">
          </div>
          <div class="form-group">
            <label>Code postal</label>
            <input type="text" id="p_cp" value="${escHtml(data.adresse?.code_postal||'')}">
          </div>
          <div class="form-group">
            <label>Ville</label>
            <input type="text" id="p_ville" value="${escHtml(data.adresse?.ville||'')}">
          </div>
          <div class="form-group">
            <label>Pays</label>
            <input type="text" id="p_pays" value="${escHtml(data.adresse?.pays||'')}">
          </div>
        </div>
      </div>
    </div>

    <div class="card mt-20">
      <div class="card-header"><span class="card-title">Accroche / Profil</span></div>
      <div class="card-body">
        <div class="form-group">
          <label>Texte d'accroche</label>
          <textarea id="p_accroche" rows="4">${escHtml(data.accroche||'')}</textarea>
        </div>
        <div class="form-group mt-16">
          <label>Titre / Fonction principale</label>
          <input type="text" id="p_titre" value="${escHtml(data.titre||'')}">
        </div>
      </div>
    </div>

    <div style="margin-top:20px; text-align:right">
      <button class="btn btn-primary" onclick="savePersonal()">💾 Enregistrer</button>
    </div>
  `;
}

async function savePersonal() {
  const data = {
    nom:           document.getElementById('p_nom').value,
    titre:         document.getElementById('p_titre').value,
    date_naissance:document.getElementById('p_dob').value,
    nationalite:   document.getElementById('p_nat').value,
    sexe:          document.getElementById('p_sex').value,
    telephone:     document.getElementById('p_tel').value,
    email:         document.getElementById('p_email').value,
    site_web:      document.getElementById('p_web').value,
    linkedin:      document.getElementById('p_linkedin').value,
    photo:         document.getElementById('p_photo').value,
    accroche:      document.getElementById('p_accroche').value,
    adresse: {
      rue:         document.getElementById('p_rue').value,
      code_postal: document.getElementById('p_cp').value,
      ville:       document.getElementById('p_ville').value,
      pays:        document.getElementById('p_pays').value,
    }
  };
  const r = await API.save('personal', data);
  if (r.ok) toast('Informations personnelles enregistrées ✓');
  else toast('Erreur : ' + r.error, 'error');
}
