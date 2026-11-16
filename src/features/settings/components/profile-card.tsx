import { StyleSheet, View } from 'react-native';

import { getInitials } from '@/shared/lib/initials';
import { strings } from '@/shared/strings';
import { Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

const AVATAR_SIZE = 56;

interface ProfileCardProps {
  fullName?: string;
  email?: string;
}

/** Signed-in user: initials, name and email. */
export function ProfileCard({ fullName, email }: ProfileCardProps) {
  const theme = useTheme();
  const name = fullName?.trim() || email || strings.common.unknownValue;

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <View style={[styles.avatar, { backgroundColor: theme.accent }]}>
        <ThemedText type="heading" style={{ color: theme.onAccent }}>
          {getInitials(name)}
        </ThemedText>
      </View>
      <View style={styles.texts}>
        <ThemedText type="heading" numberOfLines={1}>
          {name}
        </ThemedText>
        {email && fullName?.trim() ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {email}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.large,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: Spacing.half },
});
