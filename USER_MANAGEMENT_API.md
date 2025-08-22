# Guide API de Gestion des Utilisateurs

## Vue d'ensemble

Les routes de gestion des utilisateurs permettent aux administrateurs de créer, lire, mettre à jour et supprimer des utilisateurs dans le système CALEX'OPTIC.

## Migration requise

Avant d'utiliser ces routes, exécutez la migration pour ajouter le champ password :

```bash
node scripts/add-password-field.cjs
```

Cette commande va :
- Ajouter la colonne `password` à la table `users`
- Définir un mot de passe par défaut (`calex2024`) pour tous les utilisateurs existants
- Hacher tous les mots de passe avec bcrypt

## Routes disponibles

### 1. Obtenir tous les utilisateurs
```
GET /api/users
```

**Paramètres de requête:**
- `page` (optionnel): Numéro de page (défaut: 1)
- `limit` (optionnel): Nombre d'éléments par page (défaut: 10, max: 100)
- `search` (optionnel): Recherche dans prénom, nom, email
- `role` (optionnel): Filtrer par rôle
- `isActive` (optionnel): Filtrer par statut actif/inactif

**Exemple:**
```
GET /api/users?page=1&limit=20&search=john&role=DOCTOR&isActive=true
```

**Réponse:**
```json
{
  "users": [
    {
      "id": "clxx...",
      "email": "john.doe@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "DOCTOR",
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z",
      "_count": {
        "prospects": 5,
        "consultations": 10,
        "patients": 8,
        "salesActivities": 15
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 50,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

### 2. Obtenir un utilisateur par ID
```
GET /api/users/:id
```

**Réponse:**
```json
{
  "user": {
    "id": "clxx...",
    "email": "john.doe@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "DOCTOR",
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "_count": {
      "prospects": 5,
      "consultations": 10,
      "patients": 8,
      "salesActivities": 15,
      "revenueAttributions": 20
    }
  }
}
```

### 3. Créer un nouvel utilisateur
```
POST /api/users
```

**Corps de la requête:**
```json
{
  "email": "nouveau.utilisateur@example.com",
  "firstName": "Nouveau",
  "lastName": "Utilisateur",
  "role": "RECEPTIONIST",
  "password": "motdepasse123",
  "isActive": true
}
```

**Rôles disponibles:**
- `ADMIN`: Administrateur système
- `COMMERCIAL`: Commercial/Vendeur
- `RECEPTIONIST`: Réceptionniste
- `DOCTOR`: Médecin/Ophtalmologue
- `CASHIER`: Caissier
- `TECHNICIAN`: Technicien
- `INSURANCE_MANAGER`: Gestionnaire d'assurance
- `ACCOUNTANT`: Comptable

**Réponse:**
```json
{
  "message": "Utilisateur créé avec succès",
  "user": {
    "id": "clxx...",
    "email": "nouveau.utilisateur@example.com",
    "firstName": "Nouveau",
    "lastName": "Utilisateur",
    "role": "RECEPTIONIST",
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 4. Mettre à jour un utilisateur
```
PUT /api/users/:id
```

**Corps de la requête (tous les champs sont optionnels):**
```json
{
  "email": "email.modifie@example.com",
  "firstName": "Prénom Modifié",
  "lastName": "Nom Modifié",
  "role": "DOCTOR",
  "password": "nouveaumotdepasse123",
  "isActive": false
}
```

### 5. Activer/Désactiver un utilisateur
```
PUT /api/users/:id/status
```

Cette route bascule le statut actif/inactif de l'utilisateur.

**Réponse:**
```json
{
  "message": "Utilisateur activé avec succès",
  "user": {
    "id": "clxx...",
    "email": "user@example.com",
    "firstName": "User",
    "lastName": "Name",
    "role": "DOCTOR",
    "isActive": true,
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 6. Changer le mot de passe d'un utilisateur
```
PUT /api/users/:id/password
```

**Corps de la requête:**
```json
{
  "currentPassword": "ancienMotDePasse",
  "newPassword": "nouveauMotDePasse123"
}
```

Note: `currentPassword` est optionnel pour les administrateurs.

### 7. Supprimer un utilisateur
```
DELETE /api/users/:id
```

**Important:** La suppression n'est possible que si l'utilisateur n'a pas de données associées (patients, consultations, etc.). Sinon, utilisez la désactivation.

### 8. Obtenir les statistiques des utilisateurs
```
GET /api/users/stats
```

**Réponse:**
```json
{
  "totalUsers": 25,
  "recentUsers": 3,
  "roleDistribution": {
    "ADMIN": 2,
    "DOCTOR": 5,
    "COMMERCIAL": 3,
    "RECEPTIONIST": 4,
    "CASHIER": 2,
    "TECHNICIAN": 3,
    "INSURANCE_MANAGER": 2,
    "ACCOUNTANT": 4
  },
  "statusDistribution": {
    "active": 23,
    "inactive": 2
  }
}
```

### 9. Obtenir les utilisateurs par rôle
```
GET /api/users/role/:role
```

**Exemple:**
```
GET /api/users/role/DOCTOR
```

**Réponse:**
```json
{
  "users": [
    {
      "id": "clxx...",
      "firstName": "Dr. John",
      "lastName": "Smith",
      "email": "dr.smith@example.com"
    }
  ]
}
```

## Autorisation

- **Administrateur (ADMIN)**: Accès complet à toutes les routes
- **Autres rôles**: Accès en lecture seule aux utilisateurs par rôle (pour les assignations)

## Gestion des erreurs

### Codes d'erreur courants:

- `400`: Données invalides
- `404`: Utilisateur non trouvé
- `409`: Email déjà utilisé
- `500`: Erreur interne du serveur

### Exemples de réponses d'erreur:

```json
{
  "error": "Données invalides",
  "details": [
    {
      "code": "invalid_string",
      "message": "Email invalide",
      "path": ["email"]
    }
  ]
}
```

```json
{
  "error": "Un utilisateur avec cet email existe déjà"
}
```

## Sécurité

- Les mots de passe sont hachés avec bcrypt (12 rounds)
- Les routes sont protégées par authentification JWT
- Seuls les administrateurs peuvent gérer les utilisateurs
- Les mots de passe ne sont jamais retournés dans les réponses

## Tests

Pour tester les routes, utilisez un client REST comme Postman ou curl :

```bash
# Obtenir tous les utilisateurs
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     http://localhost:3001/api/users

# Créer un utilisateur
curl -X POST \
     -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"email":"test@example.com","firstName":"Test","lastName":"User","role":"RECEPTIONIST","password":"test123"}' \
     http://localhost:3001/api/users
```

## Migration post-déploiement

Après le déploiement, informez tous les utilisateurs existants que leur mot de passe par défaut est `calex2024` et qu'ils doivent le changer lors de leur première connexion.
