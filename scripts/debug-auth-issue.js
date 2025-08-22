#!/usr/bin/env node

/**
 * Script de Debug pour l'Authentification CALEX'OPTIC
 * Teste l'endpoint de login et diagnostique les problèmes
 */

console.log('🔍 Debug de l\'Authentification CALEX\'OPTIC\n');

async function testAuth() {
  try {
    console.log('1️⃣ Test de l\'endpoint auth test...');
    
    // Test 1: Vérifier que l'API fonctionne
    const authTestResponse = await fetch('http://localhost:3000/api/auth/test');
    const authTestData = await authTestResponse.json();
    console.log('✅ API Auth Test:', authTestData.message);
    
    console.log('\n2️⃣ Vérification des utilisateurs disponibles...');
    
    // Test 2: Vérifier les utilisateurs disponibles
    const usersResponse = await fetch('http://localhost:3000/api/auth/debug/users');
    const usersData = await usersResponse.json();
    console.log('📊 Utilisateurs mock:', usersData.mockUsers);
    console.log('📧 Emails disponibles:', usersData.userEmails);
    
    console.log('\n3️⃣ Test de login avec credentials valides...');
    
    // Test 3: Essayer de se connecter avec admin
    const loginData = {
      email: 'admin@calexoptic.com',
      password: 'Admin@2024!'
    };
    
    console.log('🔐 Tentative de connexion avec:', loginData.email);
    
    const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(loginData)
    });
    
    console.log('📤 Status de réponse:', loginResponse.status);
    console.log('📥 Headers de réponse:', Object.fromEntries(loginResponse.headers));
    
    const responseText = await loginResponse.text();
    console.log('📄 Contenu brut de la réponse:', responseText);
    
    if (responseText) {
      try {
        const loginResult = JSON.parse(responseText);
        console.log('✅ Réponse JSON parsée:', loginResult);
        
        if (loginResult.success) {
          console.log('🎉 LOGIN RÉUSSI!');
          console.log('👤 Utilisateur:', loginResult.data.user.email);
          console.log('🏷️ Rôle:', loginResult.data.user.role);
        } else {
          console.log('❌ LOGIN ÉCHOUÉ:', loginResult.error);
        }
      } catch (parseError) {
        console.log('❌ Erreur de parsing JSON:', parseError.message);
      }
    } else {
      console.log('❌ Réponse vide du serveur');
    }
    
    console.log('\n4️⃣ Test avec des credentials incorrects...');
    
    // Test 4: Essayer avec de mauvais credentials
    const badLoginData = {
      email: 'admin@calexoptic.com',
      password: 'wrongpassword'
    };
    
    const badLoginResponse = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(badLoginData)
    });
    
    const badResponseText = await badLoginResponse.text();
    console.log('📤 Status (mauvais mot de passe):', badLoginResponse.status);
    console.log('📄 Réponse (mauvais mot de passe):', badResponseText);
    
  } catch (error) {
    console.error('💥 Erreur lors du test:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 SOLUTION: Le serveur n\'est pas démarré');
      console.log('   Exécutez: npm run dev');
    }
  }
}

// Test de connexion au serveur
async function checkServerRunning() {
  try {
    const response = await fetch('http://localhost:3000/api/ping');
    const data = await response.json();
    console.log('✅ Serveur en ligne:', data.message);
    return true;
  } catch (error) {
    console.log('❌ Serveur hors ligne:', error.message);
    return false;
  }
}

async function main() {
  console.log('🚀 Début du debug d\'authentification...\n');
  
  const serverRunning = await checkServerRunning();
  
  if (serverRunning) {
    await testAuth();
  } else {
    console.log('\n💡 Démarrez le serveur avec: npm run dev');
    console.log('   Puis relancez ce script');
  }
  
  console.log('\n✨ Debug terminé!');
}

main().catch(error => {
  console.error('💥 Erreur fatale:', error);
  process.exit(1);
});
