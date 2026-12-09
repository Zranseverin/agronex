# Déploiement SSH avec GitHub Actions

Le workflow `.github/workflows/deploy.yml` vérifie chaque push et pull request vers `main`, ainsi que les lancements manuels. Le job `verify` installe les dépendances avec `npm ci`, lance ESLint, vérifie la syntaxe Bash, compile le frontend et contrôle les budgets de taille. Ensuite, le job `test` récupère ce build et vérifie les parcours d’authentification dans Chromium sur quatre formats d’écran. Il ouvre et recharge aussi chaque page pour détecter les erreurs JavaScript, les erreurs de console et les fichiers manquants. Les API sont simulées : ces tests ne vérifient pas le futur backend.

Le job `deploy` dépend de la réussite des deux jobs `verify` et `test`. Il récupère exactement le build testé depuis un artefact et le transfère via SSH/rsync, uniquement depuis `main` hors pull request. Le rapport Playwright et le build sont conservés 7 jours dans les artefacts GitHub Actions. Les déploiements sont exécutés un à la fois.

## 1. Préparer le serveur Linux

Le serveur doit disposer d’OpenSSH, de rsync et d’un serveur HTTP. Node.js n’est pas nécessaire sur le serveur : GitHub compile les fichiers statiques.

Créez un utilisateur dédié, par exemple `deploy`, et un répertoire réservé au frontend, par exemple `/var/www/agronex`. Le répertoire doit exister, être accessible en écriture à `deploy` et lisible par le serveur HTTP. N’utilisez pas le répertoire du backend.

Créez une paire de clés SSH dédiée au déploiement. Ajoutez la clé publique dans `~deploy/.ssh/authorized_keys` sur le serveur. La clé privée va uniquement dans les secrets GitHub, jamais dans le dépôt. Si la clé est protégée par une phrase secrète, ajoutez celle-ci dans `SSH_PASSPHRASE` : le workflow déverrouille la clé dans un agent SSH temporaire, arrêté à la fin du déploiement.

La clé d’hôte du serveur est acceptée automatiquement à la première connexion de chaque exécution (`StrictHostKeyChecking accept-new`), puis conservée dans un fichier temporaire pour les transferts suivants. Elle n’est pas vérifiée par rapport à une empreinte préconfigurée et n’est pas conservée entre deux exécutions.

## 2. Configurer GitHub

Créez l’environnement `production` dans **Settings → Environments** et configurez ses secrets et variables (ou utilisez les paramètres du dépôt dans **Settings → Secrets and variables → Actions**).

Secrets obligatoires :

| Nom | Contenu |
| --- | --- |
| `SSH_HOST` | Nom DNS ou adresse IPv4 du serveur |
| `SSH_USER` | Utilisateur SSH dédié, par exemple `deploy` |
| `SSH_PRIVATE_KEY` | Clé privée complète, avec ses lignes BEGIN/END |
| `SSH_PASSPHRASE` | Phrase secrète de la clé privée ; facultatif si la clé n’est pas chiffrée |

Variables :

| Nom | Valeur |
| --- | --- |
| `DEPLOY_PATH` | Obligatoire : chemin absolu dédié, par exemple `/var/www/agronex` |
| `SSH_PORT` | Facultatif : `22` par défaut |
| `VITE_API_BASE_URL` | Facultatif : `https://api-agronex.severinzran.ci/api/v1` par défaut |

Configurez `VITE_API_BASE_URL` comme variable du dépôt, car la compilation du job `verify` est exécutée avant l’accès à l’environnement `production`. Les variables `VITE_*` sont incorporées au JavaScript public à la compilation : elles ne doivent contenir aucun secret. Une modification nécessite un nouveau déploiement.

## 3. Configurer le domaine

Sur LiteSpeed ou Apache, le fichier `public/.htaccess` est copié dans `dist/` à la compilation puis déployé à côté de `index.html`. Il renvoie les routes React comme `/login` vers `index.html`. Les fichiers cachés sont inclus dans l’artefact GitHub Actions pour conserver cette configuration. Les règles de réécriture doivent être autorisées sur l’hébergement.

Adaptez `deploy/nginx.conf.example` à votre domaine et au même chemin que `DEPLOY_PATH`, puis installez cette configuration sur le serveur. Le fallback vers `index.html` permet l’accès direct aux routes `/login`, `/mot-de-passe-oublie` et `/reset-password`.

Le modèle est prévu pour une application à la racine du domaine, avec HTTPS à configurer sur le serveur ou le proxy. Le frontend appelle directement `https://api-agronex.severinzran.ci/api/v1` avec un jeton Bearer, sans cookies. L’API doit autoriser l’origine du frontend et l’en-tête `Authorization` dans ses règles CORS. Pour utiliser le proxy Nginx fourni, définissez `VITE_API_BASE_URL=/api/v1` avant compilation.

## 4. Lancer le déploiement

Publiez le projet dans votre dépôt GitHub, y compris `package-lock.json`, `.github/`, `scripts/` et `deploy/`. Poussez sur `main`, ou lancez **Actions → Deploy AGRONEX via SSH → Run workflow** depuis `main`.

Les assets sont envoyés avant `index.html`. Les anciens assets sont conservés pour les sessions ouvertes ; aucun fichier distant n’est supprimé automatiquement. Prévoyez leur nettoyage périodique selon votre politique de conservation. Le transfert ne constitue pas un système de releases avec rollback automatique.

Après le premier déploiement, ouvrez le domaine, actualisez `/login` directement et vérifiez les images et le favicon. La connexion utilise `POST /api/v1/auth/login` et sa réponse Bearer. Le jeton et l’utilisateur sont conservés dans `sessionStorage` ; le jeton expire selon `expires_in`. Les autres formulaires nécessitent les endpoints correspondants du backend.

## Vérifications locales et performances

En développement (`npm run dev`), `.env.development` utilise `/api/v1` : le proxy Vite transmet les appels à l’API HTTPS, sans appel inter-domaines dans le navigateur. Redémarrez Vite après une modification des fichiers `.env`. Pour cibler une autre API, adaptez aussi la cible du proxy dans `vite.config.js`. La compilation de production conserve l’URL définie par `VITE_API_BASE_URL` dans `.env` ou dans GitHub Actions.

```sh
npm ci
npx playwright install chromium
npm run lint
npm run build
npm run check:performance
npm test
```

Playwright teste le build de production via `vite preview` : il faut compiler avant `npm test`. Les formats sont 320×640, 667×375, 768×1024 et 1440×900. `npm run test:report` ouvre le dernier rapport.

Les photos de fond sont livrées en WebP. `npm run optimize:images` permet de les régénérer depuis les PNG sources. Les pages de récupération et de réinitialisation sont chargées à la demande. L’exemple Nginx active gzip pour les textes et conserve les assets versionnés en cache.

`npm run check:performance` bloque les régressions au-delà de 160 Kio de JavaScript compressé, 12 Kio de CSS compressé ou 300 Kio d’images dans `dist/assets`. Ces budgets mesurent la taille des fichiers, pas le temps de chargement réel sur un réseau mobile. Il faut appliquer la configuration Nginx sur le serveur pour activer sa compression et son cache.

Référence : [configuration des secrets GitHub Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets).
