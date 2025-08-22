import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { RequestHandler } from 'express';
import { User, UserRole } from '@shared/api';
import { mockDatabase } from './database';

// Simplified permission check function
function checkPermission(role: UserRole, moduleId: string, permission: string): boolean {
  // Admin has access to everything
  if (role === 'admin') return true;

  // Basic permission mapping for other roles
  const permissions = {
    commercial: ['prospects', 'patients', 'consultations', 'reports', 'commercials'],
    doctor: ['consultations', 'patients', 'prescriptions', 'exams'],
    receptionist: ['patients', 'consultations', 'payments', 'appointments'],
    cashier: ['payments', 'patients'],
    technician: ['lens_orders', 'workshop', 'patients'],
    insurance_manager: ['insurance', 'patients', 'consultations'],
    accountant: ['payments', 'patients', 'reports', 'financial']
  };

  const rolePermissions = permissions[role as keyof typeof permissions] || [];
  return rolePermissions.includes(moduleId);
}

const JWT_SECRET = process.env.JWT_SECRET || 'calex-optic-secret-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

export interface AuthenticatedRequest extends Request {
  user?: User;
}

// Extended User interface with password
interface UserWithPassword extends User {
  password: string;
}

// Secure user storage (in real app, this would be in database)
const secureUserStorage: UserWithPassword[] = [];

export const authUtils = {
  // Hash password
  async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  },

  // Verify password
  async verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  },

  // Generate JWT token
  generateToken(user: User): string {
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName
    };
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN } as any);
  },

  // Verify JWT token
  verifyToken(token: string): any {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      throw new Error('Invalid token');
    }
  },

  // Find user by email
  async findUserByEmail(email: string): Promise<User | null> {
    const user = mockDatabase.users.find(u => u.email === email && u.isActive);
    return user || null;
  },

  // Find user by ID with database fallback
  async findUserById(id: string): Promise<User | null> {
    try {
      // Try Prisma first
      const prisma = (await import('./prisma.js')).default;
      await prisma.$connect();

      const user = await prisma.user.findUnique({
        where: { id, isActive: true },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true
        }
      });

      if (user) {
        console.log(`✅ User found in database by ID: ${user.email}`);
        return user as User;
      }
    } catch (error) {
      console.warn('⚠️ Database lookup failed, using fallback:', error.message);
    }

    // Fallback to enhanced auth storage
    console.log(`🔍 Searching fallback storage for user ID: ${id}`);

    // Check both mockDatabase and secureUserStorage
    let user = mockDatabase.users.find(u => u.id === id && u.isActive);

    if (!user) {
      // Also check secureUserStorage
      const userWithPassword = secureUserStorage.find(u => u.id === id && u.isActive);
      if (userWithPassword) {
        const { password, ...publicUser } = userWithPassword;
        user = publicUser;
      }
    }

    if (user) {
      console.log(`✅ User found in fallback storage: ${user.email}`);
    } else {
      console.log(`❌ User not found anywhere for ID: ${id}`);
    }

    return user || null;
  }
};

