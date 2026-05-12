<?php
// export/pdf.php — Export PDF via Dompdf
// ─────────────────────────────────────────────────────
// INSTALLATION (hébergement mutualisé, sans Composer) :
// 1. Télécharger Dompdf : https://github.com/dompdf/dompdf/releases
//    → Télécharger dompdf-2.x.x.zip
// 2. Dézipper et placer le dossier "dompdf" dans /export/
//    Structure attendue : /export/dompdf/src/  /export/dompdf/lib/ etc.
// 3. Le fichier autoload.inc.php doit être à : /export/dompdf/autoload.inc.php
// ─────────────────────────────────────────────────────

$cv_id = preg_replace('/[^a-z0-9_]/', '', strtolower($_GET['cv_id'] ?? ''));
if (!$cv_id) { http_response_code(400); echo 'CV ID manquant'; exit; }

$dompdf_autoload = __DIR__ . '/dompdf/autoload.inc.php';

if (!file_exists($dompdf_autoload)) {
    // Mode dégradé : afficher instructions d'installation
    header('Content-Type: text/html; charset=utf-8');
    echo <<<HTML
    <!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
    <title>Export PDF – Installation requise</title>
    <style>body{font-family:sans-serif;max-width:700px;margin:60px auto;padding:20px;background:#f5f5f5}
    .box{background:#fff;border-radius:8px;padding:30px;box-shadow:0 2px 12px rgba(0,0,0,.1)}
    h1{color:#ef4444;margin-bottom:16px}code{background:#f0f0f0;padding:2px 6px;border-radius:3px}
    pre{background:#1e1e2e;color:#cdd6f4;padding:16px;border-radius:6px;overflow-x:auto}
    .btn{display:inline-block;background:#3b82f6;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;margin-top:16px}</style>
    </head><body><div class="box">
    <h1>⚠ Dompdf non installé</h1>
    <p>La librairie <strong>Dompdf</strong> est nécessaire pour l'export PDF. Voici comment l'installer sur un hébergement mutualisé :</p>
    <ol>
      <li>Télécharger <strong>dompdf</strong> : <a href="https://github.com/dompdf/dompdf/releases" target="_blank">github.com/dompdf/dompdf/releases</a></li>
      <li>Choisir le fichier <code>dompdf-2.x.x.zip</code> (pas le source code)</li>
      <li>Dézipper et renommer le dossier en <code>dompdf</code></li>
      <li>Uploader le dossier dans : <code>/export/dompdf/</code></li>
      <li>Vérifier que ce fichier existe : <code>/export/dompdf/autoload.inc.php</code></li>
    </ol>
    <p>Une fois installé, l'export PDF fonctionnera automatiquement.</p>
    <a class="btn" href="../preview.php?cv_id={$cv_id}" target="_blank">↗ Ouvrir la prévisualisation (pour impression manuelle)</a>
    </div></body></html>
HTML;
    exit;
}

// Charger Dompdf
require_once $dompdf_autoload;

use Dompdf\Dompdf;
use Dompdf\Options;

// Construire le HTML du CV (réutiliser preview.php en buffer)
define('DATA_DIR', dirname(__DIR__) . '/data/');

function read_json_pdf($name) {
    $path = DATA_DIR . $name . '.json';
    if (!file_exists($path)) return [];
    return json_decode(file_get_contents($path), true) ?? [];
}

function format_date_pdf($date_str) {
    if (!$date_str) return '';
    $d = DateTime::createFromFormat('Y-m-d', $date_str);
    if (!$d) return htmlspecialchars($date_str);
    $months = ['','jan.','fév.','mar.','avr.','mai','juin','juil.','août','sep.','oct.','nov.','déc.'];
    return $months[(int)$d->format('n')] . ' ' . $d->format('Y');
}

$cv_list = read_json_pdf('cv_list');
$cv = null;
foreach ($cv_list as $c) { if ($c['id'] === $cv_id) { $cv = $c; break; } }
if (!$cv) { http_response_code(404); echo 'CV introuvable'; exit; }

$personal    = read_json_pdf('personal');
$experiences = read_json_pdf('experiences');
$formations  = read_json_pdf('formations');
$competences = read_json_pdf('competences');
$langues     = read_json_pdf('langues');
$divers      = read_json_pdf('divers');

$exp_map  = array_column($experiences, null, 'id');
$form_map = array_column($formations,  null, 'id');
$comp_map = array_column($competences, null, 'id');

$template = $cv['template'] ?? 'classic';
$template_path = dirname(__DIR__) . '/templates/' . $template . '.css';
$css = file_exists($template_path) ? file_get_contents($template_path) : '';

// Supprimer les @import Google Fonts (non supporté par Dompdf sans internet)
$css = preg_replace('/@import[^;]+;/', '', $css);

ob_start();
?>
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<style>
<?= $css ?>
/* Surcharges PDF */
body.cv-page { padding: 20px; max-width: 100%; }
a { color: inherit; text-decoration: none; }
</style>
</head>
<body class="cv-page">
<?php

function render_section_pdf($section, $personal, $exp_map, $form_map, $comp_map, $langues, $divers, $experiences, $formations, $competences) {
    if (!($section['visible'] ?? true)) return;
    $type = $section['type'];

    if ($type === 'personal') {
        echo '<header class="cv-header"><div class="cv-identity">';
        echo '<h1 class="cv-name">' . htmlspecialchars($personal['nom']??'') . '</h1>';
        if (!empty($personal['titre'])) echo '<div style="font-style:italic;margin-bottom:8px">' . htmlspecialchars($personal['titre']) . '</div>';
        echo '<div class="cv-contact-grid">';
        foreach ([
            'Né(e) le' => $personal['date_naissance']??'',
            'Nationalité' => $personal['nationalite']??'',
            'Tél.' => $personal['telephone']??'',
            'Email' => $personal['email']??'',
            'Web' => $personal['site_web']??'',
        ] as $label => $val) {
            if ($val) echo "<span><strong>{$label}&nbsp;:</strong> " . htmlspecialchars($val) . '</span>';
        }
        if (!empty($personal['adresse'])) {
            $a = $personal['adresse'];
            echo '<span><strong>Adresse&nbsp;:</strong> ' . htmlspecialchars("{$a['rue']}, {$a['code_postal']} {$a['ville']}, {$a['pays']}") . '</span>';
        }
        echo '</div></div></header>';

    } elseif ($type === 'accroche') {
        echo '<section class="cv-section cv-accroche"><h2 class="cv-section-title">Profil</h2>';
        echo '<p>' . htmlspecialchars($personal['accroche']??'') . '</p></section>';

    } elseif ($type === 'experiences') {
        echo '<section class="cv-section cv-experiences"><h2 class="cv-section-title">Expérience professionnelle</h2>';
        $ids = !empty($section['ids']) ? $section['ids'] : array_column($experiences??[], 'id');
        foreach ($ids as $id) {
            $exp = $exp_map[$id] ?? null; if (!$exp) continue;
            echo '<div class="cv-item">';
            echo '<div class="cv-item-header">';
            echo '<div class="cv-item-title"><strong>' . htmlspecialchars($exp['poste']) . '</strong> &ndash; ' . htmlspecialchars($exp['employeur']) . '</div>';
            echo '<div class="cv-item-meta">' . format_date_pdf($exp['date_debut']) . ' &ndash; ' . ($exp['en_cours']?'En cours':format_date_pdf($exp['date_fin']??''));
            if (!empty($exp['lieu'])) echo ' &middot; ' . htmlspecialchars($exp['lieu']);
            echo '</div></div>';
            if (!empty($exp['description'])) echo '<p class="cv-item-desc">' . htmlspecialchars($exp['description']) . '</p>';
            if (!empty($exp['tags'])) {
                echo '<div class="cv-tags">';
                foreach ($exp['tags'] as $t) echo '<span class="cv-tag">' . htmlspecialchars($t) . '</span>';
                echo '</div>';
            }
            echo '</div>';
        }
        echo '</section>';

    } elseif ($type === 'formations') {
        echo '<section class="cv-section cv-formations"><h2 class="cv-section-title">Éducation &amp; Formations</h2>';
        $ids = !empty($section['ids']) ? $section['ids'] : array_column($formations??[], 'id');
        foreach ($ids as $id) {
            $f = $form_map[$id] ?? null; if (!$f) continue;
            echo '<div class="cv-item">';
            echo '<div class="cv-item-header">';
            echo '<div class="cv-item-title"><strong>' . htmlspecialchars($f['diplome']) . '</strong> &ndash; ' . htmlspecialchars($f['etablissement']) . '</div>';
            echo '<div class="cv-item-meta">' . format_date_pdf($f['date_debut']) . ' &ndash; ' . ($f['en_cours']?'En cours':format_date_pdf($f['date_fin']??'')) . '</div>';
            echo '</div>';
            if (!empty($f['description'])) echo '<p class="cv-item-desc">' . htmlspecialchars($f['description']) . '</p>';
            if (!empty($f['matieres'])) {
                echo '<div class="cv-tags">';
                foreach ($f['matieres'] as $m) echo '<span class="cv-tag">' . htmlspecialchars($m) . '</span>';
                echo '</div>';
            }
            echo '</div>';
        }
        echo '</section>';

    } elseif ($type === 'competences') {
        echo '<section class="cv-section cv-competences"><h2 class="cv-section-title">Compétences</h2>';
        $ids = !empty($section['ids']) ? $section['ids'] : array_column($competences??[], 'id');
        foreach ($ids as $id) {
            $cat = $comp_map[$id] ?? null; if (!$cat) continue;
            echo '<div class="cv-comp-group"><h3 class="cv-comp-category">' . htmlspecialchars($cat['categorie']) . '</h3>';
            echo '<div class="cv-comp-list">';
            foreach ($cat['competences'] as $comp) {
                echo '<div class="cv-comp-item"><span class="cv-comp-name">' . htmlspecialchars($comp['nom']) . '</span>';
                echo '<div class="cv-comp-bar">';
                for ($i = 1; $i <= 5; $i++) echo '<span class="cv-comp-dot ' . ($i<=$comp['niveau']?'filled':'') . '"></span>';
                echo '</div></div>';
            }
            echo '</div></div>';
        }
        echo '</section>';

    } elseif ($type === 'langues') {
        echo '<section class="cv-section cv-langues"><h2 class="cv-section-title">Compétences linguistiques</h2>';
        if (!empty($langues['maternelle'])) echo '<p><strong>Langue(s) maternelle(s)&nbsp;:</strong> ' . htmlspecialchars(implode(', ', $langues['maternelle'])) . '</p>';
        if (!empty($langues['autres'])) {
            echo '<table class="cv-lang-table"><thead><tr>';
            foreach (['Langue','Comp. orale','Comp. écrite','Expr. orale','Interaction','Expr. écrite'] as $h) echo "<th>{$h}</th>";
            echo '</tr></thead><tbody>';
            foreach ($langues['autres'] as $l) {
                echo '<tr><td><strong>' . htmlspecialchars($l['langue']) . '</strong></td>';
                foreach (['comprehension_orale','comprehension_ecrite','expression_orale_continu','interaction_orale','expression_ecrite'] as $k) {
                    echo '<td>' . htmlspecialchars($l[$k]??'') . '</td>';
                }
                echo '</tr>';
            }
            echo '</tbody></table>';
        }
        echo '</section>';

    } elseif ($type === 'divers') {
        if (!empty($divers['permis']) || !empty($divers['centres_interet'])) {
            echo '<section class="cv-section cv-divers"><h2 class="cv-section-title">Informations complémentaires</h2>';
            if (!empty($divers['permis'])) echo '<p><strong>Permis&nbsp;:</strong> ' . htmlspecialchars(implode(', ', $divers['permis'])) . '</p>';
            if (!empty($divers['centres_interet'])) echo '<p><strong>Centres d\'intérêt&nbsp;:</strong> ' . htmlspecialchars(implode(', ', $divers['centres_interet'])) . '</p>';
            echo '</section>';
        }
    }
}

foreach ($cv['sections'] as $section) {
    render_section_pdf($section, $personal, $exp_map, $form_map, $comp_map, $langues, $divers, $experiences, $formations, $competences);
}

?>
</body>
</html>
<?php
$html = ob_get_clean();

// Configurer Dompdf
$options = new Options();
$options->set('isHtml5ParserEnabled', true);
$options->set('isRemoteEnabled', false);
$options->set('defaultFont', 'DejaVu Sans');
$options->set('defaultPaperSize', 'A4');

$dompdf = new Dompdf($options);
$dompdf->loadHtml($html);
$dompdf->setPaper('A4', 'portrait');
$dompdf->render();

$nom = preg_replace('/[^a-z0-9\-_]/i', '_', $cv['nom'] ?? 'CV');
$dompdf->stream("CV_{$nom}.pdf", ['Attachment' => true]);
