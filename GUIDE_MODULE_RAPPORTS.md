# 📊 Module Rapports & Analytics - CALEX'OPTIC

## 🎯 **Vue d'ensemble**

Le module Rapports & Analytics offre une **vue complète et en temps réel** de toutes les activités de votre cabinet optique avec mise à jour automatique toutes les 30 secondes.

## ✨ **Fonctionnalités Implémentées**

### 📈 **Rapports en Temps Réel**
- ✅ Mise à jour automatique toutes les 30 secondes
- ✅ Indicateur LIVE avec données fraîches
- ✅ Possibilité d'activer/désactiver l'auto-refresh
- ✅ Bouton de rafraîchissement manuel

### 📊 **6 Sections de Rapports**

#### 1. **Vue d'ensemble**
- Métriques principales : patients, consultations, paiements, workflows
- Indicateurs de croissance avec tendances
- Répartition des patients par source d'acquisition
- Analyse des revenus par type de service

#### 2. **Patients**
- Statistiques démographiques complètes
- Répartition par ville (top 10)
- Distribution par tranche d'âge
- Ratio patients assurés/non-assurés
- Nombre de nouveaux patients par mois

#### 3. **Consultations**
- État des consultations (programmées, en cours, terminées)
- Performance par médecin
- Taux de complétion
- Durée moyenne des consultations

#### 4. **Workflow**
- Suivi des parcours patients complets
- Identification des goulots d'étranglement
- Temps de traitement moyen par étape
- Taux de réussite global
- Workflows bloqués avec alertes

#### 5. **Financier**
- Chiffre d'affaires total et mensuel
- Répartition par moyen de paiement
- Valeur moyenne des commandes
- Paiements en attente
- Revenus par type de service

#### 6. **Activité Temps Réel**
- Flux d'activités en continu
- Notifications des actions importantes
- Horodatage précis de chaque action
- Identification de l'utilisateur responsable

## 🔧 **Accès au Module**

### Depuis la Page d'Accueil
1. **Widget Rapports** (nouveau)
   - Visible sur la page d'accueil
   - Statistiques principales en aperçu
   - Lien direct vers les rapports complets

2. **Actions Rapides**
   - Bouton "Voir rapports" disponible
   - Accès selon les permissions utilisateur

### URL Directe
```
http://localhost:8080/reports
```

## 👥 **Permissions d'Accès**

### Qui peut voir les rapports ?
- ✅ **Admin** - Accès complet à tous les rapports
- ✅ **Médecin** - Accès aux rapports médicaux et patients
- ✅ **Réceptionniste** - Accès aux rapports de base
- ✅ **Commercial** - Accès aux rapports commerciaux et prospects
- ❌ **Technicien** - Accès limité selon configuration
- ❌ **Caissier** - Accès aux rapports financiers uniquement

## 📡 **API Endpoints Disponibles**

### Rapports Complets
```bash
GET /api/reports
Authorization: Bearer {token}
```
**Retourne** : Tous les rapports avec données temps réel

### Flux d'Activité
```bash
GET /api/reports/activity
Authorization: Bearer {token}
```
**Retourne** : Activités récentes en temps réel

### Rapport Spécifique
```bash
GET /api/reports/{type}
Authorization: Bearer {token}
```
**Types disponibles** : `patients`, `consultations`, `workflow`, `financial`, `performance`

## 🎮 **Guide d'Utilisation**

### 1. Accéder aux Rapports
- Connectez-vous à l'application
- Cliquez sur "Voir rapports" ou allez sur `/reports`
- Les données se chargent automatiquement

### 2. Navigation entre Sections
- Utilisez les onglets : Overview, Patients, Consultations, etc.
- Chaque section a ses métriques spécifiques
- Les données sont cohérentes entre les sections

### 3. Mise à Jour Temps Réel
- **Badge LIVE** : Indique que les données sont fraîches
- **Auto-refresh ON/OFF** : Contrôlez les mises à jour automatiques
- **Bouton Actualiser** : Forcer une mise à jour manuelle
- **Dernière MAJ** : Horodatage de la dernière actualisation

### 4. Interpréter les Données

#### Métriques Principales
- **Patients Total** : Nombre total dans le système
- **Consultations Aujourd'hui** : Rendez-vous du jour
- **Paiements en Attente** : Montant et nombre
- **Workflows Terminés** : Parcours patients complets

#### Indicateurs de Performance
- **Taux de Croissance** : Évolution mensuelle
- **Satisfaction Patient** : Score moyen
- **Temps de Traitement** : Durée moyenne des processus
- **Taux de Complétion** : Pourcentage de réussite

