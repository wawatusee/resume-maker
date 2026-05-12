<?php
// export/word.php — Export Word (.docx) via PHPWord
// ─────────────────────────────────────────────────────
// INSTALLATION (hébergement mutualisé, sans Composer) :
// 1. Télécharger PHPWord : https://github.com/PHPOffice/PHPWord/releases
//    → Télécharger phpword-1.x.x.zip
// 2. Dézipper et renommer le dossier en "phpword"
// 3. Uploader dans : /export/phpword/
//    Structure : /export/phpword/src/PhpWord/
// 4. Vérifier : /export/phpword/bootstrap.php
// ─────────────────────────────────────────────────────

$cv_id = preg_replace('/[^a-z0-9_]/', '', strtolower($_GET['cv_id'] ?? ''));
if (!$cv_id) { http_response_code(400); echo 'CV ID manquant'; exit; }

$phpword_bootstrap = __DIR__ . '/phpword/bootstrap.php';

if (!file_exists($phpword_bootstrap)) {
    header('Content-Type: text/html; charset=utf-8');
    echo <<<HTML
    <!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
    <title>Export Word – Installation requise</title>
    <style>body{font-family:sans-serif;max-width:700px;margin:60px auto;padding:20px;background:#f5f5f5}
    .box{background:#fff;border-radius:8px;padding:30px;box-shadow:0 2px 12px rgba(0,0,0,.1)}
    h1{color:#ef4444;margin-bottom:16px}code{background:#f0f0f0;padding:2px 6px;border-radius:3px}
    .btn{display:inline-block;background:#3b82f6;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;margin-top:16px}</style>
    </head><body><div class="box">
    <h1>⚠ PHPWord non installé</h1>
    <p>La librairie <strong>PHPWord</strong> est nécessaire pour l'export Word. Voici comment l'installer :</p>
    <ol>
      <li>Télécharger <strong>PHPWord</strong> : <a href="https://github.com/PHPOffice/PHPWord/releases" target="_blank">github.com/PHPOffice/PHPWord/releases</a></li>
      <li>Choisir <code>phpword-1.x.x.zip</code></li>
      <li>Dézipper et renommer le dossier en <code>phpword</code></li>
      <li>Uploader dans : <code>/export/phpword/</code></li>
      <li>Vérifier : <code>/export/phpword/bootstrap.php</code></li>
    </ol>
    <a class="btn" href="../preview.php?cv_id={$cv_id}" target="_blank">↗ Voir le CV (impression possible)</a>
    </div></body></html>
HTML;
    exit;
}

require_once $phpword_bootstrap;

use PhpOffice\PhpWord\PhpWord;
use PhpOffice\PhpWord\Style\Font;
use PhpOffice\PhpWord\Shared\Converter;
use PhpOffice\PhpWord\IOFactory;

define('DATA_DIR', dirname(__DIR__) . '/data/');

function rdj($name) {
    $path = DATA_DIR . $name . '.json';
    if (!file_exists($path)) return [];
    return json_decode(file_get_contents($path), true) ?? [];
}

function fd_word($date_str) {
    if (!$date_str) return '';
    $d = DateTime::createFromFormat('Y-m-d', $date_str);
    if (!$d) return $date_str;
    $months = ['','jan.','fév.','mar.','avr.','mai','juin','juil.','août','sep.','oct.','nov.','déc.'];
    return $months[(int)$d->format('n')] . ' ' . $d->format('Y');
}

$cv_list = rdj('cv_list');
$cv = null;
foreach ($cv_list as $c) { if ($c['id'] === $cv_id) { $cv = $c; break; } }
if (!$cv) { http_response_code(404); echo 'CV introuvable'; exit; }

$personal    = rdj('personal');
$experiences = rdj('experiences');
$formations  = rdj('formations');
$competences = rdj('competences');
$langues     = rdj('langues');
$divers      = rdj('divers');

$exp_map  = array_column($experiences, null, 'id');
$form_map = array_column($formations,  null, 'id');
$comp_map = array_column($competences, null, 'id');

// ── Créer le document ──────────────────────────────
$phpWord = new PhpWord();
$phpWord->getSettings()->setThemeFontLang(new \PhpOffice\PhpWord\Style\Language('fr-FR'));

// Styles
$phpWord->addFontStyle('h1',    ['bold'=>true, 'size'=>22, 'color'=>'1a2e4a', 'name'=>'Calibri']);
$phpWord->addFontStyle('h2',    ['bold'=>true, 'size'=>12, 'color'=>'1a2e4a', 'name'=>'Calibri', 'allCaps'=>true]);
$phpWord->addFontStyle('bold',  ['bold'=>true, 'size'=>10, 'name'=>'Calibri']);
$phpWord->addFontStyle('muted', ['size'=>9,  'color'=>'888888', 'name'=>'Calibri']);
$phpWord->addFontStyle('body',  ['size'=>10, 'name'=>'Calibri']);
$phpWord->addFontStyle('tag',   ['size'=>9,  'color'=>'555555', 'italic'=>true, 'name'=>'Calibri']);

$phpWord->addParagraphStyle('title',   ['spaceAfter'=>80, 'spaceBefore'=>0]);
$phpWord->addParagraphStyle('section', ['spaceAfter'=>40, 'spaceBefore'=>200]);
$phpWord->addParagraphStyle('item',    ['spaceAfter'=>60, 'spaceBefore'=>80]);
$phpWord->addParagraphStyle('normal',  ['spaceAfter'=>40, 'spaceBefore'=>0]);
$phpWord->addParagraphStyle('small',   ['spaceAfter'=>20, 'spaceBefore'=>0]);

$section = $phpWord->addSection([
    'marginTop'    => Converter::cmToTwip(1.5),
    'marginBottom' => Converter::cmToTwip(1.5),
    'marginLeft'   => Converter::cmToTwip(2.0),
    'marginRight'  => Converter::cmToTwip(2.0),
]);

function addSectionTitle($sec, $text) {
    $p = $sec->addTextRun('section');
    $p->addText(strtoupper($text), 'h2');
    // Ligne de séparation
    $sec->addTextBreak(1, 'body', 'small');
}

function addHrule($sec) {
    $tableStyle = ['borderTopSize' => 6, 'borderTopColor' => 'c8a84b', 'cellMarginTop' => 0, 'cellMarginBottom' => 0];
    $sec->addText('', 'body', ['spaceAfter'=>80, 'spaceBefore'=>0]);
}

// Parcourir les sections du CV
foreach ($cv['sections'] as $cvSec) {
    if (!($cvSec['visible'] ?? true)) continue;
    $type = $cvSec['type'];

    if ($type === 'personal') {
        // Nom
        $section->addText($personal['nom'] ?? '', 'h1', 'title');
        if (!empty($personal['titre'])) {
            $section->addText($personal['titre'], ['italic'=>true,'size'=>11,'name'=>'Calibri'], 'small');
        }
        // Coordonnées
        $coords = [];
        if (!empty($personal['telephone']))  $coords[] = $personal['telephone'];
        if (!empty($personal['email']))      $coords[] = $personal['email'];
        if (!empty($personal['site_web']))   $coords[] = $personal['site_web'];
        if (!empty($personal['adresse'])) {
            $a = $personal['adresse'];
            $coords[] = "{$a['rue']}, {$a['code_postal']} {$a['ville']}, {$a['pays']}";
        }
        foreach ($coords as $c) {
            $section->addText($c, 'muted', 'small');
        }
        $section->addTextBreak(1);

    } elseif ($type === 'accroche') {
        addSectionTitle($section, 'Profil');
        $section->addText($personal['accroche'] ?? '', ['italic'=>true,'size'=>10,'name'=>'Calibri'], 'normal');
        $section->addTextBreak(1);

    } elseif ($type === 'experiences') {
        addSectionTitle($section, 'Expérience professionnelle');
        $ids = !empty($cvSec['ids']) ? $cvSec['ids'] : array_column($experiences, 'id');
        foreach ($ids as $id) {
            $exp = $exp_map[$id] ?? null; if (!$exp) continue;
            $p = $section->addTextRun('item');
            $p->addText($exp['poste'] . ' – ' . $exp['employeur'], 'bold');
            $section->addText(
                fd_word($exp['date_debut']) . ' – ' . ($exp['en_cours']?'En cours':fd_word($exp['date_fin']??'')) . (!empty($exp['lieu'])?' · '.$exp['lieu']:''),
                'muted', 'small'
            );
            if (!empty($exp['description'])) $section->addText($exp['description'], 'body', 'normal');
            if (!empty($exp['tags'])) $section->addText(implode(' · ', $exp['tags']), 'tag', 'small');
        }
        $section->addTextBreak(1);

    } elseif ($type === 'formations') {
        addSectionTitle($section, 'Éducation & Formations');
        $ids = !empty($cvSec['ids']) ? $cvSec['ids'] : array_column($formations, 'id');
        foreach ($ids as $id) {
            $f = $form_map[$id] ?? null; if (!$f) continue;
            $p = $section->addTextRun('item');
            $p->addText($f['diplome'] . ' – ' . $f['etablissement'], 'bold');
            $section->addText(
                fd_word($f['date_debut']) . ' – ' . ($f['en_cours']?'En cours':fd_word($f['date_fin']??'')) . (!empty($f['lieu'])?' · '.$f['lieu']:''),
                'muted', 'small'
            );
            if (!empty($f['description'])) $section->addText($f['description'], 'body', 'normal');
            if (!empty($f['matieres'])) $section->addText(implode(' · ', $f['matieres']), 'tag', 'small');
        }
        $section->addTextBreak(1);

    } elseif ($type === 'competences') {
        addSectionTitle($section, 'Compétences');
        $ids = !empty($cvSec['ids']) ? $cvSec['ids'] : array_column($competences, 'id');
        foreach ($ids as $id) {
            $cat = $comp_map[$id] ?? null; if (!$cat) continue;
            $section->addText($cat['categorie'], ['bold'=>true,'size'=>10,'color'=>'444444','name'=>'Calibri'], 'small');
            $skills = array_map(fn($c) => $c['nom'] . ' (' . str_repeat('★', $c['niveau']) . str_repeat('☆', 5-$c['niveau']) . ')', $cat['competences']);
            $section->addText(implode('   ', $skills), 'body', 'normal');
        }
        $section->addTextBreak(1);

    } elseif ($type === 'langues') {
        addSectionTitle($section, 'Langues');
        if (!empty($langues['maternelle'])) {
            $p = $section->addTextRun('normal');
            $p->addText('Langue(s) maternelle(s) : ', 'bold');
            $p->addText(implode(', ', $langues['maternelle']), 'body');
        }
        if (!empty($langues['autres'])) {
            foreach ($langues['autres'] as $l) {
                $section->addText(
                    $l['langue'] . ' — Comp. orale : ' . $l['comprehension_orale'] .
                    ' · Écrite : ' . $l['comprehension_ecrite'] .
                    ' · Expr. orale : ' . $l['expression_orale_continu'] .
                    ' · Écrite : ' . $l['expression_ecrite'],
                    'body', 'small'
                );
            }
        }
        $section->addTextBreak(1);

    } elseif ($type === 'divers') {
        if (!empty($divers['permis']) || !empty($divers['centres_interet'])) {
            addSectionTitle($section, 'Informations complémentaires');
            if (!empty($divers['permis'])) {
                $p = $section->addTextRun('normal');
                $p->addText('Permis de conduire : ', 'bold');
                $p->addText(implode(', ', $divers['permis']), 'body');
            }
            if (!empty($divers['centres_interet'])) {
                $p = $section->addTextRun('normal');
                $p->addText("Centres d'intérêt : ", 'bold');
                $p->addText(implode(', ', $divers['centres_interet']), 'body');
            }
        }
    }
}

// ── Envoyer le fichier ─────────────────────────────
$nom = preg_replace('/[^a-z0-9\-_]/i', '_', $cv['nom'] ?? 'CV');
$filename = "CV_{$nom}.docx";

header('Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document');
header('Content-Disposition: attachment; filename="' . $filename . '"');
header('Cache-Control: max-age=0');

$writer = IOFactory::createWriter($phpWord, 'Word2007');
$writer->save('php://output');
exit;
