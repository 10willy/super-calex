# Guide de Déploiement Local - CALEX'OPTIC

## 📋 Prérequis Système

### Système d'Exploitation
- **Windows 10/11** (recommandé pour XAMPP)
- **macOS 10.15+** ou **Linux Ubuntu 18.04+**

### Logiciels Requis

#### 1. Node.js et npm
```bash
# Version minimale requise
Node.js: 18.0.0 ou supérieur
npm: 8.0.0 ou supérieur

# Vérification
node --version
npm --version
```

#### 2. XAMPP (pour MySQL)
- **Télécharger**: [https://www.apachefriends.org/fr/download.html](https://www.apachefriends.org/fr/download.html)
- **Version**: 8.1.0 ou supérieur
- **Composants requis**: Apache, MySQL, PHP

#### 3. Git (optionnel mais recommandé)
```bash
# Vérification
git --version
```

## 🗄️ Configuration Base de Données

### 1. Installation et Configuration XAMPP

1. **Télécharger et installer XAMPP**
   - Aller sur [https://www.apachefriends.org](https://www.apachefriends.org)
   - Télécharger la version pour votre OS
   - Installer avec les composants par défaut

2. **Démarrer les services**
   ```
   - Ouvrir XAMPP Control Panel
   - Démarrer Apache
   - Démarrer MySQL
   ```

3. **Créer la base de données**
   ```sql
   -- Via phpMyAdmin (http://localhost/phpmyadmin)
   CREATE DATABASE calex_optic CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

### 2. Configuration par défaut MySQL XAMPP
```
Host: localhost
Port: 3306
Utilisateur: root
Mot de passe: (vide par défaut)
Base de données: calex_optic
```

## 📦 Installation du Projet

### 1. Cloner ou télécharger le projet
```bash
# Si vous avez Git
git clone <url-du-repo>
cd calex-optic

# Ou décompresser le ZIP téléchargé
```

### 2. Installer les dépendances
```bash
# Dans le répertoire racine du projet
npm install

# Si vous rencontrez des erreurs
npm install --legacy-peer-deps
```

### 3. Configuration de l'environnement
```bash
# Copier le fichier .env d'exemple
cp .env.example .env

# Ou créer directement le fichier .env
```

### 4. Contenu du fichier .env
```env
# Base de données - Configuration XAMPP par défaut
DATABASE_URL="mysql://root:@localhost:3306/calex_optic"

# Authentification
JWT_SECRET="calex-optic-secret-key-change-in-production"
JWT_EXPIRES_IN="24h"

# Paramètres de connexion MySQL (optionnel)
DB_CONNECTION_LIMIT="10"
DB_TIMEOUT="60000"
```

## 🚀 Lancement de l'Application

### 1. Vérification préalable
```bash
# Vérifier que XAMPP MySQL est démarré
# Vérifier dans XAMPP Control Panel que MySQL est "Running"

# Tester la connexion à la base de données
node scripts/validate-environment.js
```

### 2. Démarrage du serveur de développement
```bash
# Lancer l'application en mode développement
npm run dev

# L'application sera accessible ��:
# http://localhost:8080
```

### 3. Initialisation automatique
Au premier démarrage, l'application va :
- Créer automatiquement les tables de base de données
- Insérer les données de démonstration
- Créer les utilisateurs par défaut

## 👥 Comptes de Démonstration

### Comptes Prédéfinis
```
🔑 Administrateur
Email: admin@calexoptic.com
Mot de passe: Admin@2024!

🔑 Commercial
Email: commercial@calexoptic.com
Mot de passe: Commercial@2024!

🔑 Médecin
Email: doctor@calexoptic.com
Mot de passe: Doctor@2024!

🔑 Réceptionniste
Email: receptionist@calexoptic.com
Mot de passe: Reception@2024!

🔑 Caissier
Email: cashier@calexoptic.com
Mot de passe: Cashier@2024!

🔑 Technicien
Email: technician@calexoptic.com
Mot de passe: Tech@2024!

🔑 Gestionnaire Assurance
Email: insurance@calexoptic.com
Mot de passe: Insurance@2024!

🔑 Comptable
Email: accountant@calexoptic.com
Mot de passe: Account@2024!
```

## 🧪 Tests et Validation

### 1. Validation de l'environnement
```bash
# Vérifier la configuration complète
node scripts/validate-environment.js
```

### 2. Tests API complets
```bash
# Tester toutes les routes API
node scripts/test-api-routes.js
```

### 3. Validation système complète
```bash
# Test complet du système
node scripts/system-validation.js
```

### 4. Tests dans l'interface
```
🧪 Page de test système
http://localhost:8080/system-health

🔐 Test d'authentification commerciale
http://localhost:8080/commercial-test
```

## 🔧 Résolution des Problèmes Courants

### Problème 1: "Cannot connect to MySQL"
**Solutions:**
1. Vérifier que XAMPP MySQL est démarré
2. Vérifier que le port 3306 n'est pas bloqué
3. Vérifier la configuration DATABASE_URL dans .env

### Problème 2: "Port 8080 already in use"
**Solutions:**
```bash
# Modifier le port dans vite.config.ts
# Ou arrêter le processus utilisant le port
npx kill-port 8080
```

### Problème 3: "Module not found"
**Solutions:**
```bash
# Réinstaller les dépendances
rm -rf node_modules package-lock.json
npm install
```

### Problème 4: "Database tables not created"
**Solutions:**
1. Vérifier que la base de données `calex_optic` existe
2. Redémarrer l'application pour relancer l'initialisation
3. Vérifier les logs serveur pour plus de détails

## 📊 Mode Fallback (Sans MySQL)

### Fonctionnement Automatique
Si MySQL n'est pas disponible, l'application fonctionne automatiquement en mode fallback :
- ✅ Authentification fonctionnelle
- ✅ Données de démonstration
- ✅ Interface utilisateur complète
- ⚠️ Données non persistantes

### Activation du Mode Complet
Pour activer toutes les fonctionnalités :
1. Démarrer XAMPP MySQL
2. Redémarrer l'application (`npm run dev`)
3. Les données seront automatiquement synchronisées

## 🌐 URLs d'Accès

### Application Principale
```
🏠 Page d'accueil: http://localhost:8080
🔐 Page de connexion: http://localhost:8080/login
```

### Modules Principaux
```
👥 Gestion des patients: http://localhost:8080/patients
🎯 Prospects commerciaux: http://localhost:8080/prospects
🏥 Consultations: http://localhost:8080/consultations
🔧 Atelier technique: http://localhost:8080/workshop
💰 Paiements: http://localhost:8080/payments
📊 Rapports: http://localhost:8080/reports
```

### Pages de Test et Debug
```
🧪 Santé du système: http://localhost:8080/system-health
🔐 Test commercial: http://localhost:8080/commercial-test
🛠️ Debug auth: http://localhost:8080/auth-test
```

## 📈 Performance et Optimisation

### Recommandations Système
- **RAM**: 4 GB minimum, 8 GB recommandé
- **Stockage**: 2 GB d'espace libre
- **Processeur**: Dual-core minimum

### Optimisations MySQL
```sql
-- Dans phpMyAdmin, onglet Variables
key_buffer_size = 256M
table_cache = 256
sort_buffer_size = 1M
read_buffer_size = 1M
```

## 🔒 Sécurit��

### En Développement
- Les mots de passe de démonstration sont forts mais prédéfinis
- JWT_SECRET doit être changé en production
- Base de données accessible uniquement en local

### Checklist Sécurité
- [ ] Changer JWT_SECRET en production
- [ ] Modifier les mots de passe par défaut
- [ ] Configurer un pare-feu pour MySQL
- [ ] Utiliser HTTPS en production

## 📞 Support et Assistance

### Fichiers de Log
```
Logs serveur: Console de npm run dev
Logs MySQL: XAMPP Control Panel > MySQL > Logs
Logs navigation: Console développeur du navigateur (F12)
```

### Commandes de Diagnostic
```bash
# Vérifier l'état du serveur
curl http://localhost:8080/api/ping

# Vérifier la base de données
curl http://localhost:8080/api/database/status

# Tester l'authentification
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@calexoptic.com","password":"Admin@2024!"}'
```

## 📋 Checklist de Déploiement

### Avant le Démarrage
- [ ] XAMPP installé et MySQL démarré
- [ ] Node.js 18+ installé
- [ ] Fichier .env configuré
- [ ] Dependencies npm installées

### Après le Démarrage
- [ ] Application accessible sur http://localhost:8080
- [ ] Connexion avec compte admin réussie
- [ ] Base de données initialisée (via /system-health)
- [ ] Tests système passés

### Vérification Fonctionnelle
- [ ] Création d'un patient
- [ ] Création d'un prospect
- [ ] Consultation médicale
- [ ] Gestion des paiements
- [ ] Génération de rapports

---

## 🎉 Félicitations !

Si tous les points de la checklist sont validés, votre installation CALEX'OPTIC est prête pour utilisation en local !

Pour toute question ou problème, consultez les pages de test système disponibles dans l'application.