## 🔍 **Données Affichées**

### Mode Connecté (MySQL)
- ✅ **Données Réelles** depuis la base de données
- ✅ **Calculs Précis** basés sur les vraies données
- ✅ **Activité Temps Réel** des vrais utilisateurs
- ✅ **Historique Complet** des opérations

### Mode Hors Ligne (Mock)
- ⚠️ **Données de Démonstration** réalistes
- ⚠️ **Indicateur "Mode Mock"** visible
- ⚠️ **Avertissement** sur la page
- ⚠️ **Fonctionnalités Limitées**

## 🚀 **Fonctionnalités Avancées**

### Auto-Refresh Intelligent
```typescript
// Mise à jour toutes les 30 secondes
const refreshInterval = 30000;

// Arrêt automatique si l'utilisateur n'est pas actif
// Reprise automatique lors du retour
```

### Cache et Performance
- **Cache intelligent** des données fréquemment consultées
- **Mise à jour différentielle** pour optimiser les performances
- **Fallback gracieux** en cas d'erreur réseau

### Notifications d'Activité
- **Notifications push** des nouvelles activités
- **Alertes visuelles** pour les événements importants
- **Historique complet** des activités récentes

## 🔧 **Configuration et Personnalisation**

### Intervalles de Mise à Jour
```typescript
// Dans le code : client/hooks/useRealtimeReports.ts
const refreshInterval = 30000; // 30 secondes par défaut
const activityRefresh = 10000;  // 10 secondes pour l'activité
```

### Types de Rapports
```typescript
// Rapports disponibles
const reportTypes = [
  'patients',      // Statistiques patients
  'consultations', // Données médicales
  'workflow',      // Parcours patients
  'financial',     // Données financières
  'performance'    // Indicateurs de performance
];
```

## 📊 **Métriques Calculées**

### Taux de Conversion
```sql
-- Exemple de calcul automatique
conversion_rate = (completed_workflows / total_workflows) * 100
```

### Temps Moyen de Traitement
```sql
-- Calcul basé sur les étapes de workflow
avg_time = AVG(completed_at - started_at) GROUP BY workflow_step
```

### Chiffre d'Affaires
```sql
-- CA mensuel avec évolution
monthly_revenue = SUM(amount) WHERE created_at >= start_of_month
growth_rate = ((current_month - previous_month) / previous_month) * 100
```

## ⚡ **Performance et Optimisation**

### Optimisations Implémentées
- **Requêtes SQL optimisées** avec index appropriés
- **Cache en mémoire** pour les données fréquentes
- **Pagination automatique** pour les grandes listes
- **Compression des réponses** API

### Monitoring
- **Temps de réponse** des API surveillé
- **Erreurs de connexion** gérées gracieusement
- **Fallback automatique** vers les données mock
- **Logs détaillés** pour le debug

## 🎯 **Tests et Validation**

### Test 1: Accès aux Rapports
1. Connectez-vous à l'application
2. Allez sur `/reports`
3. **Résultat attendu** : Page de rapports avec 6 onglets

### Test 2: Données Temps Réel
1. Créez un nouveau patient
2. Observez la section "Activité"
3. **Résultat attendu** : Nouvelle activité apparaît automatiquement

### Test 3: Auto-Refresh
1. Activez l'auto-refresh
2. Attendez 30 secondes
3. **Résultat attendu** : Données se mettent à jour automatiquement

### Test 4: Navigation
1. Naviguez entre les onglets
2. Vérifiez la cohérence des données
3. **Résultat attendu** : Données cohérentes et à jour

## 🎉 **Avantages Business**

### 1. **Visibilité Complète**
- Vue d'ensemble de toute l'activité
- Identification rapide des problèmes
- Suivi des performances en temps réel

### 2. **Prise de Décision Éclairée**
- Données précises et à jour
- Tendances et évolutions visibles
- Indicateurs de performance clairs

### 3. **Optimisation des Processus**
- Identification des goulots d'étranglement
- Amélioration continue des workflows
- Allocation optimale des ressources

### 4. **Satisfaction Client**
- Suivi de la satisfaction en temps réel
- Réduction des temps d'attente
- Amélioration de l'expérience patient

---

**🚀 Le module Rapports & Analytics est maintenant opérationnel avec mise à jour en temps réel après chaque opération !**

**📊 Accédez dès maintenant à `/reports` pour découvrir vos données en temps réel.**
