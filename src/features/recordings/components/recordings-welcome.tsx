import { AudioLines, ChevronRight, FileUp, RadioReceiver, type LucideIcon } from '@/shared/icons';
// PHONE-MIC (hidden): import { Mic } from '@/shared/icons';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { IconSize, Radius, Spacing, useTheme } from '@/shared/theme';
import { ThemedText } from '@/shared/ui';

const HERO_SIZE = 88;
const OPTION_ICON_SIZE = 44;
const PRESSED_OPACITY = 0.75;

interface StartOptionProps {
  icon: LucideIcon;
  title: string;
  hint: string;
  onPress: () => void;
  primary?: boolean;
  loading?: boolean;
}

function StartOption({ icon: Icon, title, hint, onPress, primary = false, loading = false }: StartOptionProps) {
  const theme = useTheme();
  const foreground = primary ? theme.onAccent : theme.text;
  const secondary = primary ? theme.onAccent : theme.textSecondary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${hint}`}
      accessibilityState={{ disabled: loading, busy: loading }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        primary
          ? { backgroundColor: theme.accent }
          : { backgroundColor: theme.background, borderColor: theme.border, borderWidth: StyleSheet.hairlineWidth },
        { opacity: pressed ? PRESSED_OPACITY : 1 },
      ]}>
      <View
        style={[
          styles.optionIcon,
          { backgroundColor: primary ? theme.onAccent : theme.accentSoft },
        ]}>
        {loading ? (
          <ActivityIndicator color={theme.accent} size="small" />
        ) : (
          <Icon color={theme.accent} size={IconSize.medium} />
        )}
      </View>
      <View style={styles.optionText}>
        <ThemedText type="smallBold" style={{ color: foreground }}>
          {title}
        </ThemedText>
        <ThemedText type="caption" style={{ color: secondary }}>
          {hint}
        </ThemedText>
      </View>
      <ChevronRight color={secondary} size={IconSize.medium} />
    </Pressable>
  );
}

interface RecordingsWelcomeProps {
  // PHONE-MIC (hidden): onRecord: () => void;
  onImport: () => void;
  isImporting: boolean;
  onOpenDevice: () => void;
}

/** Empty library: what the app does and the ways to add the first recording. */
export function RecordingsWelcome({ onImport, isImporting, onOpenDevice }: RecordingsWelcomeProps) {
  const theme = useTheme();
  const options = strings.recordings.startOptions;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.hero, { backgroundColor: theme.accentSoft }]}>
          <AudioLines color={theme.accent} size={IconSize.hero} />
        </View>
        <ThemedText type="subtitle" style={styles.centered}>
          {strings.recordings.welcomeTitle}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
          {strings.recordings.welcomeMessage}
        </ThemedText>
      </View>

      <View style={styles.options}>
        {/* PHONE-MIC (hidden):
        <StartOption icon={Mic} title={options.record.title} hint={options.record.hint} onPress={onRecord} primary />
        */}
        <StartOption
          icon={FileUp}
          title={options.import.title}
          hint={options.import.hint}
          onPress={onImport}
          loading={isImporting}
        />
        <StartOption
          icon={RadioReceiver}
          title={options.device.title}
          hint={options.device.hint}
          onPress={onOpenDevice}
          primary
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', gap: Spacing.four, padding: Spacing.three },
  header: { alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three },
  hero: {
    width: HERO_SIZE,
    height: HERO_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  centered: { textAlign: 'center' },
  options: { gap: Spacing.two },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.large,
  },
  optionIcon: {
    width: OPTION_ICON_SIZE,
    height: OPTION_ICON_SIZE,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: { flex: 1, gap: Spacing.half },
});
