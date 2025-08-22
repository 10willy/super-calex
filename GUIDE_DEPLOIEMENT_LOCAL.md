# 🏥 CALEX'OPTIC - Guide de Déploiement Local

## 📋 PRÉREQUIS SYSTÈME

### Logiciels Requis
- **Node.js** v16 ou supérieur
- **XAMPP** avec MySQL
- **Git** (optionnel, pour les mises à jour)
- **Navigateur web** moderne (Chrome, Firefox, Edge)

### Vérification des Prérequis
```bash
node --version  # Doit afficher v16+ 
npm --version   # Doit afficher 7+
```

## 🚀 INSTALLATION RAPIDE

### 1. Démarrer XAMPP MySQL
```
1. Ouvrir XAMPP Control Panel
2. Cliquer "Start" sur MySQL
3. Vérifier que le statut devient "Running" (vert)
4. Port par défaut: 3306
```

### 2. Configuration Automatique
```bash
# Dans le répertoire du projet
node setup-complete-application.js
```

Ce script va automatiquement :
- ✅ Vérifier la connexion MySQL
- ✅ Créer la base de données `calex_optic`
- ✅ Appliquer les migrations Prisma
- ✅ Créer des données de test complètes
- ✅ Valider tous les modules

### 3. Démarrer l'Application
```bash
npm run dev
```

📍 **Application disponible sur :** http://localhost:8080

## 🔐 COMPTES DE TEST

### Administrateur
```
Email: admin@calexoptic.com
Mot de passe: admin123
Rôle: Administrateur système
```

### Docteur
```
Email: docteur@calexoptic.com
Mot de passe: doctor123
Rôle: Médecin ophtalmologue
```

### Commerciaux
```
Marie DUPONT: marie.dupont@calexoptic.com
Paul NGOMO: paul.ngomo@calexoptic.com
Mot de passe: commercial123
```

## 📊 DONNÉES DE TEST INCLUSES

### Parcours Client Complet
- **👥 Prospects** : Leads commerciaux avec statuts
- **🧑‍⚕️ Patients** : Clients convertis avec informations complètes
- **🏥 Consultations** : Rendez-vous médicaux avec médecins
- **📋 Prescriptions** : Ordonnances avec corrections optiques
- **🔬 Examens** : Tests complémentaires prescrits
- **👓 Commandes Verres** : Commandes chez fournisseurs
- **💰 Paiements** : Transactions avec différents statuts
- **🛡️ Assurance** : Demandes de prise en charge

### Fournisseurs Configurés
- **SIVO** : Fournisseur local
- **ETRANGER** : Import international

## 🧪 VALIDATION DU SYSTÈME

### Test Automatique
```bash
node validate-all-modules.js
```

### Tests Manuels Recommandés

#### 1. Module Patients
- ✅ Affichage de la liste des patients
- ✅ Création d'un nouveau patient
- ✅ Recherche par nom/téléphone
- ✅ Consultation du dossier patient

#### 2. Module Consultations
- ✅ Planification d'une consultation
- ✅ Création d'une prescription
- ✅ Ajout d'examens complémentaires
- ✅ Génération PDF ordonnance

#### 3. Module Workshop (Atelier)
- ✅ Nouvelle commande de verres
- ✅ Sélection prescription (doit afficher les données)
- ✅ Choix du fournisseur
- ✅ Suivi des commandes

#### 4. Module Paiements
- ✅ Enregistrement paiement
- ✅ Génération de reçus
- ✅ Suivi des impayés

#### 5. Module Assurance
- ✅ Création demande prise en charge
- ✅ Modification statut demande
- ✅ Génération proforma PDF

#### 6. Module Rapports
- ✅ Rapports financiers
- ✅ Archivage PDF comptable
- ✅ Statistiques temps réel

## 🔧 CONFIGURATION AVANCÉE

### Variables d'Environnement (.env)
```env
# Base de données
DATABASE_URL="mysql://root:@localhost:3306/calex_optic"

# Authentification
JWT_SECRET="calex-optic-secret-key-change-in-production"
JWT_EXPIRES_IN="24h"

# Performance MySQL
DB_CONNECTION_LIMIT="10"
DB_TIMEOUT="60000"
```

### Ports Utilisés
- **Application** : 8080
- **MySQL** : 3306
- **phpMyAdmin** : 80 (via XAMPP)

## 🛠️ DÉPANNAGE

