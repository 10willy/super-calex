# CALEX'OPTIC - Système de Gestion Optique

## 🎯 Vue d'Ensemble

CALEX'OPTIC est un système de gestion complet pour centres optiques au Cameroun, développé avec React, TypeScript, Express.js et MySQL. Il offre une gestion intégrée des patients, prospects commerciaux, consultations, ateliers techniques et paiements avec un système de fallback robuste.

## ✨ Fonctionnalités Principales

### 👥 Gestion des Utilisateurs (RBAC)

- **Administrateur** : Gestion complète du système
- **Commercial** : Prospection et ventes
- **Médecin** : Consultations et prescriptions
- **Réceptionniste** : Accueil et rendez-vous
- **Technicien** : Atelier et montage
- **Caissier** : Paiements et transactions
- **Gestionnaire Assurance** : Traitement des dossiers
- **Comptable** : Finances et rapports

### 🏥 Modules Métier

- **Patients** : Dossiers complets avec workflow intégré
- **Prospects** : CRM commercial avec conversion automatique
- **Consultations** : Examens médicaux et prescriptions
- **Atelier** : Gestion des commandes de verres
- **Paiements** : Transactions avec support assurance
- **Rapports** : Analytics temps réel et KPIs

### 🔄 Système Hybride

- **Base de données MySQL** : Stockage persistant via XAMPP
- **Fallback automatique** : Fonctionnement hors ligne
- **Synchronisation** : Données cohérentes entre les modes

## 🚀 Démarrage Rapide

### Prérequis

