import { Request, Response } from "express";
import prisma from "../lib/prisma";
import { UserRole } from "@prisma/client";
import bcrypt from "bcrypt";
import { z } from "zod";

// Validation schemas
const createUserSchema = z.object({
  email: z.string().email("Email invalide"),
  firstName: z.string().min(1, "Le prénom est requis"),
  lastName: z.string().min(1, "Le nom de famille est requis"),
  role: z.nativeEnum(UserRole, {
    errorMap: () => ({ message: "Rôle invalide" }),
  }),
  password: z
    .string()
    .min(6, "Le mot de passe doit contenir au moins 6 caractères"),
  isActive: z.boolean().optional(),
});

// Enhanced create user with MySQL priority
export const createUserEnhanced = async (req: Request, res: Response) => {
  try {
    const validationResult = createUserSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        error: "Données invalides",
        details: validationResult.error.errors,
      });
    }

    const {
      email,
      firstName,
      lastName,
      role,
      password,
      isActive = true,
    } = validationResult.data;

    // Try database first, then fallback
    let isDatabaseAvailable = false;
    let dbError = null;

    try {
      await prisma.$queryRaw`SELECT 1`;
      // Test connection with a simple query
      await prisma.$queryRaw`SELECT 1`;
      isDatabaseAvailable = true;
      console.log("✅ MySQL database available for user creation");
    } catch (error) {
      dbError = error;
      console.warn("⚠️ MySQL database not available:", error.message);
      isDatabaseAvailable = false;
    }

    if (isDatabaseAvailable) {
      try {
        // Check if user exists in database
        const existingUser = await prisma.user.findUnique({
          where: { email },
        });

        if (existingUser) {
          return res.status(409).json({
            success: false,
            error:
              "Un utilisateur avec cet email existe déjà dans la base de données",
          });
        }

        // Hash password
        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Create user in database
        const newUser = await prisma.user.create({
          data: {
            email,
            firstName,
            lastName,
            role,
            password: hashedPassword,
            isActive,
          },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        console.log(
          `✅ User successfully created in MySQL database: ${newUser.email}`,
        );

        res.status(201).json({
          success: true,
          message:
            "✅ Utilisateur créé avec succès dans la base de données MySQL",
          user: newUser,
          persistenceType: "database",
          isPermanent: true,
        });
        return;
      } catch (dbError) {
        console.error("❌ MySQL error during user creation:", dbError);
        // Fall back to mock storage if database fails
        isDatabaseAvailable = false;
      } finally {
      }
    }

    // Fallback to temporary storage
    if (!isDatabaseAvailable) {
      const { enhancedAuthUtils } = await import("../lib/auth.js");

      // Check if user exists in fallback storage
      const existingUser = await enhancedAuthUtils.findUserWithPassword(email);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          error: "Un utilisateur avec cet email existe déjà",
        });
      }

      // Create user using enhanced auth utils
      const newUser = await enhancedAuthUtils.createUser({
        email,
        firstName,
        lastName,
        role,
        isActive,
        password,
      });

      console.log(`⚠️ User created in TEMPORARY storage: ${newUser.email}`);
      console.log(
        "💡 IMPORTANT: Démarrez MySQL pour une persistance permanente",
      );

      res.status(201).json({
        success: true,
        message: "⚠️ Utilisateur créé en mode TEMPORAIRE",
        user: newUser,
        persistenceType: "temporary",
        isPermanent: false,
        warning:
          "🚨 ATTENTION: Ces données sont TEMPORAIRES. Configurez MySQL pour la persistance permanente.",
        instructions: {
          step1: "Démarrez XAMPP Control Panel",
          step2: 'Cliquez "Start" à côté de MySQL',
          step3: 'Vérifiez que MySQL affiche "Running"',
          step4: "Recréez vos utilisateurs pour la persistance",
        },
      });
    }
  } catch (error) {
    console.error("❌ Erreur lors de la création de l'utilisateur:", error);
    res.status(500).json({
      success: false,
      error: "Erreur interne du serveur",
      details: error.message,
    });
  }
};

// Enhanced get users with database status
export const getUsersEnhanced = async (req: Request, res: Response) => {
  try {
    let isDatabaseAvailable = false;
    let users = [];
    let total = 0;
    let dataSource = "unknown";

    // Try database first
    try {
      await prisma.$queryRaw`SELECT 1`;
      await prisma.$queryRaw`SELECT 1`;
      isDatabaseAvailable = true;

      const dbUsers = await prisma.user.findMany({
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: "desc" },
      });

      users = dbUsers;
      total = dbUsers.length;
      dataSource = "mysql";
      console.log(`✅ Retrieved ${users.length} users from MySQL database`);
    } catch (dbError) {
      console.warn("⚠️ MySQL not available, using fallback data");
      isDatabaseAvailable = false;

      // Fallback to mock data
      const { enhancedAuthUtils } = await import("../lib/auth.js");
      const { mockDatabase } = await import("../lib/database.js");

      users = mockDatabase.users || [];
      total = users.length;
      dataSource = "temporary";
      console.log(`📋 Retrieved ${users.length} users from temporary storage`);
    } finally {
      if (isDatabaseAvailable) {
      }
    }

    res.json({
      success: true,
      users,
      total,
      dataSource,
      isPermanent: isDatabaseAvailable,
      databaseStatus: isDatabaseAvailable ? "connected" : "disconnected",
      warning: !isDatabaseAvailable
        ? "Données temporaires - Configurez MySQL pour la persistance"
        : null,
      pagination: {
        page: 1,
        limit: total,
        total,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
  } catch (error) {
    console.error("❌ Erreur lors de la récupération des utilisateurs:", error);
    res.status(500).json({
      success: false,
      error: "Erreur interne du serveur",
    });
  }
};

// Database status endpoint
export const getDatabaseStatus = async (req: Request, res: Response) => {
  try {
    let isDatabaseAvailable = false;
    let connectionInfo = null;
    let error = null;

    try {
      await prisma.$queryRaw`SELECT 1`;
      await prisma.$queryRaw`SELECT VERSION() as version`;
      isDatabaseAvailable = true;

      // Get database info
      const [versionResult] =
        (await prisma.$queryRaw`SELECT VERSION() as version`) as any[];
      const [dbResult] =
        (await prisma.$queryRaw`SELECT DATABASE() as database_name`) as any[];

      connectionInfo = {
        version: versionResult.version,
        database: dbResult.database_name,
        host: "localhost:3306",
        status: "connected",
      };
    } catch (dbError) {
      error = dbError.message;
      isDatabaseAvailable = false;
    } finally {
      if (isDatabaseAvailable) {
      }
    }

    res.json({
      success: true,
      database: {
        connected: isDatabaseAvailable,
        type: "MySQL",
        connection: connectionInfo,
        error: error,
        fallbackActive: !isDatabaseAvailable,
      },
      recommendations: isDatabaseAvailable
        ? ["✅ Base de données MySQL connectée et opérationnelle"]
        : [
            "❌ MySQL non accessible",
            "1. Démarrez XAMPP Control Panel",
            '2. Cliquez "Start" à côté de MySQL',
            "3. Vérifiez que le port 3306 est libre",
            "4. Consultez les logs XAMPP en cas d'erreur",
          ],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Erreur lors de la vérification de la base de données",
    });
  }
};

export default {
  createUserEnhanced,
  getUsersEnhanced,
  getDatabaseStatus,
};
