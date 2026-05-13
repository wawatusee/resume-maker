<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CV Manager</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Sora:wght@400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/app.css">
</head>
<body>

<div class="app-layout">

  <!-- SIDEBAR -->
  <nav class="sidebar">
    <div class="sidebar-logo">
      <span class="logo-icon">◈</span>
      <span class="logo-text">CV Manager</span>
    </div>
    <ul class="sidebar-nav">
      <li><a href="#" class="nav-link active" data-page="dashboard">
        <span class="nav-icon">⊞</span> Tableau de bord
      </a></li>
      <li class="nav-group-label">Données</li>
      <li><a href="#" class="nav-link" data-page="personal">
        <span class="nav-icon">◎</span> Informations personnelles
      </a></li>
      <li><a href="#" class="nav-link" data-page="accroches">
        <span class="nav-icon">✦</span> Accroches &amp; Titres
      </a></li>
      <li><a href="#" class="nav-link" data-page="experiences">
        <span class="nav-icon">◈</span> Expériences
      </a></li>
      <li><a href="#" class="nav-link" data-page="formations">
        <span class="nav-icon">◉</span> Formations
      </a></li>
      <li><a href="#" class="nav-link" data-page="competences">
        <span class="nav-icon">◇</span> Compétences
      </a></li>
      <li><a href="#" class="nav-link" data-page="langues">
        <span class="nav-icon">◈</span> Langues
      </a></li>
      <li><a href="#" class="nav-link" data-page="divers">
        <span class="nav-icon">◌</span> Divers
      </a></li>
      <li class="nav-group-label">CV</li>
      <li><a href="#" class="nav-link" data-page="composer">
        <span class="nav-icon">▣</span> Composer un CV
      </a></li>
      <li><a href="#" class="nav-link" data-page="cvlist">
        <span class="nav-icon">☰</span> Mes CV
      </a></li>
    </ul>
  </nav>

  <!-- MAIN -->
  <main class="main-content">
    <header class="topbar">
      <h1 class="page-title" id="pageTitle">Tableau de bord</h1>
      <div class="topbar-actions" id="topbarActions"></div>
    </header>
    <div class="page-body" id="pageBody">
      <!-- contenu injecté par JS -->
    </div>
  </main>

</div>

<!-- MODAL GÉNÉRIQUE -->
<div class="modal-overlay" id="modalOverlay" style="display:none">
  <div class="modal" id="modal">
    <div class="modal-header">
      <h2 class="modal-title" id="modalTitle"></h2>
      <button class="modal-close" id="modalClose">✕</button>
    </div>
    <div class="modal-body" id="modalBody"></div>
  </div>
</div>

<!-- TOAST -->
<div class="toast-container" id="toastContainer"></div>

<script src="assets/js/api.js"></script>
<script src="assets/js/pages/dashboard.js"></script>
<script src="assets/js/pages/accroches.js"></script>
<script src="assets/js/pages/personal.js"></script>
<script src="assets/js/pages/experiences.js"></script>
<script src="assets/js/pages/formations.js"></script>
<script src="assets/js/pages/competences.js"></script>
<script src="assets/js/pages/langues.js"></script>
<script src="assets/js/pages/divers.js"></script>
<script src="assets/js/pages/composer.js"></script>
<script src="assets/js/pages/cvlist.js"></script>
<script src="assets/js/app.js"></script>
</body>
</html>
