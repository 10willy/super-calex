import { RequestHandler } from "express";
import { LoginResponse, ApiResponse, User } from "@shared/api";
import { enhancedAuthUtils } from "../lib/auth";
import { RBACService } from "@shared/rbac";

export const login: RequestHandler = async (req, res) => {
  const startTime = Date.now();
  let email = '';
  let password = '';

  try {
    // Ensure body parsing is complete and handle potential errors
    if (!req.body || typeof req.body !== 'object') {
      console.log(`❌ Invalid request body format`);
      const response: ApiResponse = {
        success: false,
        error: "Format de requête invalide"
      };
      return res.status(400).json(response);
    }

    email = req.body.email;
    password = req.body.password;

    console.log(`🔐 Login attempt started for: ${email || 'unknown'} at ${new Date().toISOString()}`);

    // Input validation
    if (!email || !password) {
      console.log(`❌ Missing credentials - Email: ${!!email}, Password: ${!!password}`);
      const response: ApiResponse = {
        success: false,
        error: "Email et mot de passe requis"
      };
      return res.status(400).json(response);
    }

    // Find user with password (database-first, then fallback)
    console.log(`🔍 Looking for user: ${email}`);

    let userWithPassword = null;

    try {
      // Try database first
      const prisma = (await import('../lib/prisma.js')).default;
      await prisma.$connect();

      const dbUser = await prisma.user.findUnique({
        where: { email, isActive: true }
      });

      if (dbUser) {
        userWithPassword = dbUser;
        console.log(`✅ User found in database: ${userWithPassword.email} (Role: ${userWithPassword.role})`);
      }
    } catch (dbError) {
      console.warn('⚠️ Database lookup failed, using enhanced auth fallback');
    }

    // Fallback to enhanced auth utils if not found in database
    if (!userWithPassword) {
      userWithPassword = await enhancedAuthUtils.findUserWithPassword(email);
      if (userWithPassword) {
        console.log(`✅ User found in fallback storage: ${userWithPassword.email} (Role: ${userWithPassword.role})`);
      }
    }

    if (!userWithPassword) {
      console.log(`❌ User not found: ${email}`);
      const response: ApiResponse = {
        success: false,
        error: "Identifiants invalides"
      };
      return res.status(401).json(response);
    }

    // Check if user is active
    if (!userWithPassword.isActive) {
      const response: ApiResponse = {
        success: false,
        error: "Compte désactivé. Contactez l'administrateur."
      };
      return res.status(401).json(response);
    }

    // Verify password
    const isValidPassword = await enhancedAuthUtils.verifyPassword(password, userWithPassword.password);

    if (!isValidPassword) {
      // Log failed login attempt
      console.log(`🚨 Failed login attempt for user: ${email} at ${new Date().toISOString()}`);

      const response: ApiResponse = {
        success: false,
        error: "Identifiants invalides"
      };
      return res.status(401).json(response);
    }

    // Remove password from user object for response
    const { password: _, ...user } = userWithPassword;

    // Generate JWT token
    const token = enhancedAuthUtils.generateToken(user);

    // Log successful login
    const duration = Date.now() - startTime;
    console.log(`✅ Successful login for user: ${user.email} (${user.role}) in ${duration}ms at ${new Date().toISOString()}`);

    const response: LoginResponse = {
      user,
      token
    };

    res.json({
      success: true,
      data: response,
      message: `Bienvenue, ${user.firstName} ${user.lastName}!`
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ Login error after ${duration}ms:`, error);
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');

    // Ensure we always return proper JSON
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : "Erreur interne du serveur"
    };

    // Make sure the response is sent as JSON
    res.setHeader('Content-Type', 'application/json');
    res.status(500).json(response);
  }
};

export const getCurrentUser: RequestHandler = async (req: any, res) => {
  try {
    const response: ApiResponse<User> = {
      success: true,
      data: req.user
    };
    res.json(response);
  } catch (error) {
    console.error('Get current user error:', error);
    const response: ApiResponse = {
      success: false,
      error: "Internal server error"
    };
    res.status(500).json(response);
  }
};

export const logout: RequestHandler = async (req, res) => {
  // In a more sophisticated setup, you might invalidate the token on the server side
  const response: ApiResponse = {
    success: true,
    message: "Logged out successfully"
  };
  res.json(response);
};

export const changePassword: RequestHandler = async (req: any, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;
    const userEmail = req.user.email;

    if (!currentPassword || !newPassword) {
      const response: ApiResponse = {
        success: false,
        error: "Mot de passe actuel et nouveau mot de passe requis"
      };
      return res.status(400).json(response);
    }

    // Validate new password strength
    const passwordValidation = enhancedAuthUtils.validatePasswordStrength(newPassword);
    if (!passwordValidation.isValid) {
      const response: ApiResponse = {
        success: false,
        error: "Mot de passe trop faible",
        details: passwordValidation.errors
      };
      return res.status(400).json(response);
    }

    // Find user with current password
    const userWithPassword = await enhancedAuthUtils.findUserWithPassword(userEmail);
    if (!userWithPassword) {
      const response: ApiResponse = {
        success: false,
        error: "Utilisateur non trouvé"
      };
      return res.status(404).json(response);
    }

    // Verify current password
    const isCurrentPasswordValid = await enhancedAuthUtils.verifyPassword(
      currentPassword,
      userWithPassword.password
    );

    if (!isCurrentPasswordValid) {
      console.log(`🚨 Failed password change attempt for user: ${userEmail} - incorrect current password`);
      const response: ApiResponse = {
        success: false,
        error: "Mot de passe actuel incorrect"
      };
      return res.status(400).json(response);
    }

    // Check if new password is different from current
    const isSamePassword = await enhancedAuthUtils.verifyPassword(
      newPassword,
      userWithPassword.password
    );

    if (isSamePassword) {
      const response: ApiResponse = {
        success: false,
        error: "Le nouveau mot de passe doit être différent de l'actuel"
      };
      return res.status(400).json(response);
    }

    // Update password
    const passwordUpdated = await enhancedAuthUtils.updateUserPassword(userId, newPassword);

    if (!passwordUpdated) {
      const response: ApiResponse = {
        success: false,
        error: "Erreur lors de la mise à jour du mot de passe"
      };
      return res.status(500).json(response);
    }

    console.log(`✅ Password successfully changed for user: ${userEmail} at ${new Date().toISOString()}`);

    const response: ApiResponse = {
      success: true,
      message: "Mot de passe modifié avec succès"
    };
    res.json(response);

  } catch (error) {
    console.error('Change password error:', error);
    const response: ApiResponse = {
      success: false,
      error: "Erreur interne du serveur"
    };
    res.status(500).json(response);
  }
};
