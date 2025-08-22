import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export const dbUtils = {
  hashPassword: (password: string) => bcrypt.hashSync(password, 10),
  comparePassword: (password: string, hash: string) => bcrypt.compareSync(password, hash),
};

export default prisma;

export async function initializeDatabase() {
  console.log("🔍 Checking if default users exist...");

  const existingUsers = await prisma.user.findMany();
  if (existingUsers.length === 0) {
    console.log("📥 Creating default users...");

    const users = await prisma.user.createMany({
      data: [
        {
          email: "admin@calexoptic.com",
          firstName: "Dr",
          lastName: "CALEX",
          role: "admin",
          isActive: true,
          password: bcrypt.hashSync("admin123", 10),
        },
        {
          email: "commercial@calexoptic.com",
          firstName: "Pierre",
          lastName: "Laurent",
          role: "commercial",
          isActive: true,
          password: bcrypt.hashSync("commercial123", 10),
        },
        {
          email: "doctor@calexoptic.com",
          firstName: "Dr. Marie",
          lastName: "Bernard",
          role: "doctor",
          isActive: true,
          password: bcrypt.hashSync("doctor123", 10),
        },
        {
          email: "receptionist@calexoptic.com",
          firstName: "Sophie",
          lastName: "Moreau",
          role: "receptionist",
          isActive: true,
          password: bcrypt.hashSync("reception123", 10),
        },
        {
          email: "technician@calexoptic.com",
          firstName: "Jean",
          lastName: "Dupont",
          role: "technician",
          isActive: true,
          password: bcrypt.hashSync("tech123", 10),
        },
        {
          email: "cashier@calexoptic.com",
          firstName: "Marie",
          lastName: "Tagne",
          role: "cashier",
          isActive: true,
          password: bcrypt.hashSync("cashier123", 10),
        },
        {
          email: "insurance@calexoptic.com",
          firstName: "Paul",
          lastName: "Fokou",
          role: "insurance_manager",
          isActive: true,
          password: bcrypt.hashSync("insurance123", 10),
        },
      ],
    });

    console.log(`✅ Created ${users.count} users`);
  } else {
    console.log("ℹ️ Users already exist, skipping seeding.");
  }
}
