export type Card = {
  id: string;
  deckId: string;
  frontContent: string;
  backContent: string;
  createdAt: string;
  updatedAt: string;
};

export type ReviewCard = Card & {
  deckTitle: string;
  reviewState: {
    interval: number;
    repetition: number;
    easeFactor: number;
    dueDate: string;
    lastReviewedAt: string | null;
  } | null;
};
