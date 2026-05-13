<?php
// api.php — Point d'entrée unique pour toutes les requêtes AJAX
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

define('DATA_DIR', __DIR__ . '/data/');

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

// Lecture du body JSON
$input = json_decode(file_get_contents('php://input'), true) ?? [];

switch ($action) {

    // ─── DONNÉES GÉNÉRIQUES ───────────────────────────────────────────
    case 'get':
        $file = sanitize($_GET['file'] ?? '');
        echo json_encode(read_json($file));
        break;

    case 'save':
        $file = sanitize($_GET['file'] ?? '');
        $data = $input['data'] ?? null;
        if ($data === null) { error('Données manquantes'); }
        write_json($file, $data);
        echo json_encode(['ok' => true]);
        break;

    // ─── ITEMS (expériences, formations, compétences) ─────────────────
    case 'save_item':
        $file  = sanitize($_GET['file'] ?? '');
        $item  = $input['item'] ?? null;
        if (!$item) { error('Item manquant'); }
        $list  = read_json($file);
        if (!is_array($list)) { $list = []; }
        $idx   = array_search($item['id'], array_column($list, 'id'));
        if ($idx !== false) {
            $list[$idx] = $item;
        } else {
            $list[] = $item;
        }
        write_json($file, $list);
        echo json_encode(['ok' => true, 'item' => $item]);
        break;

    case 'delete_item':
        $file = sanitize($_GET['file'] ?? '');
        $id   = $input['id'] ?? '';
        $list = read_json($file);
        if (!is_array($list)) { error('Fichier invalide'); }
        $list = array_values(array_filter($list, fn($x) => $x['id'] !== $id));
        write_json($file, $list);
        echo json_encode(['ok' => true]);
        break;

    case 'generate_id':
        $prefix = preg_replace('/[^a-z0-9]/', '', strtolower($_GET['prefix'] ?? 'item'));
        echo json_encode(['id' => $prefix . '_' . uniqid()]);
        break;

    // ─── CV LIST ─────────────────────────────────────────────────────
    case 'save_cv':
        $cv   = $input['cv'] ?? null;
        if (!$cv) { error('CV manquant'); }
        $list = read_json('cv_list');
        if (!is_array($list)) { $list = []; }
        $idx  = array_search($cv['id'], array_column($list, 'id'));
        $cv['date_modification'] = date('Y-m-d');
        if ($idx !== false) {
            $list[$idx] = $cv;
        } else {
            $cv['date_creation'] = date('Y-m-d');
            $list[] = $cv;
        }
        write_json('cv_list', $list);
        echo json_encode(['ok' => true, 'cv' => $cv]);
        break;

    case 'delete_cv':
        $id   = $input['id'] ?? '';
        $list = read_json('cv_list');
        $list = array_values(array_filter($list, fn($x) => $x['id'] !== $id));
        write_json('cv_list', $list);
        echo json_encode(['ok' => true]);
        break;

    // ─── EXPORT HTML (pour PDF/Word côté client ou serveur) ──────────
    case 'render_cv':
        $cv_id = $_GET['cv_id'] ?? '';
        $list  = read_json('cv_list');
        $cv    = null;
        foreach ($list as $c) { if ($c['id'] === $cv_id) { $cv = $c; break; } }
        if (!$cv) { error('CV introuvable'); }
        $html  = render_cv_html($cv);
        echo json_encode(['ok' => true, 'html' => $html]);
        break;

    default:
        error('Action inconnue');
}

// ─── FONCTIONS UTILITAIRES ────────────────────────────────────────────

function sanitize($name) {
    return preg_replace('/[^a-z0-9_]/', '', strtolower($name));
}

function read_json($name) {
    $path = DATA_DIR . $name . '.json';
    if (!file_exists($path)) return [];
    return json_decode(file_get_contents($path), true) ?? [];
}

function write_json($name, $data) {
    $path = DATA_DIR . $name . '.json';
    file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}

function error($msg) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => $msg]);
    exit;
}

