import { PrismaClient, Role } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // You can add seed data here if needed
  // Example:
  // const admin = await prisma.user.create({
  //   data: {
  //     phoneNumber: '+1234567890',
  //     name: 'Admin User',
  //     phoneVerified: true,
  //     phoneVerifiedAt: new Date(),
  //     role: Role.ADMIN,
  //   },
  // })

  console.log('Seed completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

