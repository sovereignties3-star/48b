
import { 
  RawTelemetryEvent, 
  TelemetryFeatureVector, 
  UiMode, 
  UiElementType, 
  TaskContext 
} from '../types';

// --- User Profile Service ---
export class UserProfileService {
  private static instance: UserProfileService;
  private currentPreferences = {
    preferredUiMode: 'standard' as UiMode,
    cognitiveLoadThresholds: {
      high: 0.55,
      low: 0.35,
      critical: 0.8,
      crisis: 0.9,
    },
    personalizedBaselineCLS: 0.1,
    privacySettings: {
      telemetryEnabled: true,
    }
  };

  private listeners: Set<(prefs: any) => void> = new Set();

  private constructor() {}

  public static getInstance(): UserProfileService {
    if (!UserProfileService.instance) UserProfileService.instance = new UserProfileService();
    return UserProfileService.instance;
  }

  public getPreferences() { return { ...this.currentPreferences }; }

  public updatePreferences(newPrefs: any) {
    this.currentPreferences = { ...this.currentPreferences, ...newPrefs };
    this.listeners.forEach(l => l(this.currentPreferences));
  }

  public subscribe(l: (p: any) => void) {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }
}

// --- Interaction Error Logger ---
export class InteractionErrorLogger {
  private static instance: InteractionErrorLogger;
  public errorsBuffer: any[] = [];
  
  private constructor() {}
  public static getInstance(): InteractionErrorLogger {
    if (!InteractionErrorLogger.instance) InteractionErrorLogger.instance = new InteractionErrorLogger();
    return InteractionErrorLogger.instance;
  }

  public logError(error: any) {
    const newErr = { ...error, id: Math.random(), timestamp: performance.now() };
    this.errorsBuffer.push(newErr);
    if (this.errorsBuffer.length > 20) this.errorsBuffer.shift();
  }

  public getRecentErrorCount(windowMs: number) {
    const now = performance.now();
    return this.errorsBuffer.filter(e => now - e.timestamp < windowMs).length;
  }
}

// --- Task Context Manager ---
export class TaskContextManager {
  private static instance: TaskContextManager;
  private currentTask: TaskContext | null = null;
  private listeners: Set<(task: TaskContext | null) => void> = new Set();

  private constructor() {}
  public static getInstance(): TaskContextManager {
    if (!TaskContextManager.instance) TaskContextManager.instance = new TaskContextManager();
    return TaskContextManager.instance;
  }

  public setTask(task: TaskContext | null) {
    this.currentTask = task;
    this.listeners.forEach(l => l(this.currentTask));
  }

  public getCurrentTask() { return this.currentTask; }

  public subscribe(l: (task: TaskContext | null) => void) {
    this.listeners.add(l);
    l(this.currentTask);
    return () => this.listeners.delete(l);
  }
}

// --- Telemetry Agent ---
export class TelemetryAgent {
  private buffer: RawTelemetryEvent[] = [];
  private flushInterval: any;
  private lastMouse: { x: number, y: number, t: number } | null = null;

  constructor(private onFlush: (features: TelemetryFeatureVector) => void) {
    this.init();
  }

  private init() {
    const capture = (type: string, data: any) => {
      this.buffer.push({ type: type as any, data });
    };

    window.addEventListener('mousemove', (e) => {
      const now = performance.now();
      let velocity = 0;
      if (this.lastMouse) {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        const dt = now - this.lastMouse.t;
        if (dt > 0) velocity = Math.sqrt(dx*dx + dy*dy) / dt;
      }
      this.lastMouse = { x: e.clientX, y: e.clientY, t: now };
      capture('mousemove', { x: e.clientX, y: e.clientY, timestamp: now, mouseVelocity: velocity });
    });

    window.addEventListener('click', (e) => capture('click', { x: e.clientX, y: e.clientY, timestamp: performance.now(), button: e.button }));
    window.addEventListener('keydown', (e) => capture('keydown', { key: e.key, code: e.code, timestamp: performance.now(), isModifier: e.ctrlKey || e.shiftKey }));

    this.flushInterval = setInterval(() => this.flush(), 1000);
  }