// Enhanced auth utils with Prisma integration
export const enhancedAuthUtils = {
  ...authUtils,

  // Find user with password for authentication
  async findUserWithPassword(email: string): Promise<UserWithPassword | null> {
    try {
      // Try Prisma first
      const prisma = (await import('./prisma.js')).default;
      await prisma.$connect();

      const user = await prisma.user.findUnique({
        where: { email, isActive: true }
      });

      if (user) {
        console.log(`✅ User authenticated from database: ${user.email}`);
        return user as UserWithPassword;
      }
    } catch (error) {
      console.warn('⚠️ Database not available, falling back to mock data');
    }

    // Fallback to mock data
    const user = secureUserStorage.find(u => u.email === email && u.isActive);

    if (user) {
      console.log(`✅ User authenticated from mock data: ${user.email}`);
    }

    return user || null;
  },

  // Create new user with secure password
  async createUser(userData: Omit<UserWithPassword, 'id' | 'createdAt' | 'updatedAt' | 'password'> & { password: string }): Promise<User> {
    const hashedPassword = await authUtils.hashPassword(userData.password);

    const newUser: UserWithPassword = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      ...userData,
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    secureUserStorage.push(newUser);

    // Update mockDatabase
    const { password, ...publicUser } = newUser;
    mockDatabase.users.push(publicUser);

    return publicUser;
  },

  // Update user password
  async updateUserPassword(userId: string, newPassword: string): Promise<boolean> {
    const userIndex = secureUserStorage.findIndex(u => u.id === userId);
    if (userIndex === -1) return false;

    const hashedPassword = await authUtils.hashPassword(newPassword);
    secureUserStorage[userIndex].password = hashedPassword;
    secureUserStorage[userIndex].updatedAt = new Date();

    return true;
  },

  // Delete user
  async deleteUser(userId: string): Promise<boolean> {
    const userIndex = secureUserStorage.findIndex(u => u.id === userId);
    if (userIndex === -1) return false;

    secureUserStorage.splice(userIndex, 1);

    // Update mockDatabase
    const mockIndex = mockDatabase.users.findIndex(u => u.id === userId);
    if (mockIndex !== -1) {
      mockDatabase.users.splice(mockIndex, 1);
    }

    return true;
  },

  // Update user status
  async updateUserStatus(userId: string, isActive: boolean): Promise<boolean> {
    const userIndex = secureUserStorage.findIndex(u => u.id === userId);
    if (userIndex === -1) return false;

    secureUserStorage[userIndex].isActive = isActive;
    secureUserStorage[userIndex].updatedAt = new Date();

    // Update mockDatabase
    const mockIndex = mockDatabase.users.findIndex(u => u.id === userId);
    if (mockIndex !== -1) {
      mockDatabase.users[mockIndex].isActive = isActive;
      mockDatabase.users[mockIndex].updatedAt = new Date();
    }

    return true;
  },

  // Validate password strength
  validatePasswordStrength(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Le mot de passe doit contenir au moins 8 caractères');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Le mot de passe doit contenir au moins une majuscule');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Le mot de passe doit contenir au moins une minuscule');
    }

    if (!/\d/.test(password)) {
      errors.push('Le mot de passe doit contenir au moins un chiffre');
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Le mot de passe doit contenir au moins un caractère spécial');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
};

