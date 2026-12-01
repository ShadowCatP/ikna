import { Screen } from '@/components/screens/Screen';
import { Button } from '@/components/ui/common/Button';
import { formatElapsedTime, formatNextReviewDate } from '@/utils/date';
import { Image, Text, View } from 'react-native';

type ReviewSessionCompleteProps = {
  reviewedCardCount: number;
  durationMs: number;
  nextReviewAt: string | null;
  completedAt: number;
  onBackToHome: () => void;
};

function SessionStat({ value, label }: { value: string; label: string }) {
  return (
    <View className="bg-surface min-h-24 flex-1 justify-center gap-1 rounded-lg px-4 py-3">
      <Text className="text-foreground text-2xl font-bold">{value}</Text>
      <Text className="text-muted text-sm">{label}</Text>
    </View>
  );
}

export function ReviewSessionComplete({
  reviewedCardCount,
  durationMs,
  nextReviewAt,
  completedAt,
  onBackToHome,
}: ReviewSessionCompleteProps) {
  return (
    <Screen contentContainerClassName="flex-1 px-5">
      <View className="flex-1 justify-between gap-8">
        <View className="flex-1 justify-center gap-8 pb-24">
          <View className="items-center gap-5">
            <View className="bg-primary-soft size-72 items-center justify-center rounded-full">
              <Image
                source={require('@/assets/images/ikna-excited.png')}
                className="size-64"
                resizeMode="contain"
                accessible={false}
              />
            </View>
            <View className="items-center gap-1">
              <Text className="text-foreground text-center text-3xl font-bold">
                Session complete
              </Text>
            </View>
          </View>

          <View className="flex-row gap-3">
            <SessionStat
              value={String(reviewedCardCount)}
              label="cards reviewed"
            />
            <SessionStat
              value={formatElapsedTime(durationMs)}
              label="time spent"
            />
          </View>

          {nextReviewAt ? (
            <Text className="text-muted text-center text-base">
              Next review: {formatNextReviewDate(nextReviewAt, completedAt)}
            </Text>
          ) : null}
        </View>

        <Button variant="accent" onPress={onBackToHome} className="w-full">
          <Text className="text-on-accent-container text-base font-semibold">
            Back to Home
          </Text>
        </Button>
      </View>
    </Screen>
  );
}
