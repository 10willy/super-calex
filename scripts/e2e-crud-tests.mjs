#!/usr/bin/env node

/*
 * CALEX'OPTIC - E2E CRUD Tests (Patients, Consultations, Prescriptions, Exams, Payments, Lens Orders)
 */

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:8080";

const ADMIN = { email: "admin@calexoptic.com", password: "Admin@2024!" };

const json = (body) => ({ body: JSON.stringify(body) });

async function req(path, opts = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
  });
  const ct = res.headers.get("content-type") || "";
  const data = ct.includes("application/json")
    ? await res.json()
    : { text: await res.text() };
  if (!res.ok)
    throw new Error(
      `${res.status} ${res.statusText}: ${data.error || data.text || "Unknown error"}`,
    );
  return data;
}

async function loginAdmin() {
  const r = await req("/api/auth/login", { method: "POST", ...json(ADMIN) });
  return r.data.token;
}

async function getDoctorId(token) {
  const r = await req("/api/users/role/doctor", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!r.users || !r.users.length) throw new Error("No doctor users found");
  return r.users[0].id;
}

async function createSupplier(token) {
  const name = `Supplier_${Date.now()}`;
  const payload = {
    name,
    contact: "Support",
    email: `supplier_${Date.now()}@calex.com`,
    phone: "+237600000001",
    address: "City",
    specialties: ["lenses"],
  };
  const r = await req("/api/suppliers", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    ...json(payload),
  });
  return r.data.id;
}

async function createPatient(token) {
  const payload = {
    firstName: "E2E",
    lastName: `Patient_${Date.now()}`,
    phone: "+237600000002",
    city: "Douala",
    isInsured: false,
  };
  const r = await req("/api/patients", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    ...json(payload),
  });
  return r.data.id;
}

async function createConsultation(token, patientId, doctorId) {
  const payload = {
    patientId,
    doctorId,
    date: new Date().toISOString(),
    medicalNotes: "E2E Consultation",
    status: "SCHEDULED",
  };
  const r = await req("/api/consultations", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    ...json(payload),
  });
  return r.data.id;
}

async function createPrescription(token, consultationId) {
  const payload = {
    consultationId,
    rightSphere: -1.25,
    rightCylinder: -0.75,
    rightAxis: 90,
    leftSphere: -1.0,
    leftCylinder: -0.5,
    leftAxis: 85,
    frameType: "Full Rim",
    lensType: "Single Vision",
    specialNotes: "E2E",
  };
  const r = await req("/api/prescriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    ...json(payload),
  });
  return r.data.id;
}

async function createLensOrder(token, prescriptionId, supplierId) {
  const payload = {
    prescriptionId,
    supplierId,
    expectedDelivery: new Date(Date.now() + 7 * 86400000).toISOString(),
    cost: 55000,
    notes: "E2E Order",
  };
  const r = await req("/api/lens-orders", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    ...json(payload),
  });
  return r.data.id;
}

async function createExam(token, consultationId) {
  const payload = {
    consultationId,
    type: "Vision Test",
    description: "E2E Exam",
    cost: 15000,
  };
  const r = await req("/api/exams", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    ...json(payload),
  });
  return r.data.id;
}

async function createPayment(token, patientId) {
  const payload = {
    patientId,
    amount: 75000,
    amountPaid: 75000,
    type: "GLASSES",
  };
  const r = await req("/api/payments", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    ...json(payload),
  });
  return r.data.id;
}

async function verifyReads(token, ids) {
  await req(`/api/patients?search=E2E`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  await req(`/api/consultations/${ids.consultationId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  await req(`/api/prescriptions/${ids.prescriptionId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  await req(`/api/exams/consultation/${ids.consultationId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  await req(`/api/payments/${ids.paymentId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  await req(`/api/lens-orders/${ids.lensOrderId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function main() {
  console.log(`🚀 E2E CRUD Tests starting against ${BASE_URL}`);
  const token = await loginAdmin();
  console.log("🔐 Admin login OK");

  const supplierId = await createSupplier(token);
  console.log("🏭 Supplier OK:", supplierId);
  const patientId = await createPatient(token);
  console.log("🧑‍⚕️ Patient OK:", patientId);

  const doctorId = await getDoctorId(token);
  console.log("👨‍⚕️ Doctor OK:", doctorId);

  const consultationId = await createConsultation(token, patientId, doctorId);
  console.log("🩺 Consultation OK:", consultationId);

  const prescriptionId = await createPrescription(token, consultationId);
  console.log("📄 Prescription OK:", prescriptionId);

  const lensOrderId = await createLensOrder(token, prescriptionId, supplierId);
  console.log("👓 Lens Order OK:", lensOrderId);

  const examId = await createExam(token, consultationId);
  console.log("🧪 Exam OK:", examId);

  const paymentId = await createPayment(token, patientId);
  console.log("💰 Payment OK:", paymentId);

  await verifyReads(token, {
    consultationId,
    prescriptionId,
    paymentId,
    lensOrderId,
  });
  console.log("🔎 Read-back verification OK");

  console.log("\n🎉 E2E CRUD flow completed successfully");
}

main().catch((err) => {
  console.error("❌ E2E tests failed:", err.message);
  process.exit(1);
});