// Create default admin user if not exists
export const initializeDefaultUsers = async () => {
  if (secureUserStorage.length === 0) {
    console.log('🔐 Initializing default users with secure passwords...');

    const defaultUsers: Omit<UserWithPassword, 'id' | 'createdAt' | 'updatedAt'>[] = [
      {
        email: 'admin@calexoptic.com',
        firstName: 'Dr',
        lastName: 'CALEX',
        role: 'admin',
        isActive: true,
        password: await authUtils.hashPassword('Admin@2024!'),
      },
      {
        email: 'commercial@calexoptic.com',
        firstName: 'Pierre',
        lastName: 'Laurent',
        role: 'commercial',
        isActive: true,
        password: await authUtils.hashPassword('Commercial@2024!'),
      },
      {
        email: 'doctor@calexoptic.com',
        firstName: 'Dr. Marie',
        lastName: 'Bernard',
        role: 'doctor',
        isActive: true,
        password: await authUtils.hashPassword('Doctor@2024!'),
      },
      {
        email: 'receptionist@calexoptic.com',
        firstName: 'Sophie',
        lastName: 'Moreau',
        role: 'receptionist',
        isActive: true,
        password: await authUtils.hashPassword('Reception@2024!'),
      },
      {
        email: 'cashier@calexoptic.com',
        firstName: 'Marie',
        lastName: 'Tagne',
        role: 'cashier',
        isActive: true,
        password: await authUtils.hashPassword('Cashier@2024!'),
      },
      {
        email: 'technician@calexoptic.com',
        firstName: 'Jean',
        lastName: 'Dupont',
        role: 'technician',
        isActive: true,
        password: await authUtils.hashPassword('Tech@2024!'),
      },
      {
        email: 'insurance@calexoptic.com',
        firstName: 'Paul',
        lastName: 'Fokou',
        role: 'insurance_manager',
        isActive: true,
        password: await authUtils.hashPassword('Insurance@2024!'),
      },
      {
        email: 'accountant@calexoptic.com',
        firstName: 'Claire',
        lastName: 'Mbida',
        role: 'accountant',
        isActive: true,
        password: await authUtils.hashPassword('Account@2024!'),
      }
    ];

    for (const userData of defaultUsers) {
      const newUser: UserWithPassword = {
        ...userData,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      secureUserStorage.push(newUser);
    }

    // Also update mockDatabase for backward compatibility
    mockDatabase.users = secureUserStorage.map(({ password, ...user }) => user);

    console.log('✅ Default users created with secure passwords');
    console.log('📋 Demo Credentials:');
    console.log('   Admin: admin@calexoptic.com / Admin@2024!');
    console.log('   Commercial: commercial@calexoptic.com / Commercial@2024!');
    console.log('   Doctor: doctor@calexoptic.com / Doctor@2024!');
    console.log('   Receptionist: receptionist@calexoptic.com / Reception@2024!');
    console.log('   Cashier: cashier@calexoptic.com / Cashier@2024!');
    console.log('   Technician: technician@calexoptic.com / Tech@2024!');
    console.log('   Insurance: insurance@calexoptic.com / Insurance@2024!');
    console.log('   Accountant: accountant@calexoptic.com / Account@2024!');
  }
};

// Authentication middleware
export const authenticate: RequestHandler = async (req: any, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ No authorization header found');
      return res.status(401).json({
        success: false,
        error: 'Access token required'
      });
    }

    const token = authHeader.substring(7);
    const decoded = authUtils.verifyToken(token);
    console.log(`🔍 Token decoded for user ID: ${decoded.id}`);

    // Try to find user with enhanced auth system
    let user = await authUtils.findUserById(decoded.id);

    // If not found with regular findUserById, try enhanced auth
    if (!user) {
      console.log('⚠️ User not found with regular lookup, trying enhanced auth');
      const userWithPassword = await enhancedAuthUtils.findUserWithPassword(decoded.email);
      if (userWithPassword) {
        const { password, ...publicUser } = userWithPassword;
        user = publicUser;
        console.log(`✅ User found via enhanced auth: ${user.email}`);
      }
    }

    if (!user) {
      console.log(`❌ User not found for ID: ${decoded.id}`);
      return res.status(401).json({
        success: false,
        error: 'User not found'
      });
    }

    console.log(`✅ Authentication successful for: ${user.email} (${user.role})`);
    req.user = user;
    next();
  } catch (error) {
    console.error('🚨 Authentication error:', error.message);
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired token'
    });
  }
};

// Role-based authorization middleware
export const authorize = (...allowedRoles: UserRole[]): RequestHandler => {
  return (req: any, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions for your role'
      });
    }

    next();
  };
};

// RBAC-based authorization middleware for module permissions
export const authorizeModule = (moduleId: string, permission: string): RequestHandler => {
  return (req: any, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    // Simplified RBAC check - admin has access to everything, others have basic access
    const userRole = req.user.role as UserRole;

    // Admin users have access to everything
    if (userRole === 'admin') {
      return next();
    }

    // Basic permission logic for other roles
    const hasPermission = checkPermission(userRole, moduleId, permission);

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        error: `Access denied. Missing permission: ${permission} on ${moduleId}`,
        details: {
          userRole: req.user.role,
          requiredModule: moduleId,
          requiredPermission: permission
        }
      });
    }

    next();
  };
};

// Audit middleware to track user actions
export const auditAction = (action: string, resourceType: string): RequestHandler => {
  return (req: any, res, next) => {
    const originalSend = res.send;

    res.send = function(data: any) {
      // Log successful actions
      if (res.statusCode < 400 && req.user) {
        console.log(`📋 AUDIT: User ${req.user.email} (${req.user.role}) performed ${action} on ${resourceType} at ${new Date().toISOString()}`);
      }

      return originalSend.call(this, data);
    };

    next();
  };
};
