# 🏥 Guide du Parcours Complet du Patient - CALEX'OPTIC

## 🎯 **Vue d'ensemble**

Le système CALEX'OPTIC gère maintenant le **parcours complet du patient** de sa création jusqu'à la livraison de ses lunettes, avec un **workflow automatique** qui enregistre chaque étape dans la base de données.

## 📋 **Étapes du Parcours Patient**

### 1. **👤 Création du Patient**
- **Action**: Enregistrement des informations personnelles
- **Enregistrement BD**: Table `patients` + étape workflow `PATIENT_CREATED`
- **Données sauvées**: Nom, prénom, téléphone, ville, email, etc.

### 2. **📅 Programmation de Consultation**
- **Action**: Planification du rendez-vous médical
- **Enregistrement BD**: Table `consultations` + étape workflow `CONSULTATION_SCHEDULED`
- **Données sauvées**: Date RDV, médecin assigné, notes

### 3. **🩺 Consultation Médicale**
- **Action**: Examen médical ophtalmologique
- **Enregistrement BD**: Mise à jour consultation + étape workflow `CONSULTATION_COMPLETED`
- **Données sauvées**: Notes médicales, examens prescrits

### 4. **📋 Création de Prescription**
- **Action**: Rédaction de l'ordonnance optique
- **Enregistrement BD**: Table `prescriptions` + étape workflow `PRESCRIPTION_CREATED`
- **Données sauvées**: Correction œil droit/gauche, type de verres

### 5. **✅ Validation Prescription**
- **Action**: Vérification et validation par le médecin
- **Enregistrement BD**: Étape workflow `PRESCRIPTION_VALIDATED`
- **Données sauvées**: Validation médicale, corrections finales

### 6. **📦 Commande de Verres**
- **Action**: Passage de commande chez le fournisseur
- **Enregistrement BD**: Table `lens_orders` + étape workflow `LENS_ORDER_CREATED`
- **Données sauvées**: Fournisseur, coût, délai livraison

### 7. **🚚 Réception des Verres**
- **Action**: Livraison par le fournisseur
- **Enregistrement BD**: Mise à jour commande + étape workflow `LENS_ORDER_RECEIVED`
- **Données sauvées**: Date réception, numéro de suivi

### 8. **🔧 Montage des Lunettes**
- **Action**: Travail du technicien opticien
- **Enregistrement BD**: Étape workflow `GLASSES_READY`
- **Données sauvées**: Technicien assigné, détails montage

### 9. **💳 Gestion des Paiements**
- **Action**: Facturation et encaissement
- **Enregistrement BD**: Table `payments` + étapes workflow `PAYMENT_INITIATED`/`PAYMENT_COMPLETED`
- **Données sauvées**: Montants, méthodes de paiement, reçus

### 10. **🔔 Notification Patient**
- **Action**: Information patient que les lunettes sont prêtes
- **Enregistrement BD**: Étape workflow `PATIENT_NOTIFIED`
- **Données sauvées**: Date/heure notification, moyen contact

### 11. **✅ Livraison Finale**
- **Action**: Remise des lunettes au patient
- **Enregistrement BD**: Étape workflow `GLASSES_DELIVERED`
- **Données sauvées**: Date livraison, signature patient

## 🔧 **API Endpoints Disponibles**

### Création Patient avec Workflow
```bash
POST /api/patients/with-workflow
```
**Fonctionnalité**: Crée un patient et initialise automatiquement son workflow

### Parcours Complet
```bash
POST /api/patients/journey/complete
```
**Fonctionnalité**: Crée un parcours patient complet en une seule transaction

### Suivi Workflow
```bash
GET /api/patients/:id/workflow
```
**Fonctionnalité**: Récupère l'état complet du workflow d'un patient

### Gestion des Étapes
```bash
POST /api/patients/workflow/step
PUT /api/patients/workflow/step/:stepId
```
**Fonctionnalité**: Ajoute ou met à jour une étape du workflow

## 📊 **Tables de Base de Données**

### Tables Principales
- `patients` - Informations patient
- `consultations` - Rendez-vous médicaux
- `prescriptions` - Ordonnances optiques
- `lens_orders` - Commandes de verres
- `payments` - Paiements et facturation
- `patient_workflow_steps` - **NOUVEAU** - Suivi du parcours

