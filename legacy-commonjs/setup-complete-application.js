import { PrismaClient, UserRole, OrderStatus, PaymentMethod } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log("🚀 Setting up database...");

  // Création d'un admin
  const admin = await prisma.user.create({
    data: {
      email: "admin@calexoptic.com",
      firstName: "Admin",
      lastName: "System",
      password: "hashed_password", // ⚠️ pense à remplacer par un vrai hash bcrypt
      role: UserRole.ADMIN,        // ✅ enum UserRole
    },
  });

  // Création d'un patient
  const patient = await prisma.patient.create({
    data: {
      firstName: "Jean",
      lastName: "Dupont",
      phone: "670000000",
      email: "jean.dupont@example.com",
    },
  });

  // Création d'une consultation liée au patient et à l'admin
  const consultation = await prisma.consultation.create({
    data: {
      patientId: patient.id,
      doctorId: admin.id,
      diagnosis: "Myopie légère",
      notes: "Prescription lunettes",
      date: new Date(),
    },
  });

  // Prescription liée à la consultation
  const prescription = await prisma.prescription.create({
    data: {
      consultationId: consultation.id,
      details: "Verres correcteurs -1.50",
    },
  });

  // Fournisseur
  const supplier = await prisma.supplier.create({
    data: {
      name: "Essilor",
      contactEmail: "contact@essilor.com",
    },
  });

  // Commande de verres
  const lensOrder = await prisma.lensOrder.create({
    data: {
      patientId: patient.id,
      prescriptionId: prescription.id,
      supplierId: supplier.id,
      technicianId: admin.id, // juste pour test
      status: OrderStatus.PENDING, // ✅ enum OrderStatus
    },
  });

  // Paiement de la consultation
  const payment = await prisma.payment.create({
    data: {
      patientId: patient.id,
      consultationId: consultation.id,
      amount: 20000,
      method: PaymentMethod.CASH, // ✅ enum PaymentMethod
      status: "COMPLETED",
    },
  });

  console.log("✅ Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Error while seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
