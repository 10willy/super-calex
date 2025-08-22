# Guide d'Utilisation - Module Consultation : Ajout d'Examens

## 🎯 Fonctionnalité Implémentée

Le module Consultation permet maintenant d'ajouter des examens complémentaires directement depuis l'interface de consultation et de les sauvegarder en base de données.

## 📋 Comment Utiliser

### 1. Accéder au Module Consultation
- Naviguez vers le module "Consultations" depuis le tableau de bord
- Sélectionnez une consultation existante ou créez-en une nouvelle
- Cliquez sur le bouton "Détails" pour ouvrir le dialogue de consultation

### 2. Ajouter un Examen
Dans l'onglet "Examens" de la consultation :

1. **Type d'examen** : Sélectionnez le type d'examen dans la liste déroulante
   - Fond d'œil
   - Champ visuel
   - Tonométrie
   - OCT (Tomographie par cohérence optique)
   - Angiographie rétinienne
   - Pachymétrie cornéenne
   - Topographie cornéenne
   - Rétinographie

2. **Coût** : Entrez le coût de l'examen en francs CFA
   - Format recommandé : montants en centaines (ex: 25000)
   - Validation automatique pour s'assurer que le montant est positif

3. **Description** : Ajoutez une description détaillée
   - Raison de l'examen
   - Instructions particulières
   - Niveau d'urgence si nécessaire

4. **Cliquez sur "Ajouter Examen"**

### 3. Visualiser les Examens Prescrits
- Les examens ajoutés apparaissent immédiatement dans la section "Examens prescrits"
- Chaque examen affiche :
  - Type et description
  - Date d'ajout
  - Coût
  - Statut (Prescrit/Effectué/Payé)
- Le total des examens est calculé automatiquement

## ⚡ Fonctionnalités Techniques

### Base de Données
- Tous les examens sont sauvegardés en base de données
- Relation automatique avec la consultation
- Historique complet des examens prescrits

### API Endpoints Utilisés
- `POST /api/exams` - Création d'un nouvel examen
- `GET /api/exams/consultation/:consultationId` - Récupération des examens par consultation

### Validation
- Tous les champs sont obligatoires
- Validation côté client et serveur
- Interface visuelle pour les champs manquants (bordures rouges)

## 🎨 Interface Utilisateur

### Indicateurs Visuels
- **Champs obligatoires** : Marqués avec * et bordures rouges si vides
- **État de chargement** : Bouton animé pendant l'ajout
- **Confirmation** : Message de succès après ajout
- **État vide** : Illustration quand aucun examen n'est prescrit

### Responsive Design
- Interface adaptée pour ordinateurs et tablettes
- Grille responsive pour les champs de saisie

## 🔧 Configuration Technique

### Prérequis
- Base de données configurée avec le modèle `Exam`
- Authentification utilisateur active
- Permissions appropriées (docteur/admin)

### Statuts d'Examen
- `ORDERED` : Examen prescrit (statut initial)
- `COMPLETED` : Examen effectué
- `PAID` : Examen payé

## 📊 Avantages

1. **Traçabilité** : Historique complet des examens prescrits
2. **Calcul automatique** : Total des coûts d'examens
3. **Intégration** : Lié directement à la consultation
4. **Flexibilité** : Multiples types d'examens supportés
5. **UX/UI** : Interface intuitive et moderne

## 🐛 Dépannage

### Problèmes Courants
1. **Erreur "Consultation not found"** : Vérifiez que la consultation existe
2. **Champs obligatoires** : Assurez-vous que tous les champs sont remplis
3. **Probl��me de permissions** : Vérifiez que l'utilisateur a les droits docteur/admin

### Logs de Debug
Les opérations sont loggées côté serveur avec le préfixe `🔍 Création d'un nouvel examen`

## 🚀 Prochaines Améliorations Possibles

1. Modification/suppression d'examens
2. Impression de la liste d'examens
3. Notifications automatiques au patient
4. Intégration avec le système de paiement
5. Statistiques sur les types d'examens les plus prescrits

---

*Cette fonctionnalité fait partie du système CALEX'OPTIC et respecte toutes les normes de sécurité et de traçabilité médicale.*
