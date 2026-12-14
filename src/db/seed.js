import 'dotenv/config'
import { hash } from '@node-rs/argon2'
import { prisma } from './prisma.js'

const REQUIRED_ENV = [
  'ADMIN_USERNAME',
  'ADMIN_EMAIL',
  'ADMIN_PASSWORD',
  'SEED_MEMBER_PASSWORD',
]

function assertRequiredEnv() {
  const missing = REQUIRED_ENV.filter((key) => !process.env[key]?.trim())

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
  }
}

async function main() {
  assertRequiredEnv()

  const adminUsername = process.env.ADMIN_USERNAME.trim()
  const adminEmail = process.env.ADMIN_EMAIL.trim().toLowerCase()

  const [adminPasswordHash, memberPasswordHash] = await Promise.all([
    hash(process.env.ADMIN_PASSWORD),
    hash(process.env.SEED_MEMBER_PASSWORD),
  ])

  await prisma.$transaction(async (tx) => {
    const admin = await tx.user.upsert({
      where: { email: adminEmail },
      update: {
        username: adminUsername,
        passwordHash: adminPasswordHash,
        fullName: 'IdeaHub Admin',
        role: 'admin',
      },
      create: {
        username: adminUsername,
        email: adminEmail,
        passwordHash: adminPasswordHash,
        fullName: 'IdeaHub Admin',
        role: 'admin',
      },
    })

    const ahmed = await tx.user.upsert({
      where: { username: 'ahmed' },
      update: {
        email: 'ahmed@example.com',
        passwordHash: memberPasswordHash,
        fullName: 'Ahmed',
        role: 'member',
      },
      create: {
        username: 'ahmed',
        email: 'ahmed@example.com',
        passwordHash: memberPasswordHash,
        fullName: 'Ahmed',
        role: 'member',
      },
    })

    const sara = await tx.user.upsert({
      where: { username: 'sara' },
      update: {
        email: 'sara@example.com',
        passwordHash: memberPasswordHash,
        fullName: 'Sara',
        role: 'member',
      },
      create: {
        username: 'sara',
        email: 'sara@example.com',
        passwordHash: memberPasswordHash,
        fullName: 'Sara',
        role: 'member',
      },
    })

    // Remove only the sample ideas so re-running the seed is safe. Their
    // votes and comments are removed by the cascade on ideas.
    await tx.idea.deleteMany({
      where: {
        OR: [
          { userId: ahmed.id, title: 'Monthly Hackathon' },
          { userId: sara.id, title: 'Linux Workshop' },
          { userId: ahmed.id, title: 'Tech Podcast' },
        ],
      },
    })

    const hackathon = await tx.idea.create({
      data: {
        userId: ahmed.id,
        title: 'Monthly Hackathon',
        description:
          'A monthly community hackathon where members team up, build projects and share what they learned.',
        category: 'Project',
        status: 'approved',
        publishedAt: new Date(),
        reviewedBy: admin.id,
        reviewedAt: new Date(),
      },
    })

    await tx.idea.create({
      data: {
        userId: sara.id,
        title: 'Linux Workshop',
        description:
          'A hands-on workshop covering Linux basics, the command line and everyday developer tooling.',
        category: 'Event',
        status: 'pending',
      },
    })

    await tx.idea.create({
      data: {
        userId: ahmed.id,
        title: 'Tech Podcast',
        description:
          'A recurring podcast about technology news, student projects and interviews with club members.',
        category: 'Project',
        status: 'rejected',
        rejectionReason: 'Not aligned with the club focus for this semester.',
        reviewedBy: admin.id,
        reviewedAt: new Date(),
      },
    })

    await tx.vote.createMany({
      data: [
        { userId: ahmed.id, ideaId: hackathon.id },
        { userId: sara.id, ideaId: hackathon.id },
      ],
    })

    await tx.comment.create({
      data: {
        userId: sara.id,
        ideaId: hackathon.id,
        content: 'Great idea!',
      },
    })

    await tx.comment.create({
      data: {
        userId: ahmed.id,
        ideaId: hackathon.id,
        content: 'Thank you!',
      },
    })
  })

  console.log(`Seed complete: admin=${adminUsername}, members=ahmed,sara`)
}

main()
  .catch((error) => {
    console.error(`Seed failed: ${error.message}`)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
