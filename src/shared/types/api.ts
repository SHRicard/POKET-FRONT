/**
 * Types shared with the backend. Mirrors `USETEAM-POKET-BACK/docs/api-contract.md`.
 * Domain payloads are snake_case; the pre-existing auth endpoints are camelCase.
 */

export interface Page<T> {
  items: T[];
  next_cursor: string | null;
}

// ---- Auth (camelCase) -------------------------------------------------------------------------

export interface AuthUser {
  id: string;
  email: string;
  fullName?: string;
  role?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

/** `POST /auth/google`: the Google ID token obtained on the device. */
export interface GoogleLoginRequest {
  idToken: string;
}

export interface RegisterRequest extends LoginRequest {
  fullName: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse extends AuthTokens {
  user: AuthUser;
}

// ---- Settings ---------------------------------------------------------------------------------

/** Languages the user can pick (app UI and AI output). Mirrors the backend `USER_LANGUAGES`. */
export type UserLanguage = 'es' | 'en';

export interface Settings {
  /** Profile language: app UI and everything the AI generates. */
  language: string;
  /** False until the user picks a language; the app then shows a mandatory picker. */
  language_confirmed: boolean;
  transcription_language: string;
  summary_language: string;
  default_template_id: string;
  auto_upload: boolean;
  privacy_mode: boolean;
  /**
   * After a confirmed upload: true deletes the file from the device, false keeps a copy there.
   * Null until the user answers the one-time question shown before the first sync.
   */
  delete_after_sync: boolean | null;
  /** Profile flag: true once the app tour was finished or skipped ("No, gracias"). Default false. */
  tour_completed: boolean;
}

/** Fields `PATCH /settings` accepts (the language has its own endpoint). */
export type SettingsPatch = Partial<Omit<Settings, 'language' | 'language_confirmed'>>;

export interface AppDefaults {
  max_upload_file_size_mb: number;
  allowed_audio_extensions: string[];
}

// ---- AI connections (OAuth + MCP for external assistants) ------------------------------------

/** An external assistant (Claude, ChatGPT...) the user allowed to read their library. */
export interface AiConnection {
  id: string;
  client_name: string;
  scope: string;
  created_at: string;
  last_used_at: string | null;
}

/** `GET /ai-connections`. */
export interface AiConnectionsOverview {
  /** URL to paste in the assistant as a custom MCP connector. */
  mcp_url: string;
  items: AiConnection[];
}

/** `POST /ai-connections/requests/lookup`: who is asking with the code shown in the browser. */
export interface AiConnectionRequest {
  user_code: string;
  client_name: string;
  scope: string;
  expires_at: string;
}

// ---- Devices ----------------------------------------------------------------------------------

export type DeviceKind = 'pocket' | 'generic_ble' | 'usb' | 'phone_mic' | 'import';

export interface Device {
  id: string;
  kind: DeviceKind;
  name: string;
  model?: string;
  hardware_id: string;
  firmware_version?: string;
  last_seen_at?: string;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface LinkDeviceRequest {
  kind: DeviceKind;
  name: string;
  model?: string;
  hardware_id: string;
  firmware_version?: string;
}

export interface UpdateDeviceRequest {
  id: string;
  name?: string;
  firmware_version?: string;
  settings?: Record<string, unknown>;
}

export interface DeviceUploadedPaths {
  paths: string[];
}

// ---- Recordings -------------------------------------------------------------------------------

type UploadStatus = 'pending' | 'uploading' | 'uploaded' | 'failed';
export type StepStatus = 'none' | 'queued' | 'processing' | 'completed' | 'failed';
type PipelineStep = 'upload' | 'transcription' | 'summarization';

interface RecordingError {
  step: PipelineStep;
  code: string;
  message: string;
}

/** Meeting of the phone calendar the recording was made in (dates in ISO-8601). */
export interface RecordingCalendarEvent {
  title: string;
  starts_at: string;
  ends_at: string;
  location: string | null;
  attendees: string[];
  notes: string | null;
}

export interface Recording {
  id: string;
  title: string;
  title_edited_by_user: boolean;
  recorded_at: string;
  duration_sec: number | null;
  source: { device_id?: string; device_kind: DeviceKind; device_path?: string };
  audio: { mime?: string; size_bytes?: number; sha256?: string };
  upload_status: UploadStatus;
  transcription_status: StepStatus;
  summarization_status: StepStatus;
  error?: RecordingError;
  /** Missing on recordings created before the calendar integration. */
  calendar_event?: RecordingCalendarEvent | null;
  tags: string[];
  is_favorite: boolean;
  language?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
}

export interface RecordingsFilter {
  q?: string;
  favorite?: boolean;
  tag?: string;
}

export interface CreateRecordingRequest {
  title?: string;
  recorded_at: string;
  device_id?: string;
  device_kind: DeviceKind;
  device_path?: string;
  mime: string;
  size_bytes: number;
  sha256?: string;
  calendar_event?: RecordingCalendarEvent;
}

export interface UploadTarget {
  url: string;
  method: 'PUT';
  headers: Record<string, string>;
}

export interface CreateRecordingResponse {
  recording: Recording;
  upload: UploadTarget | null;
  already_exists: boolean;
}

export interface RecordingEnvelope {
  recording: Recording;
}

export interface RecordingDetail {
  recording: Recording;
  summary: Summary | null;
  action_items_count: number;
}

export interface RecordingStatus {
  upload_status: UploadStatus;
  transcription_status: StepStatus;
  summarization_status: StepStatus;
  error?: RecordingError;
}

export interface UpdateRecordingRequest {
  id: string;
  title?: string;
  is_favorite?: boolean;
  tags?: string[];
  language?: string;
  /** Links a calendar event; `null` unlinks it. */
  calendar_event?: RecordingCalendarEvent | null;
}

export interface AudioUrl {
  url: string;
}

// ---- Transcription ----------------------------------------------------------------------------

export interface TranscriptSegment {
  id: string;
  speaker_label: string;
  speaker_name?: string;
  start_time: number;
  end_time: number;
  text: string;
}

export interface Transcript {
  recording_id: string;
  version: number;
  language: string;
  provider: string;
  segments: TranscriptSegment[];
}

export interface RetranscribeRequest {
  id: string;
  language?: string;
}

export interface RenameSpeakerRequest {
  recording_id: string;
  speaker_label: string;
  name: string;
}

export interface TranscriptEditRequest {
  recording_id: string;
  base_version: number;
  edits: { segment_id: string; text: string }[];
}

// ---- Summaries and templates ------------------------------------------------------------------

export interface Summary {
  id: string;
  recording_id: string;
  template_id: string;
  version: number;
  title: string;
  markdown: string;
  key_points: string[];
  model: string;
  language: string;
  created_at: string;
}

export interface CreateSummaryRequest {
  id: string;
  template_id?: string;
  language?: string;
}

export interface TemplateSection {
  title: string;
  instructions: string;
}

export interface Template {
  id: string;
  name: string;
  description?: string;
  sections: TemplateSection[];
  is_system: boolean;
}

export interface TemplateDraft {
  name: string;
  description?: string;
  sections: TemplateSection[];
}

// ---- Action items -----------------------------------------------------------------------------

export interface ActionItem {
  id: string;
  recording_id?: string;
  text: string;
  is_completed: boolean;
  due_date_time?: string;
  assignee?: string;
  origin: 'summary' | 'manual';
  /** Detected tasks only: speaker who said it, as in the transcript ("SPEAKER_0" or a renamed name). */
  mentioned_by?: string;
  /** Detected tasks only: second of the recording where it is said. */
  source_start_sec?: number;
  /** Detected tasks only: short verbatim excerpt of that moment. */
  source_quote?: string;
  created_at: string;
  updated_at: string;
  client_temp_id?: string;
}

type ActionItemStatus = 'open' | 'done';

export interface ActionItemsFilter {
  status?: ActionItemStatus;
  recording_id?: string;
}

export interface CreateActionItemRequest {
  text: string;
  due_date_time?: string;
  recording_id?: string;
  client_temp_id: string;
}

export interface UpdateActionItemRequest {
  id: string;
  text?: string;
  is_completed?: boolean;
  due_date_time?: string | null;
}

// ---- Chat -------------------------------------------------------------------------------------

export type ChatScope = 'recording' | 'global';

export interface ChatSession {
  id: string;
  scope: ChatScope;
  recording_id?: string;
  title?: string;
  created_at: string;
}

export interface ChatSessionsFilter {
  scope: ChatScope;
  recording_id?: string;
}

export interface Citation {
  recording_id: string;
  recording_title: string;
  start_time?: number;
  quote: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  citations: Citation[];
  created_at: string;
}

export interface ChatSuggestions {
  suggestions: string[];
}

export type ChatStreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'citation'; citation: Citation }
  | { type: 'done'; message_id: string }
  | { type: 'error'; code: string; message: string };

// ---- Mind map ---------------------------------------------------------------------------------

export type MindMapType = 'tree' | 'radial' | 'cluster';

export interface MindNode {
  label: string;
  children: MindNode[];
}

export interface MindMap {
  id: string;
  recording_id: string;
  type: MindMapType;
  root: MindNode;
  created_at: string;
}

// ---- Integrations (export to Notion, Google Drive, OneDrive) ---------------------------------

interface NotionTarget {
  id: string;
  title: string;
}

interface NotionConnectionInfo {
  workspace_name: string | null;
  /** Emoji or image URL. */
  workspace_icon: string | null;
  target: NotionTarget | null;
  auto_export: boolean;
  last_export_at: string | null;
  last_error: string | null;
}

export interface NotionOverview {
  /** `false` when the server has no Notion credentials. */
  available: boolean;
  connection: NotionConnectionInfo | null;
}

interface ExportFolder {
  id: string;
  title: string;
  /** Link to open the folder in Drive. */
  url: string | null;
}

/** Google Drive and OneDrive. */
interface FolderExportConnectionInfo {
  account_email: string | null;
  /** `null` until the folder is created (on connect, or on the first send). */
  folder: ExportFolder | null;
  auto_export: boolean;
  last_export_at: string | null;
  last_error: string | null;
}

export interface FolderExportOverview {
  /** `false` when the server has no credentials for the provider. */
  available: boolean;
  connection: FolderExportConnectionInfo | null;
}

export interface IntegrationsOverview {
  notion: NotionOverview;
  google_drive: FolderExportOverview;
  onedrive: FolderExportOverview;
}

export interface NotionPageOption {
  id: string;
  title: string;
  icon: string | null;
}

export interface UpdateNotionRequest {
  target_id?: string;
  auto_export?: boolean;
}

export interface UpdateFolderExportRequest {
  auto_export?: boolean;
}
