import { Request, Response, RequestHandler } from 'express';
import { ApiResponse } from '@shared/api';
import { authenticate } from '../lib/auth';

// Test endpoint pour vérifier l'authentification
export const testAuth: RequestHandler = async (req: any, res) => {
  try {
    console.log('🧪 Test d\'authentification...');
    console.log('📋 Headers reçus:', {
      authorization: req.headers.authorization ? 'Present' : 'Missing',
      contentType: req.headers['content-type'],
      userAgent: req.headers['user-agent']?.substring(0, 50)
    });

    console.log('👤 Utilisateur authentifié:', {
      id: req.user?.id,
      email: req.user?.email,
      role: req.user?.role,
      isActive: req.user?.isActive
    });

    const response: ApiResponse<any> = {
      success: true,
      data: {
        authenticated: true,
        user: {
          id: req.user.id,
          email: req.user.email,
          firstName: req.user.firstName,
          lastName: req.user.lastName,
          role: req.user.role,
          isActive: req.user.isActive
        },
        timestamp: new Date().toISOString(),
        server: 'CALEX\'OPTIC API',
        canCreateUsers: req.user.role === 'admin'
      },
      message: 'Authentification réussie'
    };

    res.json(response);
  } catch (error) {
    console.error('❌ Erreur test auth:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors du test d\'authentification'
    });
  }
};

// Test endpoint pour créer un utilisateur de test
export const testCreateUser: RequestHandler = async (req: any, res) => {
  try {
    console.log('🧪 Test de création d\'utilisateur...');
    
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Seuls les administrateurs peuvent créer des utilisateurs'
      });
    }

    const testUserData = {
      email: `test.user.${Date.now()}@calexoptic.com`,
      firstName: 'Test',
      lastName: 'User',
      role: 'commercial',
      password: 'Test@2024!',
      isActive: true
    };

    console.log('📋 Données utilisateur de test:', { ...testUserData, password: '[HIDDEN]' });

    // Simuler la création (en mode test)
    const mockUser = {
      id: `test_${Date.now()}`,
      ...testUserData,
      password: undefined, // Ne pas retourner le mot de passe
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const response: ApiResponse<any> = {
      success: true,
      data: {
        message: 'Test de création réussi (simulation)',
        mockUser: mockUser,
        realCreation: false,
        recommendation: 'Utilisez /api/users pour une création réelle'
      },
      message: 'Test de création d\'utilisateur réussi'
    };

    res.json(response);
  } catch (error) {
    console.error('❌ Erreur test création:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors du test de création'
    });
  }
};

export default {
  testAuth,
  testCreateUser
};
