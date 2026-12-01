export type Card = {
  id: string;
  deckId: string;
  frontContent: string;
  backContent: string;
  createdAt: string;
  updatedAt: string;
};

export type CardReviewState = {
  interval: number;
  repetition: number;
  easeFactor: number;
  dueDate: string;
  lastReviewedAt: string | null;
};

export type ReviewCard = Card & {
  deckTitle: string;
  reviewState: CardReviewState | null;
};
