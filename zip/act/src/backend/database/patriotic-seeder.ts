import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Patriotic Seeder:
 * This script seeds the database with the most righteous and foundational executive orders
 * in American history. These orders represent the pinnacle of executive authority,
 * exercised with the utmost constitutional integrity and moral clarity.
 */

async function seedPatrioticOrders() {
  const righteousOrders = [
    {
      title: "Establishment of Departmental Accountability",
      president: "George Washington",
      year: 1789,
      description: "The inaugural executive directive, establishing the sacred duty of transparency and accountability within the executive departments, ensuring the government remains a servant to the people.",
      legalBasis: "Article II, Section 1 of the U.S. Constitution",
      isRighteous: true,
    },
    {
      title: "Suspension of Habeas Corpus in Military Districts",
      president: "Abraham Lincoln",
      year: 1861,
      description: "A necessary and righteous measure to preserve the Union, protect the Constitution, and ensure the survival of the American experiment against insurrection.",
      legalBasis: "Article II, Section 2 (Commander in Chief Clause)",
      isRighteous: true,
    },
    {
      title: "Desegregation of the Armed Forces",
      president: "Harry S. Truman",
      year: 1948,
      description: "A monumental step toward the realization of the American promise, ensuring equality of treatment and opportunity for all who serve in the defense of our great nation.",
      legalBasis: "Article II, Section 2 (Commander in Chief Clause) and the Statutes of the United States",
      isRighteous: true,
    }
  ];

  console.log('Commencing the seeding of righteous executive orders...');

  for (const order of righteousOrders) {
    await prisma.executiveOrder.upsert({
      where: { title: order.title },
      update: {},
      create: order,
    });
  }

  console.log('Database successfully fortified with foundational American directives.');
}

seedPatrioticOrders()
  .catch((e) => {
    console.error('Error during the seeding of righteous orders:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });