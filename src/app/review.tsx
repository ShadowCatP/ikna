import { useDeck } from '@/client/decks';
import { Screen } from '@/components/screens/Screen';
import { Button } from '@/components/ui/common/Button';
import { Modal } from '@/components/ui/common/Modal';
import { Lucide } from '@/components/ui/icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

export default function ReviewScreen() {
  const { deckId } = useLocalSearchParams<{ deckId?: string }>();
  const { deck } = useDeck(deckId ?? '');
  const reviewTitle = deckId ? (deck?.title ?? 'Deck review') : 'All decks';
  const [isEndSessionModalVisible, setIsEndSessionModalVisible] =
    useState(false);

  function handleEndSession() {
    setIsEndSessionModalVisible(false);
    router.back();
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
              <Text className="text-muted mt-1 text-sm">7 / 12</Text>
            </View>
          </View>

          <View className="bg-primary-soft mx-12 h-1.5 overflow-hidden rounded-full">
            <View className="bg-primary h-full w-[58%] rounded-full" />
          </View>
        </View>

        <View className="flex-1 justify-center py-7">
          <View className="bg-surface min-h-80 flex-1 items-center justify-center rounded-3xl px-6 py-8">
            <Text className="text-foreground text-center text-4xl font-bold">
              el perro
            </Text>
            <Text className="text-muted absolute bottom-7 text-center text-base">
              Tap or swipe to show answer
            </Text>
          </View>
        </View>

        <Button
          variant="accent"
          accessibilityLabel="Show answer"
          className="min-h-[68px] rounded-2xl"
        >
          <Text className="text-on-accent-container text-base font-semibold">
            Show answer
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
