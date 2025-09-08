import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export const dbUtils = {
  hashPassword: (password: string) => bcrypt.hashSync(password, 10),
  comparePassword: (password: string, hash: string) =>
    bcrypt.compareSync(password, hash),

  async healthCheck() {
    try {
      await prisma.$connect();
      // Test database connectivity
      await prisma.$queryRaw`SELECT 1`;
      return { connected: true };
    } catch (error: any) {
      return { connected: false, error: error.message };
    }
  },

  async initializeDatabase() {
    return await initializeDatabase();
  },

  async resetDatabase() {
    try {
      // Clear all tables in reverse order to handle foreign key constraints
      const tableNames = await prisma.$queryRaw<{ TABLE_NAME: string }[]>`
        SELECT TABLE_NAME
        FROM information_schema.tables
        WHERE table_schema = DATABASE()
        AND table_type = 'BASE TABLE'
      `;

      // Disable foreign key checks temporarily
      await prisma.$executeRaw`SET FOREIGN_KEY_CHECKS = 0`;

      // Clear all tables
      for (const table of tableNames) {
        await prisma.$executeRawUnsafe(
          `TRUNCATE TABLE \`${table.TABLE_NAME}\``,
        );
      }

      // Re-enable foreign key checks
      await prisma.$executeRaw`SET FOREIGN_KEY_CHECKS = 1`;

      console.log("✅ Database reset completed");
    } catch (error: any) {
      console.error("❌ Database reset failed:", error.message);
      throw error;
    }
  },

  async disconnect() {
    await prisma.$disconnect();
  },
};

export default prisma;

export async function initializeDatabase() {
  console.log("🔍 Checking if default users exist...");

  const existingUsers = await prisma.user.findMany();
  if (existingUsers.length === 0) {
    console.log("📥 Creating default users with secure credentials...");

    const users = await prisma.user.createMany({
      data: [
        {
          email: "admin@calexoptic.com",
          firstName: "Dr",
          lastName: "CALEX",
          role: "admin",
          isActive: true,
          password: bcrypt.hashSync("Admin@2024!", 10),
        },
        {
          email: "commercial@calexoptic.com",
          firstName: "Pierre",
          lastName: "Laurent",
          role: "commercial",
          isActive: true,
          password: bcrypt.hashSync("Commercial@2024!", 10),
        },
        {
          email: "doctor@calexoptic.com",
          firstName: "Dr. Marie",
          lastName: "Bernard",
          role: "doctor",
          isActive: true,
          password: bcrypt.hashSync("Doctor@2024!", 10),
        },
        {
          email: "receptionist@calexoptic.com",
          firstName: "Sophie",
          lastName: "Moreau",
          role: "receptionist",
          isActive: true,
          password: bcrypt.hashSync("Reception@2024!", 10),
        },
        {
          email: "technician@calexoptic.com",
          firstName: "Jean",
          lastName: "Dupont",
          role: "technician",
          isActive: true,
          password: bcrypt.hashSync("Tech@2024!", 10),
        },
        {
          email: "cashier@calexoptic.com",
          firstName: "Marie",
          lastName: "Tagne",
          role: "cashier",
          isActive: true,
          password: bcrypt.hashSync("Cashier@2024!", 10),
        },
        {
          email: "insurance@calexoptic.com",
          firstName: "Paul",
          lastName: "Fokou",
          role: "insurance_manager",
          isActive: true,
          password: bcrypt.hashSync("Insurance@2024!", 10),
        },
        {
          email: "accountant@calexoptic.com",
          firstName: "Claire",
          lastName: "Mbida",
          role: "accountant",
          isActive: true,
          password: bcrypt.hashSync("Account@2024!", 10),
        },
      ],
    });

    console.log(`✅ Created ${users.count} users`);
  } else {
    console.log("ℹ️ Users already exist, skipping seeding.");
  }
}