### Relations Assurées
- Patient → Consultations (1:N)
- Consultation → Prescription (1:1)
- Prescription → Commandes verres (1:N)
- Patient → Paiements (1:N)
- Patient → Étapes workflow (1:N)

## 🎮 **Tests du Système**

### Test 1: Création Patient Simple
```javascript
// Via interface ou API
{
  "firstName": "Jean",
  "lastName": "Dupont",
  "phone": "+237612345678",
  "city": "Yaoundé",
  "email": "jean@email.com"
}
```
**Résultat attendu**: 
- ✅ Patient créé en BD
- ✅ Étape workflow `PATIENT_CREATED` enregistrée

### Test 2: Parcours Complet
```javascript
// API: POST /api/patients/journey/complete
{
  "patientData": { /* données patient */ },
  "consultationData": { 
    "doctorId": "doctor_id",
    "date": "2024-03-15T10:00:00Z",
    "medicalNotes": "Examen initial"
  },
  "prescriptionData": {
    "rightSphere": -2.50,
    "rightCylinder": -0.75,
    "rightAxis": 180,
    "leftSphere": -2.25,
    "leftCylinder": -0.50,
    "leftAxis": 170
  },
  "paymentData": {
    "amount": 150000,
    "type": "GLASSES"
  }
}
```
**Résultat attendu**:
- ✅ Toutes les données sauvées en BD
- ✅ Workflow complet enregistré
- ✅ Relations entre tables créées

### Test 3: Suivi du Workflow
```bash
GET /api/patients/{patient_id}/workflow
```
**Résultat attendu**:
```json
{
  "success": true,
  "data": {
    "patient": { /* infos patient */ },
    "steps": [ /* toutes les étapes */ ],
    "currentStep": "PRESCRIPTION_CREATED",
    "progress": 45,
    "blockers": []
  }
}
```

## 🔍 **Vérification en Base de Données**

### Requêtes SQL de Vérification

#### Voir tous les patients avec leur workflow
```sql
SELECT 
  p.first_name, 
  p.last_name, 
  p.phone,
  COUNT(pws.id) as etapes_workflow
FROM patients p
LEFT JOIN patient_workflow_steps pws ON p.id = pws.patient_id
GROUP BY p.id;
```

#### Détail workflow d'un patient
```sql
SELECT 
  pws.step,
  pws.status,
  pws.notes,
  pws.created_at,
  pws.completed_at,
  u.first_name as performed_by
FROM patient_workflow_steps pws
LEFT JOIN users u ON pws.performed_by = u.id
WHERE pws.patient_id = 'PATIENT_ID'
ORDER BY pws.created_at;
```

#### Vérifier les relations
```sql
SELECT 
  p.first_name,
  p.last_name,
  c.date as consultation_date,
  pr.right_sphere,
  py.amount as payment_amount,
  COUNT(pws.id) as workflow_steps
FROM patients p
LEFT JOIN consultations c ON p.id = c.patient_id
LEFT JOIN prescriptions pr ON c.id = pr.consultation_id
LEFT JOIN payments py ON p.id = py.patient_id
LEFT JOIN patient_workflow_steps pws ON p.id = pws.patient_id
GROUP BY p.id;
```

## ⚠️ **Points d'Attention**

### Mode Hors Ligne (MySQL non connecté)
- ✅ Fonctionnalités limitées disponibles
- ❌ Pas de persistance permanente
- ❌ Workflow non fonctionnel
- ⚠️ Données perdues au redémarrage

### Mode En Ligne (MySQL connecté)
- ✅ Toutes les fonctionnalités disponibles
- ✅ Persistance permanente garantie
- ✅ Workflow complet fonctionnel
- ✅ Relations entre données assurées

## 🎉 **Avantages du Système**

### 1. **Traçabilité Complète**
- Chaque action enregistrée
- Horodatage de chaque étape
- Identification de l'utilisateur responsable

### 2. **Intégrité des Données**
- Relations assurées entre tables
- Contraintes de base de données
- Validation des données

### 3. **Suivi en Temps Réel**
- Progression visible pour chaque patient
- Identification des blocages
- Alertes automatiques possibles

### 4. **Reporting Avancé**
- Statistiques par étape
- Analyse des temps de traitement
- Indicateurs de performance

---

**🚀 Le système est maintenant opérationnel et prêt à gérer le parcours complet des patients avec un workflow automatique et une persistance garantie en base de données MySQL !**