### Problème : Prescriptions ne s'affichent pas
```bash
# Vérifier la connexion MySQL
node quick-db-test.js

# Si échec, vérifier XAMPP MySQL
# Redémarrer si nécessaire
```

### Problème : Erreur Prisma
```bash
# Régénérer le client
npx prisma generate

# Appliquer les migrations
npx prisma migrate dev
```

### Problème : Port 3306 occupé
```bash
# Trouver le processus
netstat -ano | findstr :3306

# Arrêter le processus conflictuel
# Ou changer le port MySQL dans XAMPP
```

### Problème : Base de données vide
```bash
# Recréer les données
node setup-complete-application.js
```

## 📱 UTILISATION QUOTIDIENNE

### Workflow Typique

#### 1. Démarrage Journalier
```
1. Démarrer XAMPP MySQL
2. Lancer: npm run dev
3. Connexion avec votre compte
```

#### 2. Nouveau Patient (Commercial)
```
1. Prospects → Nouveau Prospect
2. Remplir informations contact
3. Planifier rendez-vous
4. Convertir en Patient
```

#### 3. Consultation (Docteur)
```
1. Consultations → Nouvelle Consultation
2. Examiner le patient
3. Créer prescription si nécessaire
4. Prescrire examens complémentaires
5. Imprimer ordonnance PDF
```

#### 4. Commande Verres (Atelier)
```
1. Workshop → Nouvelle Commande
2. Sélectionner prescription patient
3. Choisir fournisseur (SIVO/ETRANGER)
4. Valider commande
5. Suivre statut livraison
```

#### 5. Paiement (Réception)
```
1. Paiements → Nouveau Paiement
2. Sélectionner patient
3. Enregistrer montant
4. Imprimer reçu
```

#### 6. Assurance
```
1. Assurance → Nouvelle Demande
2. Remplir informations patient assuré
3. Générer proforma PDF
4. Modifier statut selon retour assurance
```

## 📊 MAINTENANCE

### Sauvegarde Base de Données
```bash
# Via phpMyAdmin
1. Aller sur http://localhost/phpmyadmin
2. Sélectionner base "calex_optic"
3. Onglet "Exporter"
4. Format SQL, télécharger

# Via ligne de commande
mysqldump -u root -p calex_optic > backup_calex_optic.sql
```

### Nettoyage Périodique
```bash
# Nettoyer les logs
npm run clean:logs

# Nettoyer le cache
npm run clean:cache

# Optimiser la base
# Via phpMyAdmin → Opérations → Optimiser
```

### Mises à Jour
```bash
# Mettre à jour les dépendances
npm update

# Appliquer nouvelles migrations
npx prisma migrate dev

# Régénérer le client
npx prisma generate
```

## 🔒 SÉCURITÉ

### Recommandations Production
1. **Changer les mots de passe par défaut**
2. **Configurer mot de passe MySQL**
3. **Utiliser HTTPS en production**
4. **Sauvegardes automatiques**
5. **Accès réseau limité**

### Comptes Utilisateur Réels
```
1. Supprimer/Modifier les comptes de test
2. Créer vos utilisateurs réels
3. Configurer les permissions appropriées
4. Former les utilisateurs aux workflows
```

## 📞 SUPPORT

### Vérifications Rapides
- ✅ XAMPP MySQL démarré
- ✅ Base "calex_optic" existe
- ✅ Application sur http://localhost:8080
- ✅ Connexion avec comptes de test

### Logs Utiles
- **Application** : Console du navigateur (F12)
- **Serveur** : Terminal npm run dev
- **MySQL** : Logs XAMPP

### Resources
- **phpMyAdmin** : http://localhost/phpmyadmin
- **API Status** : http://localhost:8080/api/ping
- **Documentation Prisma** : https://prisma.io/docs

---

## ✅ CHECKLIST DE DÉPLOIEMENT

- [ ] XAMPP installé et MySQL démarré
- [ ] Base de données "calex_optic" créée
- [ ] Script `setup-complete-application.js` exécuté avec succès
- [ ] Script `validate-all-modules.js` passé à 100%
- [ ] Application démarrée sur http://localhost:8080
- [ ] Connexion administrateur fonctionnelle
- [ ] Test création patient réussi
- [ ] Test consultation avec prescription réussi
- [ ] Test commande verres avec données affichées
- [ ] Test paiement et génération reçu
- [ ] Test demande assurance et PDF
- [ ] Comptes utilisateurs réels créés
- [ ] Formation utilisateurs effectuée

🎉 **Félicitations ! Votre système CALEX'OPTIC est opérationnel !**
