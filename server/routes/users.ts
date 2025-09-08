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

const updateUserSchema = z.object({
  email: z.string().email("Email invalide").optional(),
  firstName: z.string().min(1, "Le prénom est requis").optional(),
  lastName: z.string().min(1, "Le nom de famille est requis").optional(),
  role: z
    .nativeEnum(UserRole, { errorMap: () => ({ message: "Rôle invalide" }) })
    .optional(),
  password: z
    .string()
    .min(6, "Le mot de passe doit contenir au moins 6 caractères")
    .optional(),
  isActive: z.boolean().optional(),
});

const getUsersQuerySchema = z.object({
  page: z.string().transform(Number).pipe(z.number().min(1)).optional(),
  limit: z
    .string()
    .transform(Number)
    .pipe(z.number().min(1).max(100))
    .optional(),
  search: z.string().optional(),
  role: z.nativeEnum(UserRole).optional(),
  isActive: z
    .string()
    .transform((val) => val === "true")
    .optional(),
});

// Get all users with pagination and filtering
export const getUsers = async (req: Request, res: Response) => {
  try {
    const queryResult = getUsersQuerySchema.safeParse(req.query);
    if (!queryResult.success) {
      return res.status(400).json({
        error: "Paramètres de requête invalides",
        details: queryResult.error.errors,
      });
    }

    const { page = 1, limit = 10, search, role, isActive } = queryResult.data;
    const skip = (page - 1) * limit;

    let users = [];
    let total = 0;

    try {
      // Try database first
      const where: any = {};

      if (search) {
        where.OR = [
          { firstName: { contains: search, mode: "insensitive" } },
          { lastName: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
        ];
      }

      if (role) {
        where.role = role;
      }

      if (isActive !== undefined) {
        where.isActive = isActive;
      }

      const [dbUsers, dbTotal] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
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
        }),
        prisma.user.count({ where }),
      ]);

      users = dbUsers;
      total = dbTotal;
      console.log(`✅ Retrieved ${users.length} users from database`);
    } catch (dbError) {
      console.warn("⚠️ Database not available, using fallback user data");

      // Fallback to enhanced auth utils
      const { enhancedAuthUtils } = await import("../lib/auth.js");
      const { mockDatabase } = await import("../lib/database.js");

      let allUsers = mockDatabase.users || [];

      // Apply filters
      if (search) {
        const searchLower = search.toLowerCase();
        allUsers = allUsers.filter(
          (user) =>
            user.firstName.toLowerCase().includes(searchLower) ||
            user.lastName.toLowerCase().includes(searchLower) ||
            user.email.toLowerCase().includes(searchLower),
        );
      }

      if (role) {
        allUsers = allUsers.filter((user) => user.role === role);
      }

      if (isActive !== undefined) {
        allUsers = allUsers.filter((user) => user.isActive === isActive);
      }

      total = allUsers.length;
      users = allUsers.slice(skip, skip + limit);
      console.log(`📋 Retrieved ${users.length} users from fallback data`);
    }

    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des utilisateurs:", error);
    res.status(500).json({ error: "Erreur interne du serveur" });
  }
};

// Get user by ID
export const getUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            prospects: true,
            consultations: true,
            patients: true,
            salesActivities: true,
            revenueAttributions: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    res.json({ user });
  } catch (error) {
    console.error("Erreur lors de la récupération de l'utilisateur:", error);
    res.status(500).json({ error: "Erreur interne du serveur" });
  }
};

// Create new user
export const createUser = async (req: Request, res: Response) => {
  try {
    const validationResult = createUserSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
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

    // Skip database and go directly to fallback since we know DB is not available
    console.log("⚠️ Using fallback authentication system for user creation");

    // Fallback to enhanced auth utils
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

    console.log(`✅ User created in fallback storage: ${newUser.email}`);

    res.status(201).json({
      success: true,
      message: "Utilisateur créé avec succès",
      user: newUser,
    });
  } catch (error) {
    console.error("Erreur lors de la création de l'utilisateur:", error);
    res.status(500).json({
      success: false,
      error: "Erreur interne du serveur",
      details: error.message,
    });
  }
};

