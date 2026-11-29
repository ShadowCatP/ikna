import { internalServerError, unauthorizedError } from '@/server/api';
import { getAuthenticatedUser } from '@/server/auth';
import { prisma } from '@/server/prisma';
import {
  calculateSm2Review,
  DEFAULT_SM2_STATE,
  ReviewQuality,
} from '@/utils/sm2';
import { z } from 'zod';

const reviewQuerySchema = z.object({
  deckId: z.uuid().optional(),
});

const createReviewSchema = z.object({
  cardId: z.uuid(),
  rating: z.union([
    z.literal(ReviewQuality.Again),
    z.literal(ReviewQuality.Hard),
    z.literal(ReviewQuality.Good),
    z.literal(ReviewQuality.Easy),
  ]),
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

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);

    if (!user) {
      return unauthorizedError();
    }

    const result = createReviewSchema.safeParse(await request.json());

    if (!result.success) {
      return Response.json(
        { error: result.error.issues[0]?.message ?? 'Invalid review data' },
        { status: 400 }
      );
    }

    const review = await prisma.$transaction(async (transaction) => {
      const card = await transaction.card.findFirst({
        where: {
          id: result.data.cardId,
          deletedAt: null,
          deck: { userId: user.id, deletedAt: null },
        },
        select: {
          id: true,
          reviewState: {
            select: { interval: true, repetition: true, easeFactor: true },
          },
        },
      });

      if (!card) return null;

      const reviewedAt = new Date();
      const nextState = calculateSm2Review(
        card.reviewState ?? DEFAULT_SM2_STATE,
        result.data.rating,
        reviewedAt
      );

      const reviewState = await transaction.cardReviewState.upsert({
        where: { cardId: card.id },
        create: {
          cardId: card.id,
          userId: user.id,
          interval: nextState.interval,
          repetition: nextState.repetition,
          easeFactor: nextState.easeFactor,
          dueDate: nextState.dueDate,
          lastReviewedAt: nextState.lastReviewedAt,
        },
        update: {
          userId: user.id,
          interval: nextState.interval,
          repetition: nextState.repetition,
          easeFactor: nextState.easeFactor,
          dueDate: nextState.dueDate,
          lastReviewedAt: nextState.lastReviewedAt,
        },
        select: {
          interval: true,
          repetition: true,
          easeFactor: true,
          dueDate: true,
          lastReviewedAt: true,
        },
      });

      await transaction.reviewLog.create({
        data: {
          userId: user.id,
          cardId: card.id,
          rating: result.data.rating,
          reviewedAt,
        },
      });

      return { cardId: card.id, rating: result.data.rating, reviewState };
    });

    if (!review) {
      return Response.json({ error: 'Card not found' }, { status: 404 });
    }

    return Response.json(review);
  } catch {
    return internalServerError();
  }
}
