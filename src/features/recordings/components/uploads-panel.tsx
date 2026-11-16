import { RotateCw, X } from '@/shared/icons';
import { StyleSheet, View } from 'react-native';

import { formatPercent } from '@/shared/lib/format';
import { useAppSelector } from '@/shared/store';
import { strings } from '@/shared/strings';
import { IconSize, Spacing } from '@/shared/theme';
import { Card, IconButton, ProgressBar, ThemedText } from '@/shared/ui';

import { dismissUploadJob, retryUploadJob } from '../upload/upload-jobs';
import { selectUploadJobs, type UploadJob } from '../upload/uploads-slice';

function describeJob(job: UploadJob): string {
  if (job.phase === 'failed') return job.errorMessage ?? strings.uploads.failed;
  if (job.attempt > 1 && job.progress === 0) return strings.uploads.retrying(job.attempt);
  if (job.phase === 'hashing') return strings.uploads.hashing;
  if (job.phase === 'finishing') return strings.uploads.finishing;
  return strings.uploads.uploading(formatPercent(job.progress));
}

function UploadJobRow({ job }: { job: UploadJob }) {
  const isFailed = job.phase === 'failed';
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {job.title}
        </ThemedText>
        <ThemedText
          type="caption"
          themeColor={isFailed ? 'danger' : 'textSecondary'}
          accessibilityLiveRegion="polite">
          {describeJob(job)}
        </ThemedText>
        {!isFailed && <ProgressBar progress={job.progress} accessibilityLabel={job.title} />}
      </View>
      {isFailed && (
        <>
          <IconButton
            icon={RotateCw}
            size={IconSize.medium}
            color="accent"
            accessibilityLabel={`${strings.uploads.retry}: ${job.title}`}
            onPress={() => void retryUploadJob(job.id)}
          />
          <IconButton
            icon={X}
            size={IconSize.medium}
            color="textSecondary"
            accessibilityLabel={`${strings.uploads.dismiss}: ${job.title}`}
            onPress={() => void dismissUploadJob(job.id)}
          />
        </>
      )}
    </View>
  );
}

/** In-flight and failed uploads (import and phone-mic recordings), shown above the library. */
export function UploadsPanel() {
  const jobs = useAppSelector(selectUploadJobs);
  if (jobs.length === 0) return null;

  return (
    <Card style={styles.card}>
      <ThemedText type="caption" themeColor="textSecondary">
        {strings.uploads.sectionTitle}
      </ThemedText>
      {jobs.map((job) => (
        <UploadJobRow key={job.id} job={job} />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: Spacing.three, marginBottom: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  texts: { flex: 1, gap: Spacing.one },
});