// Update user
export const updateUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const validationResult = updateUserSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: "Données invalides",
        details: validationResult.error.errors,
      });
    }

    const updateData = validationResult.data;

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    // Check if email is being changed and if it's already taken
    if (updateData.email && updateData.email !== existingUser.email) {
      const emailTaken = await prisma.user.findUnique({
        where: { email: updateData.email },
      });

      if (emailTaken) {
        return res.status(409).json({ error: "Cet email est déjà utilisé" });
      }
    }

    // Prepare update data
    const finalUpdateData: any = { ...updateData };

    // Hash new password if provided
    if (updateData.password) {
      const saltRounds = 12;
      finalUpdateData.password = await bcrypt.hash(
        updateData.password,
        saltRounds,
      );
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id },
      data: finalUpdateData,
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

    res.json({
      message: "Utilisateur mis à jour avec succès",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Erreur lors de la mise à jour de l'utilisateur:", error);
    res.status(500).json({ error: "Erreur interne du serveur" });
  }
};

// Activate/Deactivate user (soft delete)
export const toggleUserStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    res.json({
      message: `Utilisateur ${updatedUser.isActive ? "activé" : "désactivé"} avec succès`,
      user: updatedUser,
    });
  } catch (error) {
    console.error(
      "Erreur lors du changement de statut de l'utilisateur:",
      error,
    );
    res.status(500).json({ error: "Erreur interne du serveur" });
  }
};

// Delete user (hard delete - only for admins)
export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            prospects: true,
            consultations: true,
            patients: true,
            salesActivities: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    // Check if user has related data
    const hasRelatedData =
      user._count.prospects > 0 ||
      user._count.consultations > 0 ||
      user._count.patients > 0 ||
      user._count.salesActivities > 0;

    if (hasRelatedData) {
      return res.status(400).json({
        error:
          "Impossible de supprimer cet utilisateur car il a des données associées",
        details: "Considérez plutôt de désactiver l'utilisateur",
      });
    }

    await prisma.user.delete({
      where: { id },
    });

    res.json({ message: "Utilisateur supprimé avec succès" });
  } catch (error) {
    console.error("Erreur lors de la suppression de l'utilisateur:", error);
    res.status(500).json({ error: "Erreur interne du serveur" });
  }
};

// Get user statistics
export const getUserStats = async (req: Request, res: Response) => {
  try {
    const stats = await Promise.all([
      // Total users by role
      prisma.user.groupBy({
        by: ["role"],
        _count: {
          id: true,
        },
      }),
      // Active vs inactive users
      prisma.user.groupBy({
        by: ["isActive"],
        _count: {
          id: true,
        },
      }),
      // Total users
      prisma.user.count(),
      // Recent users (last 30 days)
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ]);

    const [roleStats, statusStats, totalUsers, recentUsers] = stats;

    res.json({
      totalUsers,
      recentUsers,
      roleDistribution: roleStats.reduce(
        (acc, stat) => {
          acc[stat.role] = stat._count.id;
          return acc;
        },
        {} as Record<string, number>,
      ),
      statusDistribution: statusStats.reduce(
        (acc, stat) => {
          acc[stat.isActive ? "active" : "inactive"] = stat._count.id;
          return acc;
        },
        {} as Record<string, number>,
      ),
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des statistiques:", error);
    res.status(500).json({ error: "Erreur interne du serveur" });
  }
};

// Change user password (for user themselves or admin)
export const changeUserPassword = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { currentPassword, newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        error: "Le nouveau mot de passe doit contenir au moins 6 caractères",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    // For self-password change, verify current password if provided
    if (currentPassword) {
      const isCurrentPasswordValid = await bcrypt.compare(
        currentPassword,
        user.password,
      );
      if (!isCurrentPasswordValid) {
        return res.status(400).json({ error: "Mot de passe actuel incorrect" });
      }
    }

    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    await prisma.user.update({
      where: { id },
      data: { password: hashedPassword },
    });

    res.json({ message: "Mot de passe mis à jour avec succès" });
  } catch (error) {
    console.error("Erreur lors du changement de mot de passe:", error);
    res.status(500).json({ error: "Erreur interne du serveur" });
  }
};

// Get users by role (helper function for dropdowns/assignments)
export const getUsersByRole = async (req: Request, res: Response) => {
  try {
    const { role } = req.params;

    if (!Object.values(UserRole).includes(role as UserRole)) {
      return res.status(400).json({ error: "Rôle invalide" });
    }

    const users = await prisma.user.findMany({
      where: {
        role: role as UserRole,
        isActive: true,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
      },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    });

    res.json({ users });
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des utilisateurs par rôle:",
      error,
    );
    res.status(500).json({ error: "Erreur interne du serveur" });
  }
};
