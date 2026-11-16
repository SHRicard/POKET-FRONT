import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useState } from 'react';

import { formatDateTime } from '@/shared/lib/format';
import { reportError } from '@/shared/lib/report-error';
import { strings } from '@/shared/strings';

import { MIC_STATE_POLL_INTERVAL_MS } from '../constants';
import { mimeForAudioFile } from '../model/audio-file';
import { startUploadJob } from '../upload/upload-jobs';
import { deleteLocalFile } from '../upload/upload-recording';

export type MicPhase = 'idle' | 'recording' | 'paused' | 'saving';

const MS_PER_SECOND = 1000;

async function releaseRecordingMode(): Promise<void> {
  try {
    await setAudioModeAsync({ allowsRecording: false });
  } catch (error) {
    reportError('mic.audio-mode', error);
  }
}

/**
 * Records with the phone microphone (`expo-audio`) and hands the file to the upload flow.
 * `onFinished` is called once the recording has been queued for upload or discarded.
 */
export function useMicRecorder(onFinished: () => void) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder, MIC_STATE_POLL_INTERVAL_MS);
  const [phase, setPhase] = useState<MicPhase>('idle');
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fail = (scope: string, error: unknown) => {
    reportError(scope, error);
    setErrorMessage(strings.mic.failed);
    setPhase('idle');
  };

  const start = async () => {
    setErrorMessage(null);
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setErrorMessage(strings.mic.permissionDenied);
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setStartedAt(new Date().toISOString());
      setPhase('recording');
    } catch (error) {
      fail('mic.start', error);
    }
  };

  const pause = () => {
    recorder.pause();
    setPhase('paused');
  };

  const resume = () => {
    recorder.record();
    setPhase('recording');
  };

  /** Stops the recorder and returns the URI of the recorded file. */
  const finishRecording = async (): Promise<string | null> => {
    await recorder.stop();
    await releaseRecordingMode();
    return recorder.uri;
  };

  const stopAndUpload = async () => {
    setPhase('saving');
    try {
      const uri = await finishRecording();
      if (!uri) throw new Error('The recorder did not produce a file');
      const recordedAt = startedAt ?? new Date().toISOString();
      const title = strings.mic.defaultTitle(formatDateTime(recordedAt));
      void startUploadJob(title, {
        localUri: uri,
        title,
        recordedAt,
        deviceKind: 'phone_mic',
        mime: mimeForAudioFile(uri),
      });
      setPhase('idle');
      onFinished();
    } catch (error) {
      fail('mic.stop', error);
    }
  };

  const discard = async () => {
    try {
      if (phase === 'recording' || phase === 'paused') {
        const uri = await finishRecording();
        if (uri) await deleteLocalFile(uri);
      }
    } catch (error) {
      reportError('mic.discard', error);
    }
    setPhase('idle');
    setErrorMessage(null);
    onFinished();
  };

  return {
    phase,
    elapsedSeconds: phase === 'idle' ? 0 : recorderState.durationMillis / MS_PER_SECOND,
    errorMessage,
    start: () => void start(),
    pause,
    resume,
    stopAndUpload: () => void stopAndUpload(),
    discard: () => void discard(),
  };
}
