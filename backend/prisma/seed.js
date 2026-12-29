
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Create or find the root category
  let root = await prisma.category.findFirst({
    where: {
      name: 'Events',
      parentId: null
    }
  });

  if (!root) {
    root = await prisma.category.create({
      data: {
        name: 'Events',
        parentId: null
      }
    });
  }

  // Create child categories
  const categories = ['Music', 'Technology', 'Workshop'];

  for (const name of categories) {
    const existing = await prisma.category.findFirst({
      where: {
        name,
        parentId: root.id
      }
    });

    if (!existing) {
      await prisma.category.create({
        data: {
          name,
          parentId: root.id
        }
      });
    }
  }

  console.log('Categories seeded successfully');

  // Create default admin
  const bcrypt = await import('bcryptjs');
  const passwordHash = await bcrypt.hash('Admin@12345', 12);

  await prisma.user.upsert({
    where: {
      username: 'admin'
    },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@example.com',
      passwordHash,
      role: 'ADMIN'
    }
  });

  console.log('Admin seeded successfully');
}

main()
  .catch((error) => {
    console.error('Seed error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
