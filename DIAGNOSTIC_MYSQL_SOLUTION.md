# 🚨 DIAGNOSTIC MYSQL - CALEX'OPTIC

## ❌ PROBLÈME IDENTIFIÉ

**La base de données MySQL n'est pas connectée** - L'application fonctionne en mode "fallback" avec des données simulées.

### Symptômes observés :
- ✅ Application se charge normalement
- ❌ Prescriptions ne s'affichent pas dans "Nouvelle Commande" (Workshop)
- ❌ Données non persistantes entre les sessions
- ⚠️ Logs affichent : `Can't reach database server at localhost:3306`

## 🔍 ANALYSE DES LOGS

```
❌ Database connection failed: Can't reach database server at `localhost:3306`
⚠️ Database not available, falling back to mock data
📡 Data sync status: fallback (connected: false)
```

## 🎯 SOLUTIONS ÉTAPE PAR ÉTAPE

### 📋 SOLUTION 1: Vérifier et Démarrer MySQL (XAMPP)

1. **Ouvrir XAMPP Control Panel**
   - Localiser XAMPP sur votre ordinateur
   - Lancer "XAMPP Control Panel" en tant qu'administrateur

2. **Démarrer MySQL**
   - Cliquer sur "Start" à côté de MySQL
   - Attendre que le statut devienne "Running" (vert)
   - Vérifier que le port affiché est 3306

3. **Vérifier phpMyAdmin**
   - Aller sur: http://localhost/phpmyadmin
   - Se connecter avec : user = `root`, password = `(vide)`

### 📋 SOLUTION 2: Créer/Vérifier la Base de Données

1. **Dans phpMyAdmin**
   - Créer une nouvelle base de données : `calex_optic`
   - Collation : `utf8mb4_unicode_ci`

2. **Ou via commande SQL**
   ```sql
   CREATE DATABASE IF NOT EXISTS `calex_optic` 
   CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

### 📋 SOLUTION 3: Configurer Prisma

1. **Générer le client Prisma**
   ```bash
   npx prisma generate
   ```

2. **Appliquer les migrations**
   ```bash
   npx prisma migrate dev --name init
   ```

3. **Alternative : Reset de la base**
   ```bash
   npx prisma migrate reset
   ```

### 📋 SOLUTION 4: Vérifier la Configuration

1. **Fichier .env** (déjà correct)
   ```
   DATABASE_URL="mysql://root:@localhost:3306/calex_optic"
   ```

2. **Test de connexion**
   ```bash
   node quick-db-test.js
   ```

## 🔧 COMMANDES DE DIAGNOSTIC

### Test de Connexion Rapide
```bash
# Dans le terminal du projet
node quick-db-test.js
```

### Diagnostic Complet
```bash
# Dans le dossier scripts
node diagnose-mysql.js
```

### Vérification des Ports
```bash
netstat -an | grep :3306
```

## ✅ VÉRIFICATION DE LA SOLUTION

1. **Test API**
   - Aller sur: http://localhost:8080/api/ping
   - Vérifier que `"database": "up"`

2. **Test dans l'Application**
   - Aller dans Workshop → Nouvelle Commande
   - Vérifier que les prescriptions s'affichent

3. **Logs du Serveur**
   - Plus de messages "fallback"
   - Messages de connexion réussie

## 🚨 PROBLÈMES COURANTS

### Port 3306 déjà utilisé
```bash
# Trouver le processus
netstat -ano | findstr :3306
# Arrêter le processus conflictuel
```

### Permissions MySQL
- Redémarrer XAMPP en tant qu'administrateur
- Vérifier les logs MySQL dans XAMPP

### Firewall/Antivirus
- Autoriser XAMPP dans le firewall
- Désactiver temporairement l'antivirus pour tester

## 📞 AIDE SUPPLÉMENTAIRE

### Si MySQL ne démarre pas dans XAMPP
1. Changer le port MySQL (3306 → 3307)
2. Mettre à jour DATABASE_URL en conséquence
3. Redémarrer l'application

### Si Prisma ne se connecte pas
1. Vérifier que la base `calex_optic` existe
2. Tester la connexion directe avec mysql2
3. Régénérer le client Prisma

## 🎉 RÉSULTAT ATTENDU

Une fois la solution appliquée :
- ✅ MySQL connecté et opérationnel
- ✅ Base `calex_optic` créée avec toutes les tables
- ✅ Prescriptions visibles dans Workshop
- ✅ Données persistantes entre sessions
- ✅ Mode "fallback" désactivé

---

**💡 Note Importante :** Le mode "fallback" est une fonctionnalit�� de sécurité qui permet à l'application de continuer à fonctionner même sans base de données, mais les données ne sont pas persistantes.
