import type { ReviewCard } from '@/types/card';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const SWIPE_FLIP_THRESHOLD = 72;
const SWIPE_RESET_DURATION_MS = 150;
const CARD_ENTER_DURATION_MS = 300;
const CARD_FLIP_DURATION_MS = 300;
const CARD_PERSPECTIVE = 1000;
const SWIPE_TRANSLATION_FACTOR = 0.08;

type ReviewFlashCardProps = {
  card: ReviewCard;
  isRevealed: boolean;
  onFlip: () => void;
};

export function ReviewFlashCard({
  card,
  isRevealed,
  onFlip,
}: ReviewFlashCardProps) {
  const rotation = useSharedValue(isRevealed ? 180 : 0);
  const opacity = useSharedValue(0);
  const swipeDistance = useSharedValue(0);
  const translateX = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: CARD_ENTER_DURATION_MS });
  }, [opacity]);

  useEffect(() => {
    rotation.value = withTiming(isRevealed ? 180 : 0, {
      duration: CARD_FLIP_DURATION_MS,
    });
  }, [isRevealed, rotation]);

  const panGesture = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-15, 15],
    onUpdate: (event) => {
      swipeDistance.value = event.translationX;
      translateX.value = event.translationX * SWIPE_TRANSLATION_FACTOR;
    },
    onFinalize: () => {
      const shouldFlip = Math.abs(swipeDistance.value) >= SWIPE_FLIP_THRESHOLD;
      swipeDistance.value = 0;
      translateX.value = withTiming(0, { duration: SWIPE_RESET_DURATION_MS });
      if (shouldFlip) scheduleOnRN(onFlip);
    },
  });

  const dragStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }],
  }));
  const frontStyle = useAnimatedStyle(() => ({
    backfaceVisibility: 'hidden',
    transform: [
      { perspective: CARD_PERSPECTIVE },
      { rotateY: `${rotation.value}deg` },
    ],
  }));
  const backStyle = useAnimatedStyle(() => ({
    backfaceVisibility: 'hidden',
    transform: [
      { perspective: CARD_PERSPECTIVE },
      { rotateY: `${rotation.value + 180}deg` },
    ],
  }));

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={dragStyle} className="flex-1">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isRevealed
              ? `Show question: ${card.frontContent}`
              : `Show answer for ${card.frontContent}`
          }
          onPress={onFlip}
          className="flex-1"
        >
          <View className="flex-1 overflow-hidden rounded-3xl">
            <Animated.View
              pointerEvents="none"
              style={frontStyle}
              className="bg-primary-soft absolute inset-0 items-center justify-center px-6 py-8"
            >
              <Text className="text-foreground text-center text-4xl font-bold">
                {card.frontContent}
              </Text>
              <Text className="text-muted absolute bottom-7 text-center text-base">
                Tap or swipe to show answer
              </Text>
            </Animated.View>
            <Animated.View
              pointerEvents="none"
              style={backStyle}
              className="bg-primary-soft absolute inset-0 items-center px-6 py-8"
            >
              <View className="absolute inset-x-6 top-0 h-1/2 justify-end">
                <Text className="text-muted text-center text-base">
                  {card.frontContent}
                </Text>
                <View className="bg-border my-4 h-px" />
              </View>
              <View className="absolute inset-0 items-center justify-center px-6">
                <Text className="text-foreground text-center text-4xl font-bold">
                  {card.backContent}
                </Text>
              </View>
              <Text className="text-muted absolute bottom-7 text-center text-base">
                Tap or swipe to show question
              </Text>
            </Animated.View>
          </View>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}
