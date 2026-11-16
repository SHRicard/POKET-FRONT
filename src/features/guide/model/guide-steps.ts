import type { Href } from 'expo-router';

import { strings } from '@/shared/strings';
// The ids module alone: the ui barrel pulls in native modules (kept out of unit tests).
import { SpotlightIds, tabSpotlightId } from '@/shared/ui/spotlight-ids';

export type GuideStepKey =
  | 'recordingsTab'
  | 'search'
  | 'latest'
  | 'quickActions'
  | 'syncButton'
  | 'tasksTab'
  | 'taskFilters'
  | 'addTask'
  | 'askTab'
  | 'askComposer'
  | 'askHistory'
  | 'settingsTab'
  | 'device'
  | 'calendar'
  | 'templates'
  | 'integrations'
  | 'aiConnections'
  | 'help';

export interface GuideStep {
  key: GuideStepKey;
  /** Tab the guide opens before pointing at the element. */
  route: Href;
  /** Spotlight target id; a step whose element is not on screen (e.g. no linked device) is skipped. */
  target: string;
  title: string;
  body: string;
}

const STEP_TARGETS: readonly { key: GuideStepKey; route: Href; target: string }[] = [
  { key: 'recordingsTab', route: '/', target: tabSpotlightId('index') },
  { key: 'search', route: '/', target: SpotlightIds.recordingsSearch },
  { key: 'latest', route: '/', target: SpotlightIds.recordingsLatest },
  { key: 'quickActions', route: '/', target: SpotlightIds.recordingsQuickActions },
  { key: 'syncButton', route: '/', target: SpotlightIds.deviceSyncButton },
  { key: 'tasksTab', route: '/tasks', target: tabSpotlightId('tasks') },
  { key: 'taskFilters', route: '/tasks', target: SpotlightIds.tasksFilters },
  { key: 'addTask', route: '/tasks', target: SpotlightIds.tasksAdd },
  { key: 'askTab', route: '/ask', target: tabSpotlightId('ask') },
  { key: 'askComposer', route: '/ask', target: SpotlightIds.askComposer },
  { key: 'askHistory', route: '/ask', target: SpotlightIds.askHistory },
  { key: 'settingsTab', route: '/settings', target: tabSpotlightId('settings') },
  { key: 'device', route: '/settings', target: SpotlightIds.settingsDevice },
  { key: 'templates', route: '/settings', target: SpotlightIds.settingsTemplates },
  { key: 'calendar', route: '/settings', target: SpotlightIds.settingsCalendar },
  { key: 'integrations', route: '/settings', target: SpotlightIds.settingsIntegrations },
  { key: 'aiConnections', route: '/settings', target: SpotlightIds.settingsAiConnections },
  { key: 'help', route: '/settings', target: SpotlightIds.settingsHelp },
];

/** What the guide reads aloud for a step (scripts/generate-guide-voice.mjs reads the same). */
export const guideStepSpeech = (step: Pick<GuideStep, 'title' | 'body'>) => `${step.title}. ${step.body}`;

/** The guide, tab by tab. A function so the copy follows the current app language. */
export const getGuideSteps = (): readonly GuideStep[] =>
  STEP_TARGETS.map((step) => ({ ...step, ...strings.guide.steps[step.key] }));