  private flush() {
    if (this.buffer.length === 0) return;

    const mouseEvents = this.buffer.filter(e => e.type === 'mousemove');
    const keyEvents = this.buffer.filter(e => e.type === 'keydown');
    
    const avgVelocity = mouseEvents.length > 0 
      ? mouseEvents.reduce((acc, e: any) => acc + (e.data.mouseVelocity || 0), 0) / mouseEvents.length 
      : 0;

    const backspaces = keyEvents.filter((e: any) => e.data.key === 'Backspace').length;

    const features: TelemetryFeatureVector = {
      timestamp_window_end: performance.now(),
      window_duration_ms: 1000,
      event_density: this.buffer.length,
      mouse: {
        mouse_velocity_avg: avgVelocity,
        mouse_acceleration_avg: 0,
        mouse_path_tortuosity: 1.0,
        mouse_smoothness_index: 0.9,
      },
      keyboard: {
        typing_speed_wpm: keyEvents.length * 12, // rough estimation
        backspace_frequency: backspaces,
        error_correction_rate: keyEvents.length > 0 ? backspaces / keyEvents.length : 0,
      },
      error_rate: InteractionErrorLogger.getInstance().getRecentErrorCount(1000),
      ui_mode_context: 'standard',
    };

    this.onFlush(features);
    this.buffer = [];
  }

  public stop() {
    clearInterval(this.flushInterval);
  }
}

// --- Cognitive Load Engine ---
export class CognitiveLoadEngine {
  private history: number[] = [];
  private readonly smoothingFactor = 0.3;

  constructor(private onUpdate: (load: number, confidence: number) => void) {}

  public processFeatures(fv: TelemetryFeatureVector) {
    // Advanced Weighted Feature Inference
    // Load = (Velocity Load) + (Typing Stress) + (Error Impact) + (Contextual Penalty)
    
    const vLoad = Math.min(1, fv.mouse!.mouse_velocity_avg / 5); // v > 5px/ms is high
    const kStress = Math.min(1, (fv.keyboard!.backspace_frequency / 5) + (fv.keyboard!.error_correction_rate * 2));
    const eImpact = (fv.error_rate || 0) * 0.4;
    
    let rawScore = (vLoad * 0.2) + (kStress * 0.4) + (eImpact * 0.4);
    
    // Add task complexity weight
    const currentTask = TaskContextManager.getInstance().getCurrentTask();
    if (currentTask) {
      if (currentTask.complexity === 'critical') rawScore += 0.2;
      else if (currentTask.complexity === 'high') rawScore += 0.1;
    }

    rawScore = Math.min(1, Math.max(0, rawScore));

    // EMA Smoothing
    const prev = this.history.length > 0 ? this.history[this.history.length - 1] : rawScore;
    const smoothed = (rawScore * this.smoothingFactor) + (prev * (1 - this.smoothingFactor));
    
    this.history.push(smoothed);
    if (this.history.length > 20) this.history.shift();
    
    this.onUpdate(smoothed, 0.92);
  }

  public stop() {}
}

// --- Adaptation Policy Manager ---
export class AdaptationPolicyManager {
  private static instance: AdaptationPolicyManager;
  private constructor() {}
  public static getInstance() {
    if (!this.instance) this.instance = new AdaptationPolicyManager();
    return this.instance;
  }

  public getUiElementState(mode: UiMode, type: UiElementType) {
    let isVisible = true;
    let opacity = 1;
    let blur = 0;
    let strategy = 'none';

    switch(mode) {
      case 'focus':
        if (type === UiElementType.TERTIARY) isVisible = false;
        if (type === UiElementType.SECONDARY) { opacity = 0.3; blur = 2; strategy = 'deemphasize'; }
        break;
      case 'minimal':
        if (['secondary', 'tertiary', 'dynamic_content', 'data_display'].includes(type)) isVisible = false;
        if (type === UiElementType.NAV_GLOBAL) strategy = 'summarize';
        break;
      case 'guided':
        if (type !== UiElementType.GUIDED && type !== UiElementType.PRIMARY && type !== UiElementType.CRITICAL_ACTION) {
           opacity = 0.1; blur = 4;
        }
        break;
      case 'crisis':
        isVisible = [UiElementType.CRITICAL_ACTION, UiElementType.STATUS_INDICATOR, UiElementType.PRIMARY].includes(type);
        strategy = type === UiElementType.PRIMARY ? 'summarize' : 'none';
        break;
    }

    return { isVisible, opacity, blur, strategy };
  }
}
