# Guide de Test RBAC - Contrôle d'Accès Basé sur les Rôles

## Vue d'ensemble

Ce guide décrit comment tester que les utilisateurs créés peuvent effectuer toutes les actions autorisées par leur rôle assigné lors de leur connexion.

## Améliorations Implémentées

### 1. Système d'autorisation amélioré

- **Middleware RBAC** : `authorizeModule()` vérifie les permissions granulaires
- **Audit automatique** : `auditAction()` trace toutes les actions utilisateur
- **Gestion d'erreurs** : Messages d'erreur détaillés avec contexte

### 2. Composants d'interface

- **UserPermissions** : Affichage détaillé des permissions par rôle
- **PermissionGates** : Composants pour l'affichage conditionnel
- **usePermissions** : Hook pour vérification facile des permissions

### 3. Routes protégées

Toutes les routes API utilisent maintenant le système RBAC complet :
- `/api/patients/*` - Permissions selon le module 'patients'
- `/api/prospects/*` - Permissions selon le module 'prospects'
- `/api/consultations/*` - Permissions selon le module 'consultations'
- `/api/payments/*` - Permissions selon le module 'payments'

## Plan de Test par Rôle

### 👑 ADMINISTRATEUR (admin)
**Permissions attendues :** Accès complet à tous les modules

**Tests à effectuer :**
1. ✅ Créer, modifier, supprimer des patients
2. ✅ Gérer tous les prospects et consultations
3. ✅ Approuver les paiements et assurances
4. ✅ Accéder à la gestion des utilisateurs
5. ✅ Voir tous les rapports système
6. ✅ Exporter/importer des données

**URL de test :** Toutes les pages disponibles

---

### 🏥 MÉDECIN (doctor)
**Permissions attendues :** Consultations complètes, patients en écriture

**Tests à effectuer :**
1. ✅ Créer et modifier des patients
2. ✅ Consulter tous les prospects (lecture seule)
3. ✅ Créer, modifier et approuver des consultations
4. ✅ Gérer les assurances (création/modification)
5. ❌ NE PEUT PAS supprimer des patients
6. ❌ NE PEUT PAS gérer les utilisateurs

**URLs de test :**
- `/patients` - Doit voir les boutons Créer/Modifier
- `/consultations` - Accès complet
- `/prospects` - Lecture seule
- `/users` - Accès refusé

---

### 💼 COMMERCIAL (commercial)
**Permissions attendues :** Prospects complets (ses données), patients en lecture

**Tests à effectuer :**
1. ✅ Créer, modifier ses prospects
2. ✅ Consulter les patients (lecture seule)
3. ✅ Voir ses consultations uniquement
4. ✅ Exporter ses données
5. ❌ NE PEUT PAS modifier les patients d'autres
6. ❌ NE PEUT PAS accéder aux paiements

**URLs de test :**
- `/prospects` - Boutons Créer/Modifier visibles
- `/patients` - Pas de boutons de modification
- `/payments` - Accès refusé

---

### 📋 RÉCEPTIONNISTE (receptionist)
**Permissions attendues :** Patients et prospects en écriture, consultations

**Tests à effectuer :**
1. ✅ Créer et modifier des patients
2. ✅ Gérer les prospects et rendez-vous
3. ✅ Créer et modifier des consultations
4. ✅ Consulter les paiements (lecture seule)
5. ❌ NE PEUT PAS supprimer des enregistrements
6. ❌ NE PEUT PAS accéder aux rapports

**URLs de test :**
- `/patients` - Boutons Créer/Modifier visibles
- `/consultations` - Accès complet
- `/payments` - Lecture seule

---

### 💰 CAISSIER (cashier)
**Permissions attendues :** Paiements complets, patients en lecture

**Tests à effectuer :**
1. ✅ Consulter tous les patients
2. ✅ Créer, modifier et exporter des paiements
3. ✅ Générer des reçus et factures
4. ✅ Voir les rapports financiers
5. ❌ NE PEUT PAS modifier les patients
6. ❌ NE PEUT PAS accéder aux consultations

**URLs de test :**
- `/payments` - Accès complet
- `/patients` - Lecture seule
- `/consultations` - Accès refusé

---

### 🔧 TECHNICIEN (technician)
**Permissions attendues :** Atelier complet, consultations en lecture

**Tests à effectuer :**
1. ✅ Gérer complètement l'atelier
2. ✅ Assigner et suivre les commandes
3. ✅ Consulter les consultations de son département
4. ❌ NE PEUT PAS modifier les patients
5. ❌ NE PEUT PAS accéder aux paiements

