<?php
// preview.php — Rendu HTML d'un CV en plein écran
$cv_id = preg_replace('/[^a-z0-9_]/', '', strtolower($_GET['cv_id'] ?? ''));
if (!$cv_id) { http_response_code(400); echo 'CV ID manquant'; exit; }

// Réutiliser la logique de api.php
define('DATA_DIR', __DIR__ . '/data/');

function read_json($name) {
    $path = DATA_DIR . $name . '.json';
    if (!file_exists($path)) return [];
    return json_decode(file_get_contents($path), true) ?? [];
}

function format_date($date_str) {
    if (!$date_str) return '';
    $d = DateTime::createFromFormat('Y-m-d', $date_str);
    if (!$d) return htmlspecialchars($date_str);
    $months = ['','jan.','fév.','mar.','avr.','mai','juin','juil.','août','sep.','oct.','nov.','déc.'];
    return $months[(int)$d->format('n')] . ' ' . $d->format('Y');
}

$cv_list = read_json('cv_list');
$cv      = null;
foreach ($cv_list as $c) { if ($c['id'] === $cv_id) { $cv = $c; break; } }
if (!$cv) { http_response_code(404); echo 'CV introuvable'; exit; }

$personal    = read_json('personal');
$experiences = read_json('experiences');
$formations  = read_json('formations');
$competences = read_json('competences');
$langues     = read_json('langues');
$divers      = read_json('divers');

$exp_map  = array_column($experiences, null, 'id');
$form_map = array_column($formations,  null, 'id');
$comp_map = array_column($competences, null, 'id');

// Résoudre titre et accroche selon le mode du CV
$accroches  = read_json('accroches');
$acc_map    = array_column($accroches, null, 'id');
$cv_titre    = $personal['titre']    ?? '';
$cv_accroche = $personal['accroche'] ?? '';

$mode = $cv['accroche_mode'] ?? 'libre';
if ($mode === 'bibliotheque' && !empty($cv['accroche_id'])) {
    $acc = $acc_map[$cv['accroche_id']] ?? null;
    if ($acc) {
        $cv_titre    = $acc['titre'] ?? $cv_titre;
        $cv_accroche = $acc['texte'] ?? $cv_accroche;
    }
}
// Les champs libres surchargent toujours si remplis
if (!empty($cv['titre_libre']))    $cv_titre    = $cv['titre_libre'];
if (!empty($cv['accroche_libre'])) $cv_accroche = $cv['accroche_libre'];

$template = $cv['template'] ?? 'classic';
?>
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CV – <?= htmlspecialchars($personal['nom'] ?? '') ?></title>
  <link rel="stylesheet" href="templates/<?= htmlspecialchars($template) ?>.css">
  <link rel="stylesheet" href="templates/print.css" media="print">
  <style>
    .preview-topbar {
      position: fixed; top: 0; left: 0; right: 0;
      background: #1a1a2e; color: #fff;
      display: flex; align-items: center; gap: 12px;
      padding: 10px 20px; z-index: 1000;
      font-family: sans-serif; font-size: 14px;
      box-shadow: 0 2px 8px rgba(0,0,0,.4);
    }
    .preview-topbar a, .preview-topbar button {
      background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.2);
      color: #fff; padding: 5px 12px; border-radius: 5px;
      text-decoration: none; cursor: pointer; font-size: 13px;
    }
    .preview-topbar button:hover, .preview-topbar a:hover { background: rgba(255,255,255,.2); }
    .preview-topbar .spacer { flex: 1; }
    body.cv-page { margin-top: 56px; }
    @media print { .preview-topbar { display: none; } body.cv-page { margin-top: 0; } }
  </style>
</head>
<body class="cv-page">

<div class="preview-topbar no-print">
  <span>📄 <?= htmlspecialchars($cv['nom']) ?></span>
  <span class="spacer"></span>
  <a href="export/pdf.php?cv_id=<?= $cv_id ?>">⬇ PDF</a>
  <a href="export/word.php?cv_id=<?= $cv_id ?>">⬇ Word</a>
  <button onclick="window.print()">🖨 Imprimer</button>
  <a href="index.php">← Retour</a>
</div>

