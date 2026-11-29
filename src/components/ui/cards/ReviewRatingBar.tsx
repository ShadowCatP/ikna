import { Button } from '@/components/ui/common/Button';
import type { ReviewCard } from '@/types/card';
import { cn } from '@/utils/cn';
import { formatReviewInterval } from '@/utils/date';
import {
  calculateSm2Review,
  DEFAULT_SM2_STATE,
  ReviewQuality,
} from '@/utils/sm2';
import { Text, View } from 'react-native';

const REVIEW_RATINGS = [
  { label: 'Again', rating: ReviewQuality.Again },
  { label: 'Hard', rating: ReviewQuality.Hard },
  { label: 'Good', rating: ReviewQuality.Good },
  { label: 'Easy', rating: ReviewQuality.Easy },
] as const;

type ReviewRatingBarProps = {
  card: ReviewCard;
  disabled?: boolean;
  onRate: (rating: ReviewQuality) => void;
};

export function ReviewRatingBar({
  card,
  disabled = false,
  onRate,
}: ReviewRatingBarProps) {
  const state = card.reviewState ?? DEFAULT_SM2_STATE;

  return (
    <View className="flex-row gap-2">
      {REVIEW_RATINGS.map(({ label, rating }) => {
        const interval = calculateSm2Review(state, rating).interval;
        const isAgain = rating === ReviewQuality.Again;

        return (
          <Button
            key={rating}
            variant={isAgain ? 'destructiveSurface' : 'surface'}
            disabled={disabled}
            onPress={() => onRate(rating)}
            accessibilityLabel={`${label}, review again in ${formatReviewInterval(interval)}`}
            className="min-w-0 flex-1 flex-col px-1"
          >
            <Text
              className={cn(
                'text-sm font-semibold',
                isAgain ? 'text-danger' : 'text-foreground'
              )}
            >
              {label}
            </Text>
            <Text className={'text-muted text-xs'}>
              {formatReviewInterval(interval)}
            </Text>
          </Button>
        );
      })}
    </View>
  );
}
