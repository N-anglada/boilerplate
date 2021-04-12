# 🎬 Filmotheque API — Projet IUT Node.js

API REST de gestion de films construite avec le framework **Hapi.js** et l'écosystème **hapipal**. Elle permet de gérer des utilisateurs, des films, un système de favoris, l'envoi d'emails et l'export CSV via un message broker.

---

## 📋 Table des matières

- [Présentation](#-présentation)
- [Stack technique](#-stack-technique)
- [Installation](#-installation)
- [Variables d'environnement](#-variables-denvironnement)
- [Lancement de l'application](#-lancement-de-lapplication)
- [Migrations](#-migrations)
- [Endpoints de l'API](#-endpoints-de-lapi)
- [Tests](#-tests)
- [Structure du projet](#-structure-du-projet)

---

## 🎯 Présentation

Ce projet est une API RESTful développée dans le cadre du cursus IUT BUT3. Elle implémente les fonctionnalités suivantes :

- **Gestion des utilisateurs** : inscription, connexion (JWT), modification, suppression
- **Gestion des films** : CRUD complet avec droits d'accès admin
- **Système de favoris** : ajout/suppression de films en favoris par utilisateur
- **Service mail** : envoi d'emails de bienvenue, notifications lors de la création/modification de films
- **Message broker** : export CSV des films via RabbitMQ et envoi par email
- **Authentification JWT** : tokens signés avec scopes `user` et `admin`

---

## 🛠 Stack technique

| Technologie                                       | Rôle                                   |
| ------------------------------------------------- | -------------------------------------- |
| **Hapi.js**                                       | Framework HTTP                         |
| **hapipal** (haute-couture, schmervice, schwifty) | Architecture de plugins, services, ORM |
| **Objection.js / Knex.js**                        | ORM et query builder                   |
| **MySQL**                                         | Base de données (production)           |
| **SQLite3**                                       | Base de données (tests, in-memory)     |
| **JWT (@hapi/jwt)**                               | Authentification par tokens            |
| **Bcrypt**                                        | Hashage des mots de passe              |
| **Nodemailer**                                    | Envoi d'emails SMTP                    |
| **amqplib**                                       | Client RabbitMQ (message broker)       |
| **Joi**                                           | Validation des données                 |
| **Lab / Code**                                    | Framework de tests unitaires           |

---

## ⚙️ Installation

### Prérequis

- **Node.js** v16+ (recommandé : v22)
- **MySQL** en cours d'exécution
- **RabbitMQ** (optionnel, pour l'export CSV)

### Étapes

```bash
# 1. Cloner le projet
git clone <url-du-repo>
cd iut-project

# 2. Installer les dépendances
npm install

# 3. Configurer les variables d'environnement
# Créer un fichier .env dans le dossier server/
cp server/.env.example server/.env
# Puis modifier les valeurs selon votre configuration
```

---

## 🔐 Variables d'environnement

Créer un fichier `server/.env` avec les variables suivantes :

```env
# ===== SERVEUR =====
PORT=3000
NODE_ENV=development

# ===== BASE DE DONNÉES (MySQL) =====
DB_HOST=0.0.0.0
DB_USER=root
DB_PASSWORD=hapi
DB_DATABASE=user
DB_PORT=3306

# ===== SERVICE MAIL (SMTP) =====
MAIL_HOST=smtp.ethereal.email
MAIL_PORT=587
MAIL_USER=votre_user@ethereal.email
MAIL_PASS=votre_mot_de_passe
MAIL_FROM=noreply@filmotheque.com

# ===== MESSAGE BROKER (RabbitMQ) =====
AMQP_URL=amqp://localhost
```

> **💡 Astuce** : Pour le développement, vous pouvez utiliser [Ethereal](https://ethereal.email/) pour tester les envois de mails sans configuration SMTP réelle.

### Détail des variables

| Variable      | Description                                         | Valeur par défaut  |
| ------------- | --------------------------------------------------- | ------------------ |
| `PORT`        | Port d'écoute du serveur                            | `3000`             |
| `NODE_ENV`    | Environnement (`development`, `production`, `test`) | —                  |
| `DB_HOST`     | Hôte de la base MySQL                               | `0.0.0.0`          |
| `DB_USER`     | Utilisateur MySQL                                   | `root`             |
| `DB_PASSWORD` | Mot de passe MySQL                                  | `hapi`             |
| `DB_DATABASE` | Nom de la base de données                           | `user`             |
| `DB_PORT`     | Port MySQL                                          | `3306`             |
| `MAIL_HOST`   | Serveur SMTP                                        | —                  |
| `MAIL_PORT`   | Port SMTP                                           | —                  |
| `MAIL_USER`   | Identifiant SMTP                                    | —                  |
| `MAIL_PASS`   | Mot de passe SMTP                                   | —                  |
| `MAIL_FROM`   | Adresse expéditeur                                  | —                  |
| `AMQP_URL`    | URL de connexion RabbitMQ                           | `amqp://localhost` |

---

## 🚀 Lancement de l'application

```bash
# Démarrer le serveur
npm start

# Le serveur sera accessible sur http://localhost:3000
```

L'application se lance via `node server`. Au démarrage, les migrations sont exécutées automatiquement (`migrateOnStart: true`), donc il n'est pas nécessaire de les lancer manuellement.

### Vérification

Après le démarrage, la documentation Swagger est accessible à l'adresse : `http://localhost:3000/documentation`

---

## 📦 Migrations

Les migrations sont définies dans `lib/migrations/` et s'exécutent **automatiquement** au démarrage du serveur grâce à Schwifty (`migrateOnStart: true`).

Les fichiers de migration disponibles :

| Fichier                            | Description                                                              |
| ---------------------------------- | ------------------------------------------------------------------------ |
| `0-users.js`                       | Création de la table `user` (firstName, lastName, email, role)           |
| `1-user-password-mail-username.js` | Ajout des colonnes `password`, `mail`, `username`                        |
| `3-movies.js`                      | Création de la table `movie` (title, description, releaseDate, director) |
| `4-favorites.js`                   | Création de la table `favorite` (userId, movieId, clé unique)            |

> **Note** : Si vous souhaitez relancer les migrations manuellement, vous pouvez supprimer votre base de données et redémarrer le serveur.

---

## 📡 Endpoints de l'API

### Utilisateurs

| Méthode  | Route         | Authentification | Description                  |
| -------- | ------------- | ---------------- | ---------------------------- |
| `POST`   | `/user`       | ❌ Non           | Inscription d'un utilisateur |
| `POST`   | `/user/login` | ❌ Non           | Connexion (retourne un JWT)  |
| `GET`    | `/users`      | ✅ user / admin  | Liste des utilisateurs       |
| `PATCH`  | `/user/{id}`  | ✅ admin         | Modifier un utilisateur      |
| `DELETE` | `/user/{id}`  | ✅ admin         | Supprimer un utilisateur     |

### Films

| Méthode  | Route         | Authentification | Description       |
| -------- | ------------- | ---------------- | ----------------- |
| `POST`   | `/movie`      | ✅ admin         | Créer un film     |
| `GET`    | `/movies`     | ✅ user / admin  | Liste des films   |
| `PATCH`  | `/movie/{id}` | ✅ admin         | Modifier un film  |
| `DELETE` | `/movie/{id}` | ✅ admin         | Supprimer un film |

### Favoris

| Méthode  | Route                           | Authentification | Description                       |
| -------- | ------------------------------- | ---------------- | --------------------------------- |
| `POST`   | `/user/{id}/favorite`           | ✅ user / admin  | Ajouter un film en favori         |
| `GET`    | `/user/{id}/favorites`          | ✅ user / admin  | Voir les favoris d'un utilisateur |
| `DELETE` | `/user/{id}/favorite/{movieId}` | ✅ user / admin  | Retirer un film des favoris       |

### Export

| Méthode | Route                | Authentification | Description                   |
| ------- | -------------------- | ---------------- | ----------------------------- |
| `POST`  | `/movies/csv-export` | ✅ admin         | Lancer l'export CSV par email |

---

## 🧪 Tests

Les tests unitaires utilisent **Lab** (framework de test Hapi.js) avec **@hapi/code** pour les assertions.

### Lancer les tests

```bash
# Exécuter tous les tests
npx lab test/index.js -a @hapi/code -m 10000

# Ou via npm (avec linting)
npm test
```

Les tests utilisent automatiquement une **base SQLite en mémoire** (pas besoin de MySQL pour les tests).

### Couverture des tests (31 tests)

- ✅ Déploiement du serveur et enregistrement des plugins
- ✅ Inscription utilisateur + validation des champs (5 tests)
- ✅ Connexion JWT + gestion des erreurs (3 tests)
- ✅ Protection des routes par authentification (2 tests)
- ✅ Protection des routes par scope admin (3 tests)
- ✅ CRUD Films avec permissions (6 tests)
- ✅ Ajout aux favoris + conflits + film inexistant (3 tests)
- ✅ Consultation des favoris (1 test)
- ✅ Suppression de favoris + vérification (3 tests)

---

## 📁 Structure du projet

```
iut-project/
├── lib/
│   ├── auth/
│   │   └── strategies/
│   │       └── jwt.js              # Stratégie d'authentification JWT
│   ├── migrations/
│   │   ├── 0-users.js              # Migration table user
│   │   ├── 1-user-password-*.js    # Migration password/mail/username
│   │   ├── 3-movies.js             # Migration table movie
│   │   └── 4-favorites.js          # Migration table favorite
│   ├── models/
│   │   ├── user.js                 # Modèle User (Schwifty/Objection)
│   │   ├── movie.js                # Modèle Movie
│   │   └── favorite.js             # Modèle Favorite
│   ├── routes/
│   │   ├── user.js                 # POST /user
│   │   ├── user-login.js           # POST /user/login
│   │   ├── user-update.js          # PATCH /user/{id}
│   │   ├── user-delete.js          # DELETE /user/{id}
│   │   ├── movie.js                # POST /movie
│   │   ├── movies.js               # GET /movies
│   │   ├── movie-update.js         # PATCH /movie/{id}
│   │   ├── movie-delete.js         # DELETE /movie/{id}
│   │   ├── favorite-add.js         # POST /user/{id}/favorite
│   │   ├── favorite-remove.js      # DELETE /user/{id}/favorite/{movieId}
│   │   ├── favorites.js            # GET /user/{id}/favorites
│   │   └── movies-csv-export.js    # POST /movies/csv-export
│   ├── services/
│   │   ├── user.js                 # Logique métier utilisateurs
│   │   ├── movie.js                # Logique métier films
│   │   ├── favorite.js             # Logique métier favoris
│   │   ├── mail.js                 # Service d'envoi d'emails
│   │   └── broker.js               # Service message broker (RabbitMQ)
│   └── plugins/
│       ├── @hapi.jwt.js            # Plugin JWT
│       ├── @hapipal.schmervice.js  # Plugin services
│       └── @hapipal.schwifty.js    # Plugin ORM + config DB
├── server/
│   ├── index.js                    # Point d'entrée serveur
│   ├── manifest.js                 # Configuration Glue/Confidence
│   └── plugins/
│       └── swagger.js              # Configuration Swagger
├── test/
│   └── index.js                    # Tests unitaires (31 tests)
├── package.json
└── README.md
```

---

## 👤 Auteur

**Nicolas Anglada** — Groupe G8 — BUT3 Informatique — IUT 2025-2026
