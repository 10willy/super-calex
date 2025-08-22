// Script de test pour vérifier la création d'utilisateurs/commerciaux

const API_BASE = 'https://5e2866401f52485386aeeb7d9c7d1822-ff8163198397475f8f9e66aaf.fly.dev';

async function testUserCreation() {
  console.log('🧪 Test de création d\'utilisateur/commercial');
  
  // Étape 1: Se connecter pour obtenir un token
  console.log('\n1️⃣ Connexion en tant qu\'admin...');
  
  try {
    const loginResponse = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'admin@calexoptic.com',
        password: 'Admin@2024!'
      })
    });

    console.log('📊 Login status:', loginResponse.status);
    
    if (!loginResponse.ok) {
      const errorText = await loginResponse.text();
      console.error('❌ Erreur de connexion:', errorText);
      return;
    }

    const loginData = await loginResponse.json();
    console.log('✅ Connexion réussie:', {
      user: loginData.user?.email,
      role: loginData.user?.role,
      token: loginData.token ? 'Token présent' : 'Pas de token'
    });

    const token = loginData.token;
    if (!token) {
      console.error('❌ Pas de token reçu');
      return;
    }

    // Étape 2: Créer un nouveau commercial
    console.log('\n2️⃣ Création d\'un nouveau commercial...');
    
    const commercialData = {
      email: 'test.commercial@calexoptic.com',
      firstName: 'Test',
      lastName: 'Commercial',
      role: 'commercial',
      password: 'Commercial@2024!',
      isActive: true
    };

    const createResponse = await fetch(`${API_BASE}/api/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(commercialData)
    });

    console.log('📊 Create user status:', createResponse.status);
    
    const createText = await createResponse.text();
    console.log('📄 Raw response:', createText);

    if (createResponse.ok) {
      try {
        const createData = JSON.parse(createText);
        console.log('✅ Commercial créé avec succès:', {
          id: createData.data?.id,
          email: createData.data?.email,
          name: `${createData.data?.firstName} ${createData.data?.lastName}`,
          role: createData.data?.role
        });
      } catch (parseError) {
        console.log('✅ Commercial créé (réponse non-JSON)');
      }
    } else {
      try {
        const errorData = JSON.parse(createText);
        console.error('❌ Erreur création:', errorData);
      } catch (parseError) {
        console.error('❌ Erreur création (non-JSON):', createText);
      }
    }

    // Étape 3: Vérifier la liste des utilisateurs
    console.log('\n3️⃣ Vérification de la liste des utilisateurs...');
    
    const usersResponse = await fetch(`${API_BASE}/api/users`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    console.log('📊 Users list status:', usersResponse.status);
    
    if (usersResponse.ok) {
      const usersText = await usersResponse.text();
      try {
        const usersData = JSON.parse(usersText);
        console.log('📋 Utilisateurs trouvés:', usersData.users?.length || 'Aucun');
        
        const commercials = usersData.users?.filter(u => u.role === 'commercial') || [];
        console.log('👥 Commerciaux:', commercials.map(c => `${c.firstName} ${c.lastName} (${c.email})`));
      } catch (parseError) {
        console.log('📄 Users response (non-JSON):', usersText.substring(0, 200));
      }
    } else {
      const errorText = await usersResponse.text();
      console.error('❌ Erreur liste utilisateurs:', errorText);
    }

  } catch (error) {
    console.error('💥 Erreur générale:', error.message);
  }
}

// Informations de test
console.log('🎯 Données de test:');
console.log('Admin: admin@calexoptic.com / Admin@2024!');
console.log('Nouveau commercial: test.commercial@calexoptic.com');
console.log('API Base:', API_BASE);

// Exécuter le test
testUserCreation();
