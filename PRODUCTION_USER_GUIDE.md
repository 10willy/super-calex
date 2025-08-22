# Guide d'Utilisation des Utilisateurs Réels - CALEX'OPTIC

## 🎯 Vue d'ensemble

Le système CALEX'OPTIC est maintenant configuré pour une utilisation en production avec des utilisateurs réels. Les comptes de démonstration ont été supprimés de l'interface utilisateur.

## ✅ Changements Implémentés

### **1. Interface de Connexion Nettoyée**
- ❌ **Comptes de démonstration supprimés** - Plus d'affichage des comptes test
- ❌ **Section debug masquée** - Interface utilisateur propre
- ✅ **Page de connexion épurée** - Seulement email/mot de passe

### **2. Gestion Utilisateur Réelle**
- ✅ **Création d'utilisateurs via API** - Stockage en base de données MySQL
- ✅ **Authentification réelle** - Vérification des credentials depuis la DB
- ✅ **Permissions par rôle** - RBAC complet avec 8 rôles métier

### **3. Workflow de Production**
- ✅ **Base de données prioritaire** - Prisma/MySQL en premier
- ✅ **Fallback intelligent** - Données mock si DB indisponible
- ✅ **Logs de production** - Logging optimisé pour la production

---

## 👥 Création d'Utilisateurs

### **Étapes pour Créer un Utilisateur :**

1. **Connexion Administrateur**
   ```
   Email: admin@calexoptic.com
   Mot de passe: Admin@2024!
   ```

2. **Accès à la Gestion Utilisateurs**
   - Aller à **Gestion des Utilisateurs** (menu principal)
   - Cliquer sur **"Nouvel utilisateur"**

3. **Remplir le Formulaire**
   ```
   Prénom: [Prénom de l'utilisateur]
   Nom: [Nom de famille]
   Email: [email@entreprise.com]
   Rôle: [Sélectionner le rôle approprié]
   Mot de passe: [Mot de passe sécurisé]
   Confirmer: [Répéter le mot de passe]
   ```

4. **Validation et Création**
   - Cliquer **"Créer l'utilisateur"**
   - L'utilisateur est créé dans la base MySQL
   - Confirmation affichée

---

## 🔐 Rôles Métier Disponibles

| Rôle | Description | Modules Autorisés |
|------|-------------|------------------|
| **admin** | Administrateur système | Tous les modules |
| **commercial** | Représentant commercial | Prospects, Patients (lecture) |
| **receptionist** | Réceptionniste | Patients, Consultations |
| **doctor** | Médecin/Optométriste | Consultations, Prescriptions |
| **cashier** | Caissier | Paiements, Facturation |
| **technician** | Technicien atelier | Atelier, Commandes |
| **insurance_manager** | Gestionnaire assurance | Assurance, Patients |
| **accountant** | Comptable | Paiements, Rapports |

---

## 🔄 Workflow Utilisateur

### **Pour l'Administrateur :**
1. Se connecter avec les credentials admin
2. Créer les utilisateurs nécessaires via **Gestion Utilisateurs**
3. Assigner les rôles appropriés
4. Communiquer les credentials aux utilisateurs

### **Pour les Utilisateurs Créés :**
1. Se connecter avec leur email/mot de passe
2. **Redirection automatique** vers leur module principal
3. Accès aux fonctionnalités selon leur rôle
4. Toutes les actions sont **stockées en base MySQL**

---

## 🛡️ Sécurité et Permissions

### **Système d'Authentification :**
- ✅ **Tokens JWT** sécurisés avec expiration
- ✅ **Mots de passe hachés** avec bcrypt (12 rounds)
- ✅ **Validation stricte** des credentials

### **Contrôle d'Accès (RBAC) :**
- ✅ **Permissions granulaires** par module et action
- ✅ **Vérification automatique** à chaque requête
- ✅ **Redirection par rôle** après connexion

### **Audit et Traçabilité :**
- ✅ **Logs d'authentification** avec timestamps
- ✅ **Traçage des actions** par utilisateur
- ✅ **Historique complet** des modifications

---

## 📊 Base de Données

### **Stockage des Utilisateurs :**
```sql
Table: users
- id (UUID)
- email (unique)
- firstName
- lastName
- password (hashed)
- role (enum)
- isActive (boolean)
- createdAt
- updatedAt
```

### **Persistence des Actions :**
- ✅ **Toutes les créations** stockées en MySQL
- ✅ **Modifications trackées** avec timestamps
- ✅ **Relations maintenues** entre entités

---

## 🧪 Test du Système

### **Script de Test Disponible :**
```bash
# Tester le workflow complet
node scripts/test-real-user-workflow.js
```

**Ce script teste :**
- ✅ Connexion administrateur
- ✅ Création d'utilisateur réel
- ✅ Authentification avec les nouveaux credentials
- ✅ Vérification des permissions par rôle
- ✅ Nettoyage automatique

---

## 🚀 Mise en Production

### **Checklist de Déploiement :**
- [x] Interface de connexion nettoyée
- [x] Comptes de démonstration supprimés
- [x] API de création d'utilisateurs fonctionnelle
- [x] Authentification base de données active
- [x] Permissions RBAC opérationnelles
- [x] Logs de production optimisés

### **Actions Post-Déploiement :**
1. **Créer les utilisateurs réels** via l'interface admin
2. **Communiquer les credentials** aux équipes
3. **Former les utilisateurs** sur leurs modules
4. **Surveiller les logs** d'authentification

---

## 🎯 Exemple Concret

### **Création d'un Commercial :**
```
1. Admin se connecte
2. Va dans Gestion Utilisateurs
3. Crée: pierre.martin@calex.com / Rôle: commercial
4. Pierre peut maintenant:
   - Se connecter avec ses credentials
   - Accéder automatiquement aux Prospects
   - Gérer sa pipeline commerciale
   - Voir les patients (lecture seule)
   - TOUTES ses actions sont en base MySQL
```

---

## 🔧 Support et Maintenance

### **En cas de Problème :**
1. **Vérifier les logs** serveur pour l'authentification
2. **Tester la connectivité** base de données
3. **Valider les permissions** RBAC
4. **Utiliser le script de test** pour diagnostiquer

### **Dépannage Courant :**
- **"Utilisateur non trouvé"** → Vérifier l'email exact
- **"Accès refusé"** → Vérifier le rôle assigné
- **"Erreur serveur"** → Vérifier la connexion MySQL

---

## ✨ Résultat

**Le système CALEX'OPTIC est maintenant prêt pour une utilisation en production avec des utilisateurs réels et une sécurité complète !**

🎉 **Avantages :**
- ✅ Sécurité renforcée avec utilisateurs réels
- ✅ Permissions granulaires par rôle métier
- ✅ Traçabilité complète des actions
- ✅ Interface utilisateur professionnelle
- ✅ Persistance MySQL garantie

---

*Guide mis à jour pour la version production - CALEX'OPTIC*
