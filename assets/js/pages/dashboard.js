// pages/dashboard.js
async function renderDashboard() {
  const [exps, forms, comps, cvs] = await Promise.all([
    API.get('experiences'),
    API.get('formations'),
    API.get('competences'),
    API.get('cv_list'),
  ]);

  const body = document.getElementById('pageBody');
  body.innerHTML = `
    <div class="dashboard-grid">
      <div class="stat-card">
        <div class="stat-card-label">Expériences</div>
        <div class="stat-card-value">${Array.isArray(exps) ? exps.length : 0}</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-label">Formations</div>
        <div class="stat-card-value">${Array.isArray(forms) ? forms.length : 0}</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-label">Groupes de compétences</div>
        <div class="stat-card-value">${Array.isArray(comps) ? comps.length : 0}</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-label">CV composés</div>
        <div class="stat-card-value">${Array.isArray(cvs) ? cvs.length : 0}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">Démarrage rapide</span>
      </div>
      <div class="card-body">
        <div class="item-list">
          <div class="item-row" style="cursor:pointer" onclick="navigate('personal')">
            <div class="item-row-content">
              <div class="item-row-title">◎ Éditer mes informations personnelles</div>
              <div class="item-row-sub">Nom, coordonnées, photo, accroche</div>
            </div>
          </div>
          <div class="item-row" style="cursor:pointer" onclick="navigate('experiences')">
            <div class="item-row-content">
              <div class="item-row-title">◈ Gérer mes expériences</div>
              <div class="item-row-sub">Ajouter, modifier, supprimer des expériences professionnelles</div>
            </div>
          </div>
          <div class="item-row" style="cursor:pointer" onclick="navigate('composer')">
            <div class="item-row-content">
              <div class="item-row-title">▣ Composer un CV</div>
              <div class="item-row-sub">Assembler un CV ciblé, choisir un template, exporter</div>
            </div>
          </div>
          <div class="item-row" style="cursor:pointer" onclick="navigate('cvlist')">
            <div class="item-row-content">
              <div class="item-row-title">☰ Mes CV enregistrés</div>
              <div class="item-row-sub">Prévisualiser et exporter vos CV existants</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
