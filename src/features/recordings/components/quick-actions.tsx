import { FileUp, RadioReceiver, Star, type LucideIcon } from '@/shared/icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { IconSize, MinTouchSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

interface QuickActionsProps {
  onImport: () => void;
  isImporting: boolean;
  onOpenDevice: () => void;
  favoritesOnly: boolean;
  onToggleFavorites: () => void;
}

interface QuickActionProps {
  icon: LucideIcon;
  label: string;
  accessibilityLabel: string;
  color: string;
  softColor: string;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

const ICON_TILE_SIZE = 32;

function QuickAction({ icon: Icon, label, accessibilityLabel, color, softColor, selected = false, disabled = false, onPress }: QuickActionProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        {
          backgroundColor: pressed || selected ? theme.backgroundSelected : theme.backgroundElement,
          borderColor: selected ? color : 'transparent',
          opacity: disabled ? 0.5 : 1,
        },
      ]}>
      <View style={[styles.iconTile, { backgroundColor: softColor }]}>
        <Icon color={color} size={IconSize.small} fill={selected ? color : 'transparent'} />
      </View>
      <ThemedText type="caption" style={styles.label} numberOfLines={1}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** Import, device and favorites shortcuts under the latest recording. */
export function QuickActions({ onImport, isImporting, onOpenDevice, favoritesOnly, onToggleFavorites }: QuickActionsProps) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <QuickAction
        icon={FileUp}
        label={strings.recordings.quickImport}
        accessibilityLabel={strings.recordings.importAction}
        color={theme.accent}
        softColor={theme.accentSoft}
        disabled={isImporting}
        onPress={onImport}
      />
      <QuickAction
        icon={RadioReceiver}
        label={strings.recordings.quickDevice}
        accessibilityLabel={strings.recordings.openDevice}
        color={theme.success}
        softColor={theme.successSoft}
        onPress={onOpenDevice}
      />
      <QuickAction
        icon={Star}
        label={strings.recordings.favoritesFilter}
        accessibilityLabel={favoritesOnly ? strings.recordings.showAllRecordings : strings.recordings.showFavoritesOnly}
        color={theme.warning}
        softColor={theme.warningSoft}
        selected={favoritesOnly}
        onPress={onToggleFavorites}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingBottom: Spacing.one },
  action: {
    flex: 1,
    minHeight: MinTouchSize,
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.two,
    borderRadius: Radius.medium,
    borderWidth: 1,
  },
  iconTile: {
    width: ICON_TILE_SIZE,
    height: ICON_TILE_SIZE,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontWeight: 600 },
});
