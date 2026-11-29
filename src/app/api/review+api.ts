import { internalServerError, unauthorizedError } from '@/server/api';
import { getAuthenticatedUser } from '@/server/auth';
import { prisma } from '@/server/prisma';
import { z } from 'zod';

const reviewQuerySchema = z.object({
  deckId: z.uuid().optional(),
});

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);

    if (!user) {
      return unauthorizedError();
    }

    const query = reviewQuerySchema.safeParse({
      deckId: new URL(request.url).searchParams.get('deckId') ?? undefined,
    });

    if (!query.success) {
      return Response.json({ error: 'Invalid deck ID' }, { status: 400 });
    }

    const { deckId } = query.data;

    if (deckId) {
      const deck = await prisma.deck.findFirst({
        where: { id: deckId, userId: user.id, deletedAt: null },
        select: { id: true },
      });

      if (!deck) {
        return Response.json({ error: 'Deck not found' }, { status: 404 });
      }
    }

    const cards = await prisma.card.findMany({
      where: {
        deletedAt: null,
        deck: {
          userId: user.id,
          deletedAt: null,
          ...(deckId ? { id: deckId } : {}),
        },
      },
      select: {
        id: true,
        deckId: true,
        frontContent: true,
        backContent: true,
        createdAt: true,
        updatedAt: true,
        deck: { select: { title: true } },
        reviewState: {
          select: {
            interval: true,
            repetition: true,
            easeFactor: true,
            dueDate: true,
            lastReviewedAt: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return Response.json(
      cards.map(({ deck, ...card }) => ({ ...card, deckTitle: deck.title }))
    );
  } catch {
    return internalServerError();
  }
}
