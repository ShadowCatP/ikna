import { apiFetch } from '@/client/api';
import { adjustDeckDueCardCount } from '@/client/decks';
import { isOnline$ } from '@/lib/network';
import type { CardReviewState, ReviewCard } from '@/types/card';
import type { ReviewQuality } from '@/utils/sm2';
import { observable, Observable, syncState } from '@legendapp/state';
import { useValue } from '@legendapp/state/react';
import { syncedCrud } from '@legendapp/state/sync-plugins/crud';
import { useEffect, useState } from 'react';

const REVIEW_QUEUE_REFRESH_MS = 60_000;

type ReviewCardsMap = Record<string, ReviewCard>;
type ReviewSubmission = {
  cardId: string;
  rating: ReviewQuality;
  reviewState: CardReviewState;
};

let reviewCardsObservable: Observable<ReviewCardsMap> | null = null;

export function reviewCards$() {
  if (reviewCardsObservable) return reviewCardsObservable;

  const cards$ = observable<ReviewCardsMap>(
    syncedCrud({
      as: 'object',
      initial: {},
      mode: 'set',
      persist: {
        name: 'review-cards',
        retrySync: true,
      },
      waitFor: isOnline$,
      list: async () => apiFetch<ReviewCard[]>('/api/review'),
    })
  );

  reviewCardsObservable = cards$;
  return reviewCardsObservable;
}

export async function submitCardReview({
  cardId,
  rating,
}: {
  cardId: string;
  rating: ReviewQuality;
}): Promise<ReviewSubmission> {
  const review = await apiFetch<ReviewSubmission>('/api/review', {
    method: 'POST',
    body: { cardId, rating },
  });

  const card$ = reviewCards$()[cardId];
  const card = card$.peek();

  if (card) {
    const wasDue =
      !card.reviewState ||
      new Date(card.reviewState.dueDate).getTime() <= Date.now();

    card$.reviewState.set(review.reviewState);
    if (wasDue) adjustDeckDueCardCount(card.deckId, -1);
  }

  return review;
}

export function useReviewCards(deckId?: string) {
  const cards$ = reviewCards$();
  const allCards = useValue(() => Object.values(cards$.get()));
  const cardsSync = useValue(() => syncState(cards$).get());
  const isOnline = useValue(() => isOnline$.get());
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const intervalId = setInterval(
      () => setNow(Date.now()),
      REVIEW_QUEUE_REFRESH_MS
    );
    return () => clearInterval(intervalId);
  }, []);

  const cards = allCards.filter(
    (card) =>
      (!deckId || card.deckId === deckId) &&
      (!card.reviewState || new Date(card.reviewState.dueDate).getTime() <= now)
  );
  const hasCachedCards = allCards.some(
    (card) => !deckId || card.deckId === deckId
  );
  const isError =
    !hasCachedCards &&
    (Boolean(cardsSync.error) ||
      (!isOnline && cardsSync.isPersistLoaded && !cardsSync.isLoaded));
  const isLoading = Boolean(
    !hasCachedCards &&
    !isError &&
    (!cardsSync.isPersistLoaded || (isOnline && !cardsSync.isLoaded))
  );

  return {
    cards,
    isLoading,
    isError,
    error: cardsSync.error,
    refetch: () => {
      void syncState(cards$).sync();
    },
  };
}
