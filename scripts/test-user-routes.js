/**
 * Script de test pour les routes de gestion des utilisateurs
 * 
 * Ce script teste toutes les routes CRUD pour les utilisateurs
 * Il faut d'abord s'authentifier avec un compte admin
 */

const API_BASE = 'http://localhost:3001/api';

// Fonction utilitaire pour faire des requêtes
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });

  const data = await response.json();
  return { status: response.status, data };
}

// Tests des routes utilisateurs
async function testUserRoutes() {
  console.log('🧪 Test des routes de gestion des utilisateurs\n');

  // 1. Test de connexion admin
  console.log('1. Test de connexion admin...');
  const loginResponse = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'admin@calex-optic.com',
      password: 'calex2024'
    })
  });

  if (loginResponse.status !== 200) {
    console.error('❌ Échec de la connexion admin:', loginResponse.data);
    return;
  }

  const token = loginResponse.data.token;
  const authHeaders = { 'Authorization': `Bearer ${token}` };
  console.log('✅ Connexion admin réussie\n');

  // 2. Test création d'utilisateur
  console.log('2. Test création d\'utilisateur...');
  const newUser = {
    email: 'test.user@example.com',
    firstName: 'Test',
    lastName: 'User',
    role: 'RECEPTIONIST',
    password: 'testpass123',
    isActive: true
  };

  const createResponse = await apiRequest('/users', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify(newUser)
  });

  if (createResponse.status === 201) {
    console.log('✅ Utilisateur créé avec succès');
    console.log('📊 Données:', createResponse.data);
  } else {
    console.log('❌ Échec de la création:', createResponse.data);
  }
  console.log('');

  // 3. Test récupération de tous les utilisateurs
  console.log('3. Test récupération de tous les utilisateurs...');
  const getUsersResponse = await apiRequest('/users?page=1&limit=10', {
    headers: authHeaders
  });

  if (getUsersResponse.status === 200) {
    console.log('✅ Liste des utilisateurs récupérée');
    console.log(`📊 Nombre total: ${getUsersResponse.data.pagination.total}`);
    console.log(`📊 Utilisateurs sur cette page: ${getUsersResponse.data.users.length}`);
  } else {
    console.log('❌ Échec de la récupération:', getUsersResponse.data);
  }
  console.log('');

  // 4. Test recherche d'utilisateurs
  console.log('4. Test recherche d\'utilisateurs...');
  const searchResponse = await apiRequest('/users?search=Test&role=RECEPTIONIST', {
    headers: authHeaders
  });

  if (searchResponse.status === 200) {
    console.log('✅ Recherche d\'utilisateurs réussie');
    console.log(`📊 Résultats trouvés: ${searchResponse.data.users.length}`);
  } else {
    console.log('❌ Échec de la recherche:', searchResponse.data);
  }
  console.log('');

  // 5. Test statistiques des utilisateurs
  console.log('5. Test statistiques des utilisateurs...');
  const statsResponse = await apiRequest('/users/stats', {
    headers: authHeaders
  });

  if (statsResponse.status === 200) {
    console.log('✅ Statistiques récupérées');
    console.log('📊 Données:', statsResponse.data);
  } else {
    console.log('❌ Échec de récupération des stats:', statsResponse.data);
  }
  console.log('');

  // 6. Test récupération d'utilisateurs par rôle
  console.log('6. Test récupération d\'utilisateurs par rôle...');
  const roleResponse = await apiRequest('/users/role/DOCTOR', {
    headers: authHeaders
  });

  if (roleResponse.status === 200) {
    console.log('✅ Utilisateurs par rôle récupérés');
    console.log(`📊 Médecins trouvés: ${roleResponse.data.users.length}`);
  } else {
    console.log('❌ Échec de récupération par rôle:', roleResponse.data);
  }
  console.log('');

  // Test avec un utilisateur créé (si création réussie)
  if (createResponse.status === 201) {
    const userId = createResponse.data.user.id;

    // 7. Test récupération d'un utilisateur spécifique
    console.log('7. Test récupération d\'un utilisateur spécifique...');
    const getUserResponse = await apiRequest(`/users/${userId}`, {
      headers: authHeaders
    });

    if (getUserResponse.status === 200) {
      console.log('✅ Utilisateur spécifique récupéré');
      console.log('📊 Données:', getUserResponse.data.user);
    } else {
      console.log('❌ Échec de récupération:', getUserResponse.data);
    }
    console.log('');

    // 8. Test mise à jour d'utilisateur
    console.log('8. Test mise à jour d\'utilisateur...');
    const updateResponse = await apiRequest(`/users/${userId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        firstName: 'Test Modifié',
        role: 'COMMERCIAL'
      })
    });

    if (updateResponse.status === 200) {
      console.log('✅ Utilisateur mis à jour');
      console.log('📊 Nouvelles données:', updateResponse.data.user);
    } else {
      console.log('❌ Échec de mise à jour:', updateResponse.data);
    }
    console.log('');

    // 9. Test changement de statut
    console.log('9. Test changement de statut...');
    const statusResponse = await apiRequest(`/users/${userId}/status`, {
      method: 'PUT',
      headers: authHeaders
    });

    if (statusResponse.status === 200) {
      console.log('✅ Statut modifié');
      console.log('📊 Nouveau statut:', statusResponse.data.user.isActive ? 'Actif' : 'Inactif');
    } else {
      console.log('❌ Échec changement de statut:', statusResponse.data);
    }
    console.log('');

    // 10. Test changement de mot de passe
    console.log('10. Test changement de mot de passe...');
    const passwordResponse = await apiRequest(`/users/${userId}/password`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        newPassword: 'nouveauMotDePasse123'
      })
    });

    if (passwordResponse.status === 200) {
      console.log('✅ Mot de passe modifié');
    } else {
      console.log('❌ Échec changement de mot de passe:', passwordResponse.data);
    }
    console.log('');

    // 11. Test suppression d'utilisateur
    console.log('11. Test suppression d\'utilisateur...');
    const deleteResponse = await apiRequest(`/users/${userId}`, {
      method: 'DELETE',
      headers: authHeaders
    });

    if (deleteResponse.status === 200) {
      console.log('✅ Utilisateur supprimé');
    } else {
      console.log('❌ Échec de suppression:', deleteResponse.data);
    }
    console.log('');
  }

  console.log('🎉 Tests terminés !');
}

// Fonction pour tester avec différents rôles
async function testAuthorizationLevels() {
  console.log('\n🔐 Test des niveaux d\'autorisation\n');

  // Test avec un utilisateur non-admin
  console.log('Test avec un utilisateur non-admin...');
  const nonAdminLogin = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'commercial@calex-optic.com',
      password: 'calex2024'
    })
  });

  if (nonAdminLogin.status === 200) {
    const nonAdminToken = nonAdminLogin.data.token;
    const nonAdminHeaders = { 'Authorization': `Bearer ${nonAdminToken}` };

    // Test accès aux routes utilisateurs (devrait échouer)
    const unauthorizedResponse = await apiRequest('/users', {
      headers: nonAdminHeaders
    });

    if (unauthorizedResponse.status === 403) {
      console.log('✅ Accès correctement refusé pour utilisateur non-admin');
    } else {
      console.log('❌ Problème d\'autorisation:', unauthorizedResponse.data);
    }

    // Test accès aux utilisateurs par rôle (devrait réussir)
    const roleAccessResponse = await apiRequest('/users/role/DOCTOR', {
      headers: nonAdminHeaders
    });

    if (roleAccessResponse.status === 200) {
      console.log('✅ Accès autorisé aux utilisateurs par rôle');
    } else {
      console.log('❌ Accès refusé aux utilisateurs par rôle:', roleAccessResponse.data);
    }
  }
}

// Exécution des tests
if (typeof window === 'undefined') {
  // Environnement Node.js
  console.log('⚠️  Pour exécuter ces tests, utilisez un environnement avec fetch API');
  console.log('⚠️  Ou adaptez le script pour utiliser axios ou node-fetch');
} else {
  // Environnement navigateur
  testUserRoutes()
    .then(() => testAuthorizationLevels())
    .catch(console.error);
}

// Export pour utilisation en module
if (typeof module !== 'undefined') {
  module.exports = {
    testUserRoutes,
    testAuthorizationLevels,
    apiRequest
  };
}