- **Node.js 18+** ([Télécharger](https://nodejs.org/))
- **XAMPP** ([Télécharger](https://www.apachefriends.org/fr/download.html))

### Installation Express (5 minutes)

1. **Cloner/Décompresser le projet**

```bash
cd calex-optic
```

2. **Installer les dépendances**

```bash
npm install
```

3. **Configurer l'environnement**

```bash
# Créer le fichier .env
echo 'DATABASE_URL="mysql://root:@localhost:3306/calex_optic"
JWT_SECRET="calex-optic-secret-key-change-in-production"
JWT_EXPIRES_IN="24h"' > .env
```

4. **Démarrer XAMPP MySQL** (optionnel)

- Ouvrir XAMPP Control Panel
- Démarrer MySQL
- Créer la base `calex_optic` via phpMyAdmin

5. **Lancer l'application**

```bash
npm run dev
```

6. **Accéder à l'application**

- **URL** : [http://localhost:8080](http://localhost:8080)
- **Admin** : `admin@calexoptic.com` / `Admin@2024!`
- **Commercial** : `commercial@calexoptic.com` / `Commercial@2024!`

## ✅ Vérification du Workflow (Conformité Prisma + MySQL)

Cette application implémente un flux complet et conforme au schéma Prisma, avec stockage MySQL, pour:

- Création Patient → Consultation → Prescription → Commande de verres → Examen → Paiement
- Statuts atelier et dates automatiques (ex: RECEIVED → receivedDate)

Prérequis (base):

- MySQL démarré (XAMPP ou Docker), base calex_optic accessible
- Prisma généré et schéma poussé

Commandes:

```bash
npm run db:generate
npm run db:push
node scripts/e2e-crud-tests.mjs
```

Ce test E2E crée réellement en base:

- Supplier, Patient, Consultation (avec doctorId), Prescription (champs yeux plats: rightSphere, ...), Lens Order, Exam, Payment
- Puis relit chaque enregistrement (GET) pour valider la persistance.

Principales routes utilisées (protégées par JWT):

- POST /api/patients
- POST /api/consultations
- POST /api/prescriptions
- POST /api/lens-orders
- POST /api/exams
- POST /api/payments
- GET /api/consultations/:id, /api/prescriptions/:id, /api/exams/consultation/:id, /api/lens-orders/:id, /api/payments/:id

Concordance Prisma (extraits):

- Prescription: champs plats (rightSphere/leftSphere Decimal, rightAxis/leftAxis Int, frameType/lensType string)
- LensOrder: cost Decimal, status enum (ORDERED..READY), dates: orderDate/expectedDelivery/receivedDate
- Payment: amount/amountPaid/remainingAmount Decimal, status enum (PENDING/PARTIAL/COMPLETED)
- Consultation: patientId/doctorId, date DateTime, status enum
- Patient: acquisitionSource par défaut DIRECT

Vérifications clés:

- Types numériques convertis (parseFloat) pour DECIMAL
- Dates ISO converties en Date
- Contrainte unique et FK validées; transactions utilisées quand nécessaire (patient+assurance)
- Statuts atelier mettent à jour les dates correspondantes

Dépannage:

```bash
node scripts/check-database.js      # diagnostic MySQL
curl http://localhost:8080/api/ping # santé serveur
```

## 🧪 Tests et Validation

### Validation Automatique

```bash
# Vérifier l'environnement complet
node scripts/validate-environment.js

# Tester toutes les API
node scripts/test-api-routes.js

# Validation système complète
node scripts/system-validation.js
```

### Tests Interface Web

- **Santé système** : [http://localhost:8080/system-health](http://localhost:8080/system-health)
- **Test commercial** : [http://localhost:8080/commercial-test](http://localhost:8080/commercial-test)

## 🔑 Comptes de Démonstration

| Rôle               | Email                         | Mot de passe       |
| ------------------ | ----------------------------- | ------------------ |
| **Administrateur** | `admin@calexoptic.com`        | `Admin@2024!`      |
| **Commercial**     | `commercial@calexoptic.com`   | `Commercial@2024!` |
| **Médecin**        | `doctor@calexoptic.com`       | `Doctor@2024!`     |
| **Réceptionniste** | `receptionist@calexoptic.com` | `Reception@2024!`  |
| **Caissier**       | `cashier@calexoptic.com`      | `Cashier@2024!`    |
| **Technicien**     | `technician@calexoptic.com`   | `Tech@2024!`       |
| **Assurance**      | `insurance@calexoptic.com`    | `Insurance@2024!`  |
| **Comptable**      | `accountant@calexoptic.com`   | `Account@2024!`    |

## 🗄️ Base de Données

### Mode MySQL (Production)

- **Stockage persistant** avec XAMPP
- **Performances optimales**
- **Données sauvegardées**

### Mode Fallback (Sans MySQL)

- **Démarrage instantané** sans configuration
- **Données de démonstration**
- **Interface complètement fonctionnelle**
- **Idéal pour tests et démonstrations**

> 💡 L'application détecte automatiquement MySQL et bascule en mode fallback si nécessaire

## 🏗️ Architecture Technique

### Frontend

- **React 18** avec TypeScript
- **Vite** pour le build rapide
- **Tailwind CSS** + **shadcn/ui**
- **Recharts** pour les graphiques
- **React Router** pour la navigation

### Backend

- **Express.js** avec TypeScript
- **Prisma ORM** pour MySQL
- **JWT** authentification
- **bcrypt** pour les mots de passe
- **RBAC** système de permissions

### Base de Données

- **MySQL 8.0+** via XAMPP
- **Prisma** migrations automatiques
- **Fallback** système de données en mémoire

## 📁 Structure du Projet

```
calex-optic/
├── client/                 # Frontend React
│   ├── components/         # Composants UI réutilisables
│   ├── pages/             # Pages de l'application
│   ├── lib/               # Utilitaires frontend
│   └─��� hooks/             # React hooks personnalisés
├── server/                 # Backend Express
│   ├── routes/            # Routes API
│   ├── lib/               # Utilitaires backend
│   └── index.ts           # Point d'entrée serveur
├── shared/                 # Types partagés
├── prisma/                # Schéma et migrations
├── scripts/               # Scripts d'utilitaires
└── docs/                  # Documentation
```

## 🛠️ Développement

### Commandes Utiles

```bash
# Développement
npm run dev                 # Démarrer en mode dev

# Build
npm run build              # Construire pour production
npm run preview            # Prévisualiser le build

# Base de données
npx prisma generate        # Générer le client Prisma
npx prisma migrate dev     # Appliquer les migrations
npx prisma studio         # Interface graphique DB

# Tests
npm run test              # Tests unitaires
npm run type-check        # Vérification TypeScript
```

### Variables d'Environnement

```env
# Base de données
DATABASE_URL="mysql://root:@localhost:3306/calex_optic"

# Authentification
JWT_SECRET="votre-clé-secrète-très-longue"
JWT_EXPIRES_IN="24h"

# Développement (optionnel)
NODE_ENV="development"
PORT="8080"
```

## 🔧 Résolution des Problèmes

### Problèmes Courants

**❌ "Cannot connect to database"**

```bash
# Solution : Démarrer XAMPP MySQL ou utiliser le mode fallback
# L'application fonctionne automatiquement sans MySQL
```

**❌ "Port 8080 already in use"**

```bash
# Solution : Changer le port ou arrêter le processus
npx kill-port 8080
```

**❌ "Module not found"**

```bash
# Solution : Réinstaller les dépendances
rm -rf node_modules package-lock.json
npm install
```

### Diagnostic

```bash
# Vérifier l'état complet du système
node scripts/system-validation.js

# Tester la connectivité
curl http://localhost:8080/api/ping
```

## 📚 Documentation

- **[Guide de Déploiement Local](DEPLOYMENT_LOCAL.md)** - Instructions détaillées
- **[Guide Utilisateur](PRODUCTION_USER_GUIDE.md)** - Utilisation quotidienne
- **[Architecture RBAC](RBAC_TESTING_GUIDE.md)** - Système de permissions
- **[API Documentation](USER_MANAGEMENT_API.md)** - Endpoints disponibles

## 🤝 Contribution

1. Fork le projet
2. Créer une branche feature (`git checkout -b feature/AmazingFeature`)
3. Commit les changements (`git commit -m 'Add some AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📄 Licence

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.

## 🏢 À Propos

Développé pour les centres optiques camerounais avec une architecture moderne et robuste, permettant une gestion complète des activités métier avec ou sans connectivité base de données.

### Caractéristiques Uniques

- ✅ **Déploiement sans configuration** - Fonctionne immédiatement
- ✅ **Mode hors ligne intégré** - Continuité de service garantie
- ✅ **Interface adaptée au contexte local** - Conçu pour le Cameroun
- ✅ **Système de permissions avancé** - Sécurité par rôle
- ✅ **Synchronisation automatique** - Données cohérentes

---

### 🎉 Prêt à Commencer ?

```bash
npm install && npm run dev
```

Puis ouvrez [http://localhost:8080](http://localhost:8080) et connectez-vous avec `admin@calexoptic.com` / `Admin@2024!`

**Besoin d'aide ?** Consultez les pages de test intégrées à l'application !
