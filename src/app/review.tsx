import { useDeck } from '@/client/decks';
import { useReviewCards } from '@/client/review';
import { Screen } from '@/components/screens/Screen';
import { ScreenError } from '@/components/screens/ScreenError';
import { ScreenLoading } from '@/components/screens/ScreenLoading';
import { ReviewFlashCard } from '@/components/ui/cards/ReviewFlashCard';
import { Button } from '@/components/ui/common/Button';
import { Modal } from '@/components/ui/common/Modal';
import { Lucide } from '@/components/ui/icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

export default function ReviewScreen() {
  const { deckId } = useLocalSearchParams<{ deckId?: string }>();
  const { deck } = useDeck(deckId ?? '');
  const {
    cards: reviewCards,
    isLoading: isLoadingCards,
    isError: hasCardsError,
    refetch: refetchCards,
  } = useReviewCards(deckId);
  const currentCard = reviewCards[0];
  const reviewTitle =
    currentCard?.deckTitle ??
    (deckId ? (deck?.title ?? 'Deck review') : 'All decks');
  const progress = currentCard ? 1 / reviewCards.length : 0;
  const [revealedCardId, setRevealedCardId] = useState<string>();
  const [isEndSessionModalVisible, setIsEndSessionModalVisible] =
    useState(false);
  const isRevealed = currentCard?.id === revealedCardId;

  function handleEndSession() {
    setIsEndSessionModalVisible(false);
    router.back();
  }

  if (isLoadingCards) {
    return (
      <Screen contentContainerClassName="grow">
        <ScreenLoading message="Loading cards..." />
      </Screen>
    );
  }

  if (hasCardsError) {
    return (
      <Screen contentContainerClassName="grow">
        <ScreenError
          message="Could not load review cards."
          onRetry={() => void refetchCards()}
        />
      </Screen>
    );
  }

  return (
    <Screen contentContainerClassName="flex-1 px-5">
      <View className="flex-1 justify-between gap-6">
        <View className="gap-6">
          <View className="relative min-h-13 flex-row items-center">
            <Button
              variant="ghost"
              size="icon"
              accessibilityLabel="End review session"
              onPress={() => setIsEndSessionModalVisible(true)}
              className="border-primary size-13 items-center justify-center rounded-full border"
            >
              <Lucide name="x" size={24} className="text-foreground" />
            </Button>
            <View className="absolute inset-x-14 items-center">
              <Text
                className="text-foreground text-center text-xl font-semibold"
                numberOfLines={1}
              >
                {reviewTitle}
              </Text>
              <Text className="text-muted mt-1 text-sm">
                {`${currentCard ? 1 : 0} / ${reviewCards.length}`}
              </Text>
            </View>
          </View>

          <View className="bg-primary-soft mx-12 h-1.5 overflow-hidden rounded-full">
            <View
              className="bg-primary h-full rounded-full"
              style={{ width: `${progress * 100}%` }}
            />
          </View>
        </View>

        <View className="flex-1 justify-center py-7">
          {currentCard ? (
            <ReviewFlashCard
              card={currentCard}
              isRevealed={isRevealed}
              onFlip={() =>
                setRevealedCardId((revealedId) =>
                  revealedId === currentCard.id ? undefined : currentCard.id
                )
              }
            />
          ) : (
            <View className="bg-surface min-h-80 flex-1 items-center justify-center rounded-3xl px-6 py-8">
              <Text className="text-foreground text-center text-4xl font-bold">
                No cards due right now
              </Text>
              <Text className="text-muted absolute bottom-7 text-center text-base">
                You're all caught up.
              </Text>
            </View>
          )}
        </View>

        <Button
          variant="accent"
          accessibilityLabel={isRevealed ? 'Answer shown' : 'Show answer'}
          disabled={!currentCard || isRevealed}
          onPress={() => {
            if (currentCard) setRevealedCardId(currentCard.id);
          }}
          className="min-h-[68px] rounded-2xl"
        >
          <Text className="text-on-accent-container text-base font-semibold">
            {isRevealed ? 'Answer shown' : 'Show answer'}
          </Text>
        </Button>
      </View>

      <Modal
        visible={isEndSessionModalVisible}
        onClose={() => setIsEndSessionModalVisible(false)}
        closeAccessibilityLabel="Keep studying"
      >
        <View className="gap-3">
          <View className="bg-primary-soft mb-1 h-1 w-9 self-center rounded-full" />
          <Text className="text-foreground text-xl font-bold">
            End session?
          </Text>
          <Text className="text-muted mb-1 text-base">
            Your progress so far is saved.
          </Text>
          <Button
            variant="accent"
            onPress={handleEndSession}
            className="w-full"
          >
            <Text className="text-on-accent-container text-base font-semibold">
              End session
            </Text>
          </Button>
          <Button
            variant="ghost"
            onPress={() => setIsEndSessionModalVisible(false)}
            className="border-foreground w-full border-2"
          >
            <Text className="text-foreground text-base font-medium">
              Keep studying
            </Text>
          </Button>
        </View>
      </Modal>
    </Screen>
  );
}
