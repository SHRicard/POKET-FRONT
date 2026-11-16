import { useRouter } from 'expo-router';
// PHONE-MIC (hidden): import { useLocalSearchParams } from 'expo-router';
import { AudioLines } from '@/shared/icons';
// PHONE-MIC (hidden): import { useState } from 'react';
import { ActivityIndicator, SectionList, StyleSheet } from 'react-native';

import { getErrorMessage } from '@/shared/api';
import { notify } from '@/shared/lib/confirm';
import { strings } from '@/shared/strings';
import { selectCurrentUser, useAppSelector } from '@/shared/store';
import { Spacing, useTheme } from '@/shared/theme';
import {
  Avatar,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  ScreenHeader,
  SearchField,
  SectionHeader,
  SpotlightIds,
  SpotlightTarget,
} from '@/shared/ui';
import type { Recording } from '@/shared/types/api';

import { useUpdateRecordingMutation } from '../api/recordings-api';
// PHONE-MIC (hidden): import { MicRecorderSheet } from '../components/mic-recorder-sheet';
import { ActiveFiltersBar } from '../components/active-filters-bar';
import { LatestRecordingCard } from '../components/latest-recording-card';
import { QuickActions } from '../components/quick-actions';
import { RecordingRow } from '../components/recording-row';
import { RecordingsWelcome } from '../components/recordings-welcome';
import { UploadsPanel } from '../components/uploads-panel';
import { LIST_END_REACHED_THRESHOLD } from '../constants';
import { useImportAudio } from '../hooks/use-import-audio';
import { useRecordingsList } from '../hooks/use-recordings-list';

/** "Grabaciones" tab: the library grouped by day, with search and import (phone recording is hidden). */
export function RecordingsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const list = useRecordingsList();
  const { importAudio, isPicking } = useImportAudio();
  const [updateRecording] = useUpdateRecordingMutation();
  // PHONE-MIC (hidden): phone-mic recording is not offered today.
  // const [isMicRequested, setMicRequested] = useState(false);
  // // "Grabar con el teléfono" in Ajustes opens this tab with `?record=1`.
  // const { record } = useLocalSearchParams<{ record?: string }>();
  // const isMicOpen = isMicRequested || record === '1';
  // const closeRecorder = () => {
  //   setMicRequested(false);
  //   if (record !== undefined) router.setParams({ record: undefined });
  // };
  const user = useAppSelector(selectCurrentUser);
  const displayName = user?.fullName?.trim() || user?.email || '';
  const firstName = user?.fullName?.trim().split(/\s+/)[0];

  const isLibraryEmpty =
    list.sections.length === 0 && !list.isFiltering && !list.isLoading && !list.error;
  // PHONE-MIC (hidden): const openRecorder = () => setMicRequested(true);

  // The newest recording is featured on top (not while searching or filtering) and left out of the list.
  const latest = list.isFiltering ? undefined : list.sections[0]?.data[0];
  const sections = latest
    ? list.sections
        .map((section) => ({ ...section, data: section.data.filter((item) => item.id !== latest.id) }))
        .filter((section) => section.data.length > 0)
    : list.sections;

  const openRecording = (recording: Recording) =>
    router.push({ pathname: '/recording/[id]', params: { id: recording.id } });

  const toggleFavorite = async (recording: Recording) => {
    const result = await updateRecording({ id: recording.id, is_favorite: !recording.is_favorite });
    if (result.error) notify(strings.errors.actionFailed, getErrorMessage(result.error));
  };

  const renderEmpty = () => {
    if (list.isLoading) return <LoadingState />;
    if (list.error) return <ErrorState message={getErrorMessage(list.error)} onRetry={list.refresh} />;
    if (list.isFiltering) {
      return (
        <EmptyState
          icon={AudioLines}
          title={strings.recordings.emptySearchTitle}
          message={strings.recordings.emptySearchMessage}
          actionLabel={strings.recordings.clearFilters}
          onAction={list.clearFilters}
        />
      );
    }
    return (
      <RecordingsWelcome
        onImport={importAudio}
        isImporting={isPicking}
        onOpenDevice={() => router.navigate('/device')}
      />
    );
  };

  return (
    <Screen>
      <ScreenHeader
        title={strings.recordings.title}
        eyebrow={firstName ? strings.recordings.greeting(firstName) : undefined}
        actions={
          displayName.length > 0 ? (
            <Avatar
              name={displayName}
              accessibilityLabel={strings.recordings.openProfile}
              onPress={() => router.navigate('/settings')}
            />
          ) : undefined
        }>
        <SpotlightTarget id={SpotlightIds.recordingsSearch}>
          <SearchField
            value={list.searchText}
            onChangeText={list.setSearchText}
            placeholder={strings.recordings.searchPlaceholder}
          />
        </SpotlightTarget>
      </ScreenHeader>

      <SectionList
        sections={sections}
        keyExtractor={(recording) => recording.id}
        refreshing={list.isRefreshing}
        onRefresh={list.refresh}
        onEndReached={list.loadMore}
        onEndReachedThreshold={LIST_END_REACHED_THRESHOLD}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={list.sections.length === 0 ? styles.emptyContent : styles.content}
        alwaysBounceVertical={!isLibraryEmpty}
        ListHeaderComponent={
          <>
            <UploadsPanel />
            <ActiveFiltersBar
              searchText={list.searchText}
              favoritesOnly={list.favoritesOnly}
              onClear={list.clearFilters}
            />
            {latest && (
              <SpotlightTarget id={SpotlightIds.recordingsLatest}>
                <LatestRecordingCard key={latest.id} recording={latest} onOpen={openRecording} />
              </SpotlightTarget>
            )}
            {!isLibraryEmpty && (
              <SpotlightTarget
                id={SpotlightIds.recordingsQuickActions}
                style={latest ? undefined : styles.quickActionsAlone}>
                <QuickActions
                  onImport={importAudio}
                  isImporting={isPicking}
                  onOpenDevice={() => router.navigate('/device')}
                  favoritesOnly={list.favoritesOnly}
                  onToggleFavorites={list.toggleFavoritesOnly}
                />
              </SpotlightTarget>
            )}
          </>
        }
        renderSectionHeader={({ section }) => <SectionHeader title={section.title} />}
        renderItem={({ item, index, section }) => (
          <RecordingRow
            recording={item}
            isFirst={index === 0}
            isLast={index === section.data.length - 1}
            onPress={openRecording}
            onToggleFavorite={(recording) => void toggleFavorite(recording)}
          />
        )}
        // Only the whole library being empty shows the empty state (the featured one is not in `sections`).
        ListEmptyComponent={list.sections.length === 0 ? renderEmpty() : undefined}
        ListFooterComponent={
          list.isLoadingMore ? <ActivityIndicator color={theme.accent} style={styles.footer} /> : undefined
        }
      />

      {/* PHONE-MIC (hidden): <MicRecorderSheet visible={isMicOpen} onClose={closeRecorder} /> */}
    </Screen>
  );
}

const styles = StyleSheet.create({
  quickActionsAlone: { paddingTop: Spacing.three },
  content: { paddingBottom: Spacing.six },
  emptyContent: { flexGrow: 1 },
  footer: { padding: Spacing.three },
});