function render_cv_html($cv) {
    $personal    = read_json('personal');
    $experiences = read_json('experiences');
    $formations  = read_json('formations');
    $competences = read_json('competences');
    $langues     = read_json('langues');
    $divers      = read_json('divers');
    $accroches   = read_json('accroches');

    $exp_map  = array_column($experiences, null, 'id');
    $form_map = array_column($formations,  null, 'id');
    $comp_map = array_column($competences, null, 'id');
    $acc_map  = array_column($accroches,   null, 'id');

    $template = $cv['template'] ?? 'classic';

    // Résoudre titre et accroche selon le mode
    $cv_titre   = $personal['titre']    ?? '';
    $cv_accroche = $personal['accroche'] ?? '';

    $mode = $cv['accroche_mode'] ?? 'libre';
    if ($mode === 'bibliotheque' && !empty($cv['accroche_id'])) {
        $acc = $acc_map[$cv['accroche_id']] ?? null;
        if ($acc) {
            $cv_titre    = $acc['titre'] ?? $cv_titre;
            $cv_accroche = $acc['texte'] ?? $cv_accroche;
        }
    }
    // Les champs libres surchargent toujours la bibliothèque si remplis
    if (!empty($cv['titre_libre']))    $cv_titre    = $cv['titre_libre'];
    if (!empty($cv['accroche_libre'])) $cv_accroche = $cv['accroche_libre'];

    ob_start();
    ?>
    <!DOCTYPE html>
    <html lang="fr">
    <head>
        <meta charset="UTF-8">
        <title>CV – <?= htmlspecialchars($personal['nom'] ?? '') ?></title>
        <link rel="stylesheet" href="../templates/<?= htmlspecialchars($template) ?>.css">
        <link rel="stylesheet" href="../templates/print.css" media="print">
    </head>
    <body class="cv-page">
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
            <?php $ids = $section['ids'] ?? array_column($experiences, 'id'); ?>
            <?php foreach ($ids as $id): ?>
                <?php $exp = $exp_map[$id] ?? null; if (!$exp) continue; ?>
                <div class="cv-item">
                    <div class="cv-item-header">
                        <div class="cv-item-title">
                            <strong><?= htmlspecialchars($exp['poste']) ?></strong>
                            – <?= htmlspecialchars($exp['employeur']) ?>
                        </div>
                        <div class="cv-item-meta">
                            <?= format_date($exp['date_debut']) ?> –
                            <?= $exp['en_cours'] ? 'En cours' : format_date($exp['date_fin']) ?>
                            <?php if (!empty($exp['lieu'])): ?> · <?= htmlspecialchars($exp['lieu']) ?><?php endif; ?>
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
            <?php $ids = $section['ids'] ?? array_column($formations, 'id'); ?>
            <?php foreach ($ids as $id): ?>
                <?php $form = $form_map[$id] ?? null; if (!$form) continue; ?>
                <div class="cv-item">
                    <div class="cv-item-header">
                        <div class="cv-item-title">
                            <strong><?= htmlspecialchars($form['diplome']) ?></strong>
                            – <?= htmlspecialchars($form['etablissement']) ?>
                        </div>
                        <div class="cv-item-meta">
                            <?= format_date($form['date_debut']) ?> –
                            <?= $form['en_cours'] ? 'En cours' : format_date($form['date_fin']) ?>
                            <?php if (!empty($form['lieu'])): ?> · <?= htmlspecialchars($form['lieu']) ?><?php endif; ?>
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
            <?php $ids = $section['ids'] ?? array_column($competences, 'id'); ?>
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
                        <th>Compréhension orale</th>
                        <th>Compréhension écrite</th>
                        <th>Expression orale</th>
                        <th>Interaction orale</th>
                        <th>Expression écrite</th>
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
            <p class="cv-lang-legend">Niveaux CECRL – A1/A2: utilisateur de base · B1/B2: indépendant · C1/C2: expérimenté</p>
            <?php endif; ?>
        </section>

        <?php elseif ($section['type'] === 'divers'): ?>
        <?php if (!empty($divers['permis'])): ?>
        <section class="cv-section cv-divers">
            <h2 class="cv-section-title">Informations complémentaires</h2>
            <p><strong>Permis de conduire&nbsp;:</strong> <?= htmlspecialchars(implode(', ', $divers['permis'])) ?></p>
            <?php if (!empty($divers['centres_interet'])): ?>
            <p><strong>Centres d'intérêt&nbsp;:</strong> <?= htmlspecialchars(implode(', ', $divers['centres_interet'])) ?></p>
            <?php endif; ?>
        </section>
        <?php endif; ?>

        <?php endif; ?>
    <?php endforeach; ?>
    </body>
    </html>
    <?php
    return ob_get_clean();
}

function format_date($date_str) {
    if (!$date_str) return '';
    $d = DateTime::createFromFormat('Y-m-d', $date_str);
    if (!$d) return htmlspecialchars($date_str);
    $months = ['','jan.','fév.','mar.','avr.','mai','juin','juil.','août','sep.','oct.','nov.','déc.'];
    return $months[(int)$d->format('n')] . ' ' . $d->format('Y');
}
