import 'dotenv/config';
import argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is required to seed CohortFlow.');

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await argon2.hash('CohortFlow-Demo-2026!');

  const admin = await prisma.user.upsert({
    where: { email: 'admin@cohortflow.local' },
    update: {},
    create: {
      email: 'admin@cohortflow.local',
      passwordHash,
      role: 'ADMINISTRATOR',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      profile: { create: { fullName: 'Avery Admin', headline: 'Platform administrator' } },
    },
  });

  const superAdmin = await prisma.user.upsert({
    where: { email: 'superadmin@cohortflow.local' },
    update: {},
    create: {
      email: 'superadmin@cohortflow.local',
      passwordHash,
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      profile: { create: { fullName: 'Morgan Super Admin', headline: 'Local platform owner' } },
    },
  });

  const instructor = await prisma.user.upsert({
    where: { email: 'instructor@cohortflow.local' },
    update: {},
    create: {
      email: 'instructor@cohortflow.local',
      passwordHash,
      role: 'INSTRUCTOR',
      status: 'ACTIVE',
      instructorApproved: true,
      emailVerifiedAt: new Date(),
      profile: { create: { fullName: 'Jordan Lee', headline: 'Full-stack instructor' } },
    },
  });

  const student = await prisma.user.upsert({
    where: { email: 'student@cohortflow.local' },
    update: {},
    create: {
      email: 'student@cohortflow.local',
      passwordHash,
      role: 'STUDENT',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      profile: { create: { fullName: 'Alex Morgan', headline: 'Curious learner' } },
    },
  });

  const category = await prisma.category.upsert({
    where: { slug: 'engineering' },
    update: {},
    create: { name: 'Engineering', slug: 'engineering', description: 'Software and product engineering.' },
  });

  const course = await prisma.course.upsert({
    where: { slug: 'full-stack-foundations' },
    update: {},
    create: {
      title: 'Full-Stack Foundations',
      slug: 'full-stack-foundations',
      shortDescription: 'Build and ship a modern web application.',
      description: 'A practical introduction to frontend, backend and database engineering.',
      outcomes: ['Build responsive interfaces', 'Design REST APIs', 'Model relational data'],
      prerequisites: ['Curiosity and a willingness to practise'],
      categoryId: category.id,
      authorId: instructor.id,
      instructorId: instructor.id,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      estimatedWeeks: 8,
    },
  });

  const module = await prisma.courseModule.upsert({
    where: { courseId_position: { courseId: course.id, position: 1 } },
    update: {},
    create: { courseId: course.id, title: 'Getting started', position: 1 },
  });

  await prisma.lesson.upsert({
    where: { moduleId_position: { moduleId: module.id, position: 1 } },
    update: {},
    create: {
      moduleId: module.id,
      title: 'How the web works',
      summary: 'Understand browsers, servers and HTTP.',
      content: 'A browser sends a request; a server processes it and returns a response.',
      durationMin: 20,
      position: 1,
      isPreview: true,
    },
  });

  await prisma.cohort.upsert({
    where: { slug: 'full-stack-foundations-demo' },
    update: {},
    create: {
      courseId: course.id,
      instructorId: instructor.id,
      name: 'Full-Stack Foundations — Demo Cohort',
      slug: 'full-stack-foundations-demo',
      startsAt: new Date('2027-01-15T09:00:00.000Z'),
      endsAt: new Date('2027-03-12T09:00:00.000Z'),
      enrolmentEndsAt: new Date('2027-01-14T18:00:00.000Z'),
      capacity: 30,
      status: 'ENROLLING',
    },
  });

  await prisma.preference.upsert({
    where: { userId: student.id },
    update: {},
    create: { userId: student.id },
  });

  console.info('Seeded fictional CohortFlow accounts and a sample course.', {
    admin: admin.email,
    superAdmin: superAdmin.email,
    instructor: instructor.email,
    student: student.email,
  });
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
