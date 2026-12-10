
export enum UiElementType {
  PRIMARY = 'primary',
  SECONDARY = 'secondary',
  TERTIARY = 'tertiary',
  GUIDED = 'guided',
  CRITICAL_ACTION = 'critical_action',
  NAV_GLOBAL = 'nav_global',
  HINT_CONTEXTUAL = 'hint_contextual',
  FEEDBACK_NOTIFICATION = 'feedback_notification',
  DYNAMIC_CONTENT = 'dynamic_content',
  DATA_DISPLAY = 'data_display',
  FORM_INPUT = 'form_input',
  INTERACTIVE_CONTROL = 'interactive_control',
  STATUS_INDICATOR = 'status_indicator',
}

export type UiMode = 'standard' | 'focus' | 'minimal' | 'guided' | 'crisis' | 'recovery' | 'calibration' | 'learning';

export interface MouseEventData {
  x: number;
  y: number;
  button: number;
  targetId: string;
  timestamp: number;
  targetBoundingRect?: DOMRectReadOnly;
  pressure?: number;
  mouseVelocity?: number;
  mouseAcceleration?: number;
}

export interface ScrollEventData {
  scrollX: number;
  scrollY: number;
  timestamp: number;
  scrollDeltaY: number;
  scrollVelocity: number;
  viewportHeight: number;
  documentHeight: number;
  scrollDirection: 'up' | 'down' | 'none';
}

export interface KeyboardEventData {
  key: string;
  code: string;
  timestamp: number;
  isModifier: boolean;
  repeat: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  keystrokeDuration?: number;
}

export interface FocusBlurEventData {
  type: 'focus' | 'blur';
  targetId: string;
  timestamp: number;
  durationMs?: number;
  interactionCount?: number;
  focusLatencyMs?: number;
}

export interface FormEventData {
  type: 'submit' | 'input' | 'change' | 'validation_attempt' | 'reset';
  targetId: string;
  value?: string;
  timestamp: number;
  isValid?: boolean;
  validationMessage?: string;
  inputLatencyMs?: number;
}

export interface GazeEventData {
  x: number;
  y: number;
  timestamp: number;
  targetElementId?: string;
  pupilDilation?: number;
  gazeStability?: number;
}

export interface BiosignalEventData {
  type: 'heart_rate' | 'skin_conductance' | 'eeg_alpha' | 'eeg_theta';
  value: number;
  timestamp: number;
  unit: string;
}

export type RawTelemetryEvent =
  | { type: 'mousemove'; data: MouseEventData }
  | { type: 'click'; data: MouseEventData }
  | { type: 'scroll'; data: ScrollEventData }
  | { type: 'keydown'; data: KeyboardEventData }
  | { type: 'keyup'; data: KeyboardEventData }
  | { type: 'focus'; data: FocusBlurEventData }
  | { type: 'blur'; data: FocusBlurEventData }
  | { type: 'form'; data: FormEventData }
  | { type: 'gaze'; data: GazeEventData }
  | { type: 'biosignal'; data: BiosignalEventData };

export interface MouseKinematicsFeatures {
  mouse_velocity_avg: number;
  mouse_acceleration_avg: number;
  mouse_path_tortuosity: number;
  mouse_smoothness_index: number;
}

export interface KeyboardDynamicsFeatures {
  typing_speed_wpm: number;
  backspace_frequency: number;
  error_correction_rate: number;
}

export interface TelemetryFeatureVector {
  timestamp_window_end: number;
  window_duration_ms: number;
  mouse?: MouseKinematicsFeatures;
  keyboard?: KeyboardDynamicsFeatures;
  event_density: number;
  ui_mode_context: UiMode;
  prediction_confidence?: number;
  error_rate?: number;
}

export interface TaskContext {
  id: string;
  name: string;
  complexity: 'low' | 'medium' | 'high' | 'critical';
  urgency: 'low' | 'medium' | 'high' | 'immediate';
  timestamp: number;
  progressPercentage?: number;
}
