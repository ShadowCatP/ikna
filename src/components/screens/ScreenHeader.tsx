import { Lucide } from '@/components/ui/icons';
import { cn } from '@/utils/cn';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

type ScreenHeaderProps = {
  children: ReactNode;
  className?: string;
  onBack?: () => void;
};

export function ScreenHeader({
  children,
  className,
  onBack,
}: ScreenHeaderProps) {
  return (
    <View className={cn('mb-7 flex-row items-center gap-3', className)}>
      {onBack && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={onBack}
          className="bg-surface dark:border-field-border size-12 items-center justify-center rounded-full dark:border"
        >
          <Lucide name="chevron-left" size={24} className="text-foreground" />
        </Pressable>
      )}
      {children}
    </View>
  );
}