<?php foreach ($cv['sections'] as $section): ?>
  <?php if (!($section['visible'] ?? true)) continue; ?>

  <?php if ($section['type'] === 'personal'): ?>
  <header class="cv-header">
    <?php if (!empty($personal['photo'])): ?>
    <img class="cv-photo" src="<?= htmlspecialchars($personal['photo']) ?>" alt="Photo">
    <?php endif; ?>
    <div class="cv-identity">
      <h1 class="cv-name"><?= htmlspecialchars($personal['nom'] ?? '') ?></h1>
      <?php if (!empty($cv_titre)): ?>
      <div style="margin-bottom:8px;font-style:italic;opacity:.85"><?= htmlspecialchars($cv_titre) ?></div>
      <?php endif; ?>
      <div class="cv-contact-grid">
        <?php if (!empty($personal['date_naissance'])): ?>
        <span><strong>Né(e) le&nbsp;:</strong> <?= htmlspecialchars($personal['date_naissance']) ?></span>
        <?php endif; ?>
        <?php if (!empty($personal['nationalite'])): ?>
        <span><strong>Nationalité&nbsp;:</strong> <?= htmlspecialchars($personal['nationalite']) ?></span>
        <?php endif; ?>
        <?php if (!empty($personal['telephone'])): ?>
        <span><strong>Tél.&nbsp;:</strong> <?= htmlspecialchars($personal['telephone']) ?></span>
        <?php endif; ?>
        <?php if (!empty($personal['email'])): ?>
        <span><strong>Email&nbsp;:</strong> <a href="mailto:<?= htmlspecialchars($personal['email']) ?>"><?= htmlspecialchars($personal['email']) ?></a></span>
        <?php endif; ?>
        <?php if (!empty($personal['adresse'])): $a = $personal['adresse']; ?>
        <span><strong>Adresse&nbsp;:</strong> <?= htmlspecialchars("{$a['rue']}, {$a['code_postal']} {$a['ville']}, {$a['pays']}") ?></span>
        <?php endif; ?>
        <?php if (!empty($personal['site_web'])): ?>
        <span><strong>Web&nbsp;:</strong> <a href="<?= htmlspecialchars($personal['site_web']) ?>"><?= htmlspecialchars($personal['site_web']) ?></a></span>
        <?php endif; ?>
        <?php if (!empty($personal['linkedin'])): ?>
        <span><strong>LinkedIn&nbsp;:</strong> <a href="<?= htmlspecialchars($personal['linkedin']) ?>"><?= htmlspecialchars($personal['linkedin']) ?></a></span>
        <?php endif; ?>
      </div>
    </div>
  </header>

  <?php elseif ($section['type'] === 'accroche'): ?>
  <section class="cv-section cv-accroche">
    <h2 class="cv-section-title">Profil</h2>
    <p><?= htmlspecialchars($cv_accroche) ?></p>
  </section>

  <?php elseif ($section['type'] === 'experiences'): ?>
  <section class="cv-section cv-experiences">
    <h2 class="cv-section-title">Expérience professionnelle</h2>
    <?php $ids = !empty($section['ids']) ? $section['ids'] : array_column($experiences, 'id'); ?>
    <?php foreach ($ids as $id): ?>
      <?php $exp = $exp_map[$id] ?? null; if (!$exp) continue; ?>
      <div class="cv-item">
        <div class="cv-item-header">
          <div class="cv-item-title">
            <strong><?= htmlspecialchars($exp['poste']) ?></strong>
            &nbsp;–&nbsp;<?= htmlspecialchars($exp['employeur']) ?>
          </div>
          <div class="cv-item-meta">
            <?= format_date($exp['date_debut']) ?> –
            <?= $exp['en_cours'] ? 'En cours' : format_date($exp['date_fin']) ?>
            <?php if (!empty($exp['lieu'])): ?> &middot; <?= htmlspecialchars($exp['lieu']) ?><?php endif; ?>
          </div>
        </div>
        <?php if (!empty($exp['description'])): ?>
        <p class="cv-item-desc"><?= htmlspecialchars($exp['description']) ?></p>
        <?php endif; ?>
        <?php if (!empty($exp['tags'])): ?>
        <div class="cv-tags">
          <?php foreach ($exp['tags'] as $tag): ?>
          <span class="cv-tag"><?= htmlspecialchars($tag) ?></span>
          <?php endforeach; ?>
        </div>
        <?php endif; ?>
      </div>
    <?php endforeach; ?>
  </section>

  <?php elseif ($section['type'] === 'formations'): ?>
  <section class="cv-section cv-formations">
    <h2 class="cv-section-title">Éducation &amp; Formations</h2>
    <?php $ids = !empty($section['ids']) ? $section['ids'] : array_column($formations, 'id'); ?>
    <?php foreach ($ids as $id): ?>
      <?php $form = $form_map[$id] ?? null; if (!$form) continue; ?>
      <div class="cv-item">
        <div class="cv-item-header">
          <div class="cv-item-title">
            <strong><?= htmlspecialchars($form['diplome']) ?></strong>
            &nbsp;–&nbsp;<?= htmlspecialchars($form['etablissement']) ?>
          </div>
          <div class="cv-item-meta">
            <?= format_date($form['date_debut']) ?> –
            <?= $form['en_cours'] ? 'En cours' : format_date($form['date_fin']) ?>
            <?php if (!empty($form['lieu'])): ?> &middot; <?= htmlspecialchars($form['lieu']) ?><?php endif; ?>
          </div>
        </div>
        <?php if (!empty($form['description'])): ?>
        <p class="cv-item-desc"><?= htmlspecialchars($form['description']) ?></p>
        <?php endif; ?>
        <?php if (!empty($form['matieres'])): ?>
        <div class="cv-tags">
          <?php foreach ($form['matieres'] as $m): ?>
          <span class="cv-tag"><?= htmlspecialchars($m) ?></span>
          <?php endforeach; ?>
        </div>
        <?php endif; ?>
      </div>
    <?php endforeach; ?>
  </section>

  <?php elseif ($section['type'] === 'competences'): ?>
  <section class="cv-section cv-competences">
    <h2 class="cv-section-title">Compétences</h2>
    <?php $ids = !empty($section['ids']) ? $section['ids'] : array_column($competences, 'id'); ?>
    <?php foreach ($ids as $id): ?>
      <?php $cat = $comp_map[$id] ?? null; if (!$cat) continue; ?>
      <div class="cv-comp-group">
        <h3 class="cv-comp-category"><?= htmlspecialchars($cat['categorie']) ?></h3>
        <div class="cv-comp-list">
          <?php foreach ($cat['competences'] as $comp): ?>
          <div class="cv-comp-item">
            <span class="cv-comp-name"><?= htmlspecialchars($comp['nom']) ?></span>
            <div class="cv-comp-bar">
              <?php for ($i = 1; $i <= 5; $i++): ?>
              <span class="cv-comp-dot <?= $i <= $comp['niveau'] ? 'filled' : '' ?>"></span>
              <?php endfor; ?>
            </div>
          </div>
          <?php endforeach; ?>
        </div>
      </div>
    <?php endforeach; ?>
  </section>

  <?php elseif ($section['type'] === 'langues'): ?>
  <section class="cv-section cv-langues">
    <h2 class="cv-section-title">Compétences linguistiques</h2>
    <?php if (!empty($langues['maternelle'])): ?>
    <p><strong>Langue(s) maternelle(s)&nbsp;:</strong> <?= htmlspecialchars(implode(', ', $langues['maternelle'])) ?></p>
    <?php endif; ?>
    <?php if (!empty($langues['autres'])): ?>
    <table class="cv-lang-table">
      <thead>
        <tr>
          <th>Langue</th>
          <th>Comp. orale</th>
          <th>Comp. écrite</th>
          <th>Expr. orale</th>
          <th>Interaction</th>
          <th>Expr. écrite</th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($langues['autres'] as $lang): ?>
        <tr>
          <td><strong><?= htmlspecialchars($lang['langue']) ?></strong></td>
          <td><?= htmlspecialchars($lang['comprehension_orale']) ?></td>
          <td><?= htmlspecialchars($lang['comprehension_ecrite']) ?></td>
          <td><?= htmlspecialchars($lang['expression_orale_continu']) ?></td>
          <td><?= htmlspecialchars($lang['interaction_orale']) ?></td>
          <td><?= htmlspecialchars($lang['expression_ecrite']) ?></td>
        </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
    <p class="cv-lang-legend">A1/A2 : base · B1/B2 : indépendant · C1/C2 : expérimenté</p>
    <?php endif; ?>
  </section>

  <?php elseif ($section['type'] === 'divers'): ?>
  <?php if (!empty($divers['permis']) || !empty($divers['centres_interet'])): ?>
  <section class="cv-section cv-divers">
    <h2 class="cv-section-title">Informations complémentaires</h2>
    <?php if (!empty($divers['permis'])): ?>
    <p><strong>Permis de conduire&nbsp;:</strong> <?= htmlspecialchars(implode(', ', $divers['permis'])) ?></p>
    <?php endif; ?>
    <?php if (!empty($divers['centres_interet'])): ?>
    <p><strong>Centres d'intérêt&nbsp;:</strong> <?= htmlspecialchars(implode(', ', $divers['centres_interet'])) ?></p>
    <?php endif; ?>
    <?php if (!empty($divers['references'])): ?>
    <p style="margin-top:8px"><strong>Références disponibles sur demande.</strong></p>
    <?php endif; ?>
  </section>
  <?php endif; ?>

  <?php endif; ?>
<?php endforeach; ?>

</body>
</html>
