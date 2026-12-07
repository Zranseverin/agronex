# Déploiement SSH avec GitHub Actions

Le workflow `.github/workflows/deploy.yml` installe les dépendances avec `npm ci`, lance ESLint, compile le frontend et transfère `dist/` via SSH/rsync. Il se déclenche sur un push sur `main` ou manuellement depuis Actions (branche `main`). Les déploiements sont exécutés un à la fois.

## 1. Préparer le serveur Linux

Le serveur doit disposer d’OpenSSH, de rsync et d’un serveur HTTP. Node.js n’est pas nécessaire sur le serveur : GitHub compile les fichiers statiques.

Créez un utilisateur dédié, par exemple `deploy`, et un répertoire réservé au frontend, par exemple `/var/www/agronex`. Le répertoire doit exister, être accessible en écriture à `deploy` et lisible par le serveur HTTP. N’utilisez pas le répertoire du backend.

Créez une paire de clés SSH dédiée au déploiement. Ajoutez la clé publique dans `~deploy/.ssh/authorized_keys` sur le serveur. La clé privée va uniquement dans les secrets GitHub, jamais dans le dépôt. Si la clé est protégée par une phrase secrète, ajoutez celle-ci dans `SSH_PASSPHRASE` : le workflow déverrouille la clé dans un agent SSH temporaire, arrêté à la fin du déploiement.

Récupérez la clé d’hôte SSH du serveur depuis un accès de confiance, puis vérifiez son empreinte auprès de votre hébergeur. Le secret `SSH_KNOWN_HOSTS` doit contenir la ligne complète au format OpenSSH :

```text
serveur.example.com ssh-ed25519 AAAA...clé-publique-du-serveur...
```

Avec un port différent de 22, utilisez `[serveur.example.com]:2222` à la place du nom seul. Cette clé d’hôte est différente de la clé de l’utilisateur `deploy`.

## 2. Configurer GitHub

Créez l’environnement `production` dans **Settings → Environments** et configurez ses secrets et variables (ou utilisez les paramètres du dépôt dans **Settings → Secrets and variables → Actions**).

Secrets obligatoires :

| Nom | Contenu |
| --- | --- |
| `SSH_HOST` | Nom DNS ou adresse IPv4 du serveur |
| `SSH_USER` | Utilisateur SSH dédié, par exemple `deploy` |
| `SSH_PRIVATE_KEY` | Clé privée complète, avec ses lignes BEGIN/END |
| `SSH_PASSPHRASE` | Phrase secrète de la clé privée ; facultatif si la clé n’est pas chiffrée |
| `SSH_KNOWN_HOSTS` | Clé publique d’hôte vérifiée, au format known_hosts |

Variables :

| Nom | Valeur |
| --- | --- |
| `DEPLOY_PATH` | Obligatoire : chemin absolu dédié, par exemple `/var/www/agronex` |
| `SSH_PORT` | Facultatif : `22` par défaut |
| `VITE_API_BASE_URL` | Facultatif : `/api` par défaut, ou URL publique de l’API |

Les variables `VITE_*` sont incorporées au JavaScript public à la compilation : elles ne doivent contenir aucun secret. Une modification nécessite un nouveau déploiement.

## 3. Configurer le domaine

Adaptez `deploy/nginx.conf.example` à votre domaine et au même chemin que `DEPLOY_PATH`, puis installez cette configuration sur le serveur. Le fallback vers `index.html` permet l’accès direct aux routes `/login`, `/mot-de-passe-oublie` et `/reset-password`.

Le modèle est prévu pour une application à la racine du domaine, avec HTTPS à configurer sur le serveur ou le proxy. `/api/` répond temporairement 503 ; remplacez cette partie par le proxy du backend lorsqu’il sera disponible. Si l’API utilise un autre domaine, configurez aussi ses règles CORS et ses cookies pour le frontend.

## 4. Lancer le déploiement

Publiez le projet dans votre dépôt GitHub, y compris `package-lock.json`, `.github/`, `scripts/` et `deploy/`. Poussez sur `main`, ou lancez **Actions → Deploy AGRONEX via SSH → Run workflow** depuis `main`.

Les assets sont envoyés avant `index.html`. Les anciens assets sont conservés pour les sessions ouvertes ; aucun fichier distant n’est supprimé automatiquement. Prévoyez leur nettoyage périodique selon votre politique de conservation. Le transfert ne constitue pas un système de releases avec rollback automatique.

Après le premier déploiement, ouvrez le domaine, actualisez `/login` directement et vérifiez les images et le favicon. Les formulaires d’authentification nécessitent toujours le futur backend.

Référence : [configuration des secrets GitHub Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets).
