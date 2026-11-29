import { apiFetch } from '@/client/api';
import { isOnline$ } from '@/lib/network';
import type { ReviewCard } from '@/types/card';
import { observable, Observable, syncState } from '@legendapp/state';
import { useValue } from '@legendapp/state/react';
import { syncedCrud } from '@legendapp/state/sync-plugins/crud';
import { useEffect, useState } from 'react';

const REVIEW_QUEUE_REFRESH_MS = 60_000;

type ReviewCardsMap = Record<string, ReviewCard>;

const reviewCardsObservables = new Map<string, Observable<ReviewCardsMap>>();

export function reviewCards$(userId: string) {
  const existing = reviewCardsObservables.get(userId);
  if (existing) return existing;

  const cards$ = observable<ReviewCardsMap>(
    syncedCrud({
      as: 'object',
      initial: {},
      mode: 'set',
      persist: {
        name: `review-cards:${userId}`,
        retrySync: true,
      },
      waitFor: isOnline$,
      list: async () => apiFetch<ReviewCard[]>('/api/review'),
    })
  );

  reviewCardsObservables.set(userId, cards$);
  return cards$;
}

export function useReviewCards(deckId?: string, userId?: string) {
  const cards$ = userId ? reviewCards$(userId) : undefined;
  const allCards = useValue(() => Object.values(cards$?.get() ?? {}));
  const cardsSync = useValue(() =>
    cards$ ? syncState(cards$).get() : undefined
  );
  const isOnline = useValue(() => isOnline$.get());
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const updateNow = () => setNow(Date.now());
    updateNow();

    const intervalId = setInterval(updateNow, REVIEW_QUEUE_REFRESH_MS);
    return () => clearInterval(intervalId);
  }, []);

  const cards = allCards.filter(
    (card) =>
      now !== null &&
      (!deckId || card.deckId === deckId) &&
      (!card.reviewState || new Date(card.reviewState.dueDate).getTime() <= now)
  );
  const hasCachedCards = allCards.some(
    (card) => !deckId || card.deckId === deckId
  );
  const hasOfflineCacheMiss =
    !isOnline &&
    !hasCachedCards &&
    cardsSync?.isPersistLoaded === true &&
    cardsSync.isLoaded === false;
  const hasSyncError = Boolean(cardsSync?.error) && !hasCachedCards;
  const isLoading =
    now === null ||
    (!hasCachedCards &&
      !hasSyncError &&
      !hasOfflineCacheMiss &&
      (cardsSync?.isPersistLoaded === false ||
        (isOnline && cardsSync?.isLoaded === false)));

  return {
    cards,
    isLoading,
    isError: !userId || hasSyncError || hasOfflineCacheMiss,
    error: cardsSync?.error,
    refetch: () => {
      if (cards$) void syncState(cards$).sync();
    },
  };
}
