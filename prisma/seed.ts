import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create admin user
  const passwordHash = await bcrypt.hash("changeme123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@hospital.local" },
    update: {},
    create: {
      email: "admin@hospital.local",
      passwordHash,
      name: "Administrator",
      role: "ADMIN",
    },
  });

  console.log(`Admin user created: ${admin.email}`);

  // Create sample doctors
  const doctorNames = [
    "Dr. Sharma",
    "Dr. Patel",
    "Dr. Singh",
    "Dr. Kumar",
    "Dr. Gupta",
    "Dr. Mehta",
    "Dr. Rao",
    "Dr. Nair",
  ];

  for (const name of doctorNames) {
    const doctor = await prisma.doctor.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    console.log(`Doctor: ${doctor.name}`);
  }

  console.log("Seeding complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