**URLs de test :**
- `/workshop` - Accès complet
- `/consultations` - Lecture seule
- `/patients` - Accès refusé

---

### 🛡️ GESTIONNAIRE ASSURANCE (insurance_manager)
**Permissions attendues :** Assurances complètes, patients/consultations en lecture

**Tests à effectuer :**
1. ✅ Gérer complètement les assurances
2. ✅ Approuver/rejeter les demandes
3. ✅ Consulter patients et consultations
4. ✅ Exporter les rapports d'assurance
5. ❌ NE PEUT PAS modifier les patients
6. ❌ NE PEUT PAS accéder aux paiements directs

**URLs de test :**
- `/insurance` - Accès complet
- `/patients` - Lecture seule
- `/payments` - Accès refusé

---

### 📊 COMPTABLE (accountant)
**Permissions attendues :** Paiements et rapports complets

**Tests à effectuer :**
1. ✅ Approuver tous les paiements
2. ✅ Créer et exporter tous les rapports
3. ✅ Consulter les assurances
4. ✅ Accès après les heures de bureau
5. ❌ NE PEUT PAS modifier les patients
6. ❌ NE PEUT PAS gérer les utilisateurs

**URLs de test :**
- `/payments` - Accès complet avec approbation
- `/reports` - Accès complet
- `/users` - Accès refusé

## Procédure de Test

### Étape 1: Créer les utilisateurs de test
1. Se connecter comme **admin@calexoptic.com** / **Admin@2024!**
2. Aller dans **Gestion des Utilisateurs**
3. Créer un utilisateur pour chaque rôle :
   ```
   - doctor.test@calexoptic.com (rôle: doctor)
   - commercial.test@calexoptic.com (rôle: commercial)
   - receptionist.test@calexoptic.com (rôle: receptionist)
   - cashier.test@calexoptic.com (rôle: cashier)
   - etc.
   ```

### Étape 2: Tester les permissions
1. **Se déconnecter** du compte admin
2. **Se connecter** avec chaque compte de test
3. **Vérifier l'interface** :
   - Quels boutons sont visibles/cachés
   - Quelles pages sont accessibles
   - Quelles actions sont autorisées
4. **Tester les API** directement si nécessaire

### Étape 3: Vérifier les logs d'audit
1. Consulter les logs du serveur
2. Chercher les messages `📋 AUDIT:`
3. Vérifier que toutes les actions sont tracées

### Étape 4: Tester les restrictions
1. Essayer d'accéder à des pages interdites
2. Vérifier les messages d'erreur 403
3. S'assurer que les données sensibles ne sont pas visibles

## Points de Vérification Spécifiques

### Interface utilisateur
- [ ] Les boutons interdits sont cachés ou désactivés
- [ ] Les pages interdites redirigent ou affichent un message d'erreur
- [ ] Les permissions sont affichées correctement dans la gestion des utilisateurs
- [ ] Le badge de rôle s'affiche correctement

### API et sécurité
- [ ] Les requêtes non autorisées retournent HTTP 403
- [ ] Les messages d'erreur indiquent le module et la permission manquante
- [ ] Les actions autorisées fonctionnent correctement
- [ ] Les logs d'audit enregistrent toutes les actions

### Cohérence
- [ ] Les permissions frontend correspondent aux permissions backend
- [ ] Les définitions de rôles RBAC sont cohérentes
- [ ] Les restrictions (ownDataOnly, departmentOnly) fonctionnent

## Résolution des Problèmes

### Erreur 403 inattendue
1. Vérifier la définition du rôle dans `shared/rbac.ts`
2. Contrôler les permissions du module et de l'action
3. Vérifier l'implémentation côté serveur

### Permission frontend/backend incohérente
1. Comparer `authorizeModule()` côté serveur
2. Vérifier `usePermissions()` côté client
3. Synchroniser les deux implémentations

### Logs d'audit manquants
1. Vérifier que `auditAction()` est appelé
2. Contrôler l'ordre des middlewares
3. S'assurer que l'utilisateur est authentifié

## Commandes de Test Utiles

```bash
# Voir les logs en temps réel
tail -f server.log

# Tester une API directement
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:3001/api/patients

# Vérifier les permissions d'un rôle
console.log(RBACService.getAccessibleModules('doctor'))
```

---

✅ **Résultat attendu :** Chaque utilisateur créé peut effectuer exactement les actions autorisées par son rôle, pas plus, pas moins.
