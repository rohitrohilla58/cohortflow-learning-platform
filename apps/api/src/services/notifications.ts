import { prisma } from '../lib/prisma.js';

type Input = { userId: string; type: string; title: string; message: string; href?: string; dedupeKey?: string };

export async function createInAppNotification(input: Input) {
  const data = { ...input };
  const notification = input.dedupeKey
    ? await prisma.notification.upsert({
        where: { userId_dedupeKey: { userId: input.userId, dedupeKey: input.dedupeKey } },
        update: {},
        create: data,
      })
    : await prisma.notification.create({ data });
  if (process.env.NODE_ENV !== 'production') {
    const user = await prisma.user.findUnique({ where: { id: input.userId }, select: { email: true } });
    console.info('[CohortFlow email preview]', { to: user?.email, subject: input.title, message: input.message });
  }
  return notification;
}
