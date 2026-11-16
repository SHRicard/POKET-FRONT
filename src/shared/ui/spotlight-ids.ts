/** Ids of the elements the app's guided walkthrough points at (tabs use `tab:<route name>`). */
export const SpotlightIds = {
  recordingsSearch: 'recordings.search',
  recordingsLatest: 'recordings.latest',
  recordingsQuickActions: 'recordings.quick-actions',
  deviceSyncButton: 'device.sync-button',
  tasksFilters: 'tasks.filters',
  tasksAdd: 'tasks.add',
  askComposer: 'ask.composer',
  askHistory: 'ask.history',
  settingsDevice: 'settings.device',
  settingsCalendar: 'settings.calendar',
  settingsTemplates: 'settings.templates',
  settingsIntegrations: 'settings.integrations',
  settingsAiConnections: 'settings.ai-connections',
  settingsHelp: 'settings.help',
} as const;

export const tabSpotlightId = (routeName: string) => `tab:${routeName}`;
