# CV Manager — Guide d'installation

## Structure du projet

```
cv-app/
├── index.php              ← Interface admin principale
├── preview.php            ← Prévisualisation d'un CV
├── api.php                ← API JSON (toutes les opérations)
├── data/
│   ├── personal.json      ← Infos personnelles
│   ├── experiences.json   ← Expériences professionnelles
│   ├── formations.json    ← Formations & éducation
│   ├── competences.json   ← Compétences par groupes
│   ├── langues.json       ← Compétences linguistiques
│   ├── divers.json        ← Permis, loisirs, références
│   └── cv_list.json       ← CV composés (références aux blocs)
├── templates/
│   ├── classic.css        ← Template classique (Garamond)
│   ├── modern.css         ← Template moderne (bicolonne)
│   ├── minimal.css        ← Template épuré (noir & blanc)
│   └── print.css          ← Règles d'impression communes
├── assets/
│   ├── css/app.css        ← Interface d'administration
│   └── js/
│       ├── api.js         ← Client API JavaScript
│       ├── app.js         ← Routeur + utilitaires
│       └── pages/         ← Une page JS par section
├── export/
│   ├── pdf.php            ← Export PDF (Dompdf)
│   └── word.php           ← Export Word (PHPWord)
└── libs/                  ← (optionnel) dossier de librairies
```

---

## Installation sur hébergement mutualisé

### 1. Upload des fichiers

Uploader l'intégralité du dossier `cv-app/` sur votre hébergement via FTP.

### 2. Permissions des fichiers

Le dossier `data/` doit être **accessible en écriture** par le serveur web :

```bash
chmod 755 data/
chmod 644 data/*.json
```

Si les fichiers JSON n'existent pas encore, créer des fichiers vides avec `[]` comme contenu.

### 3. Configuration PHP requise

- PHP **7.4** ou supérieur (8.x recommandé)
- Extensions : `json`, `mbstring`, `dom` (activées par défaut sur la plupart des hébergements)
- Pas de base de données requise

---

## Installation de Dompdf (Export PDF)

1. Aller sur : https://github.com/dompdf/dompdf/releases
2. Télécharger **`dompdf-2.x.x.zip`** (pas le "Source code")
3. Dézipper l'archive localement
4. Renommer le dossier extrait en `dompdf`
5. Uploader ce dossier dans `/export/`

**Structure attendue :**
```
export/
└── dompdf/
    ├── autoload.inc.php   ← fichier clé
    ├── src/
    ├── lib/
    └── ...
```

---

## Installation de PHPWord (Export Word)

1. Aller sur : https://github.com/PHPOffice/PHPWord/releases
2. Télécharger **`phpword-1.x.x.zip`**
3. Dézipper l'archive localement
4. Renommer le dossier en `phpword`
5. Uploader dans `/export/`

**Structure attendue :**
```
export/
└── phpword/
    ├── bootstrap.php      ← fichier clé
    ├── src/
    └── ...
```

---

## Utilisation

### 1. Saisir les données

Dans l'interface admin (`index.php`) :
- **Informations personnelles** → nom, coordonnées, photo, accroche
- **Expériences** → ajouter/modifier chaque poste
- **Formations** → diplômes et formations
- **Compétences** → groupes avec niveaux (1 à 5 étoiles)
- **Langues** → niveaux CECRL par compétence
- **Divers** → permis, loisirs, références

### 2. Composer un CV

Dans **"Composer un CV"** :
1. Donner un nom au CV (ex: "CV Régisseur")
2. Choisir un template visuel (Classic, Modern, Minimal)
3. Activer/désactiver les sections
4. Pour les expériences/formations/compétences : **cocher les éléments à inclure**
5. Cliquer **"Enregistrer sous…"**
6. Utiliser **"Aperçu"** pour visualiser
7. Exporter en **PDF** ou **Word**

### 3. Créer plusieurs CV ciblés

Répéter l'étape 2 avec différentes sélections :
- **CV Régisseur** → expériences de régie uniquement
- **CV Développeur** → expériences web + compétences techniques
- **CV Complet** → tout inclus

### 4. Templates CSS personnalisés

Pour créer un nouveau template :
1. Copier `templates/classic.css` → `templates/montemplate.css`
2. Modifier les variables CSS dans `:root { ... }`
3. Adapter les styles selon votre charte graphique
4. Le template apparaîtra automatiquement dans le composer

---

## Ajouter un template personnalisé dans l'interface

Dans `assets/js/pages/composer.js`, ajouter le nom dans le tableau :

```javascript
const TEMPLATES = ['classic', 'modern', 'minimal', 'montemplate'];
```

---

## Sécurité

- Le dossier `data/` peut être protégé par un `.htaccess` pour éviter l'accès direct aux JSON :

```apache
# data/.htaccess
Order Allow,Deny
Deny from all
```

- Sans authentification, l'application est destinée à un usage personnel ou sur un hébergement protégé (htpasswd, accès restreint par IP, etc.)

---

## Dépannage

| Problème | Solution |
|---|---|
| Erreur d'écriture JSON | Vérifier les permissions du dossier `data/` (755) |
| PDF vide ou sans style | Vérifier que Dompdf est bien dans `/export/dompdf/` |
| Export Word échoue | Vérifier que PHPWord est dans `/export/phpword/` |
| Polices Google Fonts manquantes en PDF | Normal (Dompdf sans réseau) — les polices de secours sont utilisées |
| Prévisualisation vide | Vérifier les erreurs PHP dans les logs de l'hébergement |
