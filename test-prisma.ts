import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient({ url: process.env.DATABASE_URL })
async function main() {
  console.log(await prisma.user.findMany())
}
main()
