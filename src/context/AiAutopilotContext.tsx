import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useComponentMesh } from './ComponentMeshContext';

export interface AutopilotApiAction {
  method: 'GET' | 'POST';
  url: string;
  body?: Record<string, unknown>;
}

export interface AutopilotStep {
  id: string;
  stepNumber: number;
  title: string;
  category: 'navigate' | 'buy' | 'payment' | 'ledger' | 'ai-analysis' | 'commerce' | 'settlement' | 'mesh-broadcast';
  targetTab: string;
  targetSelector: string;
  preClickSelector?: string;
  uiInputSelector?: string;
  uiInputText?: string;
  uiClickSelector?: string;
  narration: string;
  estimatedAmountUsd?: number;
  apiAction?: AutopilotApiAction;
  handoffPayload?: string;
}

export interface AutopilotScenario {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  estimatedDurationSec: number;
  steps: AutopilotStep[];
}

export interface AutopilotLogEntry {
  id: string;
  runId: string;
  timestamp: string;
  level: 'INFO' | 'NAV' | 'DOM' | 'API' | 'PURCHASE' | 'SETTLE' | 'AI' | 'ERROR';
  moduleId: string;
  message: string;
  detail?: string;
  statusCode?: number;
  latencyMs?: number;
  amountUsd?: number;
  responsePreview?: string;
}

export interface AutopilotPurchaseItem {
  id: string;
  timestamp: string;
  title: string;
  vendorOrRail: string;
  amountUsd: number;
  authorizationCode?: string;
  moduleId: string;
  status: string;
}

export interface AutopilotRunRecord {
  runId: string;
  scenarioId: string;
  missionTitle: string;
  status: 'running' | 'paused' | 'completed' | 'stopped';
  startedAt: string;
  finishedAt?: string;
  totalSteps: number;
  completedSteps: number;
  totalSpentUsd: number;
  apiCallsCount: number;
  purchasesCount: number;
  logs: AutopilotLogEntry[];
}

export interface CursorState {
  visible: boolean;
  x: number;
  y: number;
  clicking: boolean;
  label: string;
  highlightRect: { left: number; top: number; width: number; height: number } | null;
}

export type SimulationStatus = 'idle' | 'planning' | 'running' | 'paused' | 'completed' | 'stopped' | 'error';

interface AppControllerBridge {
  navigateTab: (tab: string) => void;
  deliverPayload?: (payload: string) => void;
}

interface AiAutopilotContextValue {
  scenarios: AutopilotScenario[];
  recentRuns: AutopilotRunRecord[];
  activeScenario: AutopilotScenario | null;
  status: SimulationStatus;
  errorMessage: string | null;
  currentStepIndex: number;
  speed: 0.5 | 1 | 2;
  setSpeed: (speed: 0.5 | 1 | 2) => void;
  logs: AutopilotLogEntry[];
  purchasedItems: AutopilotPurchaseItem[];
  totalSpentUsd: number;
  apiCallsCount: number;
  purchasesCount: number;
  transactionsSettled: number;
  cursorState: CursorState;
  isHudOpen: boolean;
  setIsHudOpen: (open: boolean) => void;
  isHudMinimized: boolean;
  setIsHudMinimized: (min: boolean) => void;
  registerAppController: (bridge: AppControllerBridge) => void;
  startSimulation: (options?: { scenarioId?: string; scenario?: AutopilotScenario; customPrompt?: string }) => Promise<void>;
  pauseSimulation: () => void;
  resumeSimulation: () => void;
  stopSimulation: () => void;
  stepNextSimulation: () => void;
  clearLogs: () => void;
}

const GLOBAL_AUTOPILOT_CTX_KEY = '__kronosAiAutopilotContext';
const AiAutopilotContext: React.Context<AiAutopilotContextValue | null> =
  (globalThis as Record<string, unknown>)[GLOBAL_AUTOPILOT_CTX_KEY] as React.Context<AiAutopilotContextValue | null>
  || (((globalThis as Record<string, unknown>)[GLOBAL_AUTOPILOT_CTX_KEY] = createContext<AiAutopilotContextValue | null>(null)) as React.Context<AiAutopilotContextValue | null>);

function setReactInputValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor?.set) {
    descriptor.set.call(el, value);
  } else {
    el.value = value;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

export const AiAutopilotProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { broadcastFromComponent } = useComponentMesh();
  const [scenarios, setScenarios] = useState<AutopilotScenario[]>([]);
  const [recentRuns, setRecentRuns] = useState<AutopilotRunRecord[]>([]);
  const [activeScenario, setActiveScenario] = useState<AutopilotScenario | null>(null);
  const [status, setStatus] = useState<SimulationStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(-1);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [logs, setLogs] = useState<AutopilotLogEntry[]>([]);
  const [purchasedItems, setPurchasedItems] = useState<AutopilotPurchaseItem[]>([]);
  const [totalSpentUsd, setTotalSpentUsd] = useState<number>(0);
  const [apiCallsCount, setApiCallsCount] = useState<number>(0);
  const [purchasesCount, setPurchasesCount] = useState<number>(0);
  const [transactionsSettled, setTransactionsSettled] = useState<number>(0);
  const [isHudOpen, setIsHudOpen] = useState<boolean>(false);
  const [isHudMinimized, setIsHudMinimized] = useState<boolean>(false);
  const [cursorState, setCursorState] = useState<CursorState>({
    visible: false,
    x: 240,
    y: 180,
    clicking: false,
    label: 'AI Controller Ready',
    highlightRect: null,
  });

  const bridgeRef = useRef<AppControllerBridge | null>(null);
  const runTokenRef = useRef<number>(0);
  const pausedRef = useRef<boolean>(false);
  const speedRef = useRef<0.5 | 1 | 2>(1);
  const stepAdvanceResolverRef = useRef<(() => void) | null>(null);
  const resumeResolverRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const registerAppController = useCallback((bridge: AppControllerBridge) => {
    bridgeRef.current = bridge;
  }, []);

  const fetchScenarios = useCallback(async () => {
    try {
      const res = await fetch('/api/autopilot/scenarios');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.scenarios)) {
        setScenarios(data.scenarios);
      }
      if (Array.isArray(data.recentRuns)) {
        setRecentRuns(data.recentRuns);
      }
    } catch {
      // Non-fatal on initial load
    }
  }, []);

  useEffect(() => {
    void fetchScenarios();
  }, [fetchScenarios]);

  const sleep = useCallback(async (baseMs: number, token: number) => {
    const scaled = Math.max(80, Math.round(baseMs / speedRef.current));
    await new Promise<void>((resolve) => setTimeout(resolve, scaled));
    if (runTokenRef.current !== token) {
      throw new Error('__ABORTED__');
    }
  }, []);

  const waitIfPaused = useCallback(async (token: number) => {
    while (pausedRef.current) {
      if (runTokenRef.current !== token) {
        throw new Error('__ABORTED__');
      }
      await new Promise<void>((resolve) => {
        resumeResolverRef.current = resolve;
        stepAdvanceResolverRef.current = () => {
          resolve();
        };
      });
      if (runTokenRef.current !== token) {
        throw new Error('__ABORTED__');
      }
      // If a single step triggered while paused, allow one step through
      if (pausedRef.current) {
        break;
      }
    }
  }, []);

  const glideCursorToSelector = useCallback((selector: string, label: string) => {
    const el = document.querySelector(selector) || document.querySelector('main');
    if (!el) return null;
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    } catch {
      // ignore scroll failure
    }
    const rect = el.getBoundingClientRect();
    const cx = Math.min(window.innerWidth - 36, Math.max(24, rect.left + Math.min(rect.width * 0.45, 220)));
    const cy = Math.min(window.innerHeight - 36, Math.max(24, rect.top + Math.min(rect.height * 0.4, 140)));
    setCursorState({
      visible: true,
      x: cx,
      y: cy,
      clicking: false,
      label,
      highlightRect: {
        left: Math.max(4, rect.left - 3),
        top: Math.max(4, rect.top - 3),
        width: Math.min(window.innerWidth - 8, rect.width + 6),
        height: Math.min(window.innerHeight - 8, rect.height + 6),
      },
    });
    return el;
  }, []);

  const appendLog = useCallback((entry: AutopilotLogEntry, setter: React.Dispatch<React.SetStateAction<AutopilotLogEntry[]>>) => {
    setter((prev) => [...prev.slice(-199), entry]);
  }, []);

  const persistRunSnapshot = useCallback(async (payload: AutopilotRunRecord) => {
    try {
      const res = await fetch('/api/autopilot/runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.run) {
          setRecentRuns((prev) => {
            const filtered = prev.filter((r) => r.runId !== data.run.runId);
            return [data.run, ...filtered].slice(0, 12);
          });
        }
      }
    } catch {
      // keep running even if persistence endpoint is momentarily busy
    }
  }, []);

  const startSimulation = useCallback(
    async (options?: { scenarioId?: string; scenario?: AutopilotScenario; customPrompt?: string }) => {
      // Abort any prior active run cleanly
      const token = Date.now();
      runTokenRef.current = token;
      pausedRef.current = false;
      resumeResolverRef.current = null;
      stepAdvanceResolverRef.current = null;

      setErrorMessage(null);
      setIsHudOpen(true);
      setIsHudMinimized(false);
      setStatus('planning');
      setCurrentStepIndex(-1);
      setLogs([]);
      setPurchasedItems([]);
      setTotalSpentUsd(0);
      setApiCallsCount(0);
      setPurchasesCount(0);
      setTransactionsSettled(0);

      let chosenScenario: AutopilotScenario | undefined = options?.scenario;
      const runId = `sim_${crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.floor(Math.random() * 1e8)}`;

      try {
        if (!chosenScenario) {
          if (options?.customPrompt?.trim()) {
            appendLog(
              {
                id: `${runId}_plan`,
                runId,
                timestamp: new Date().toISOString(),
                level: 'AI',
                moduleId: 'ai-simulator',
                message: 'Planning autonomous multi-module mission via Gemini 4 Hydrogen...',
                detail: options.customPrompt.trim(),
              },
              setLogs
            );
            const planRes = await fetch('/api/autopilot/plan', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ scenarioId: 'custom', customPrompt: options.customPrompt.trim() }),
            });
            const planData = await planRes.json();
            if (!planRes.ok || !planData?.scenario) {
              throw new Error(planData?.error || 'Failed to generate autonomous AI simulation plan.');
            }
            chosenScenario = planData.scenario;
          } else {
            const targetId = options?.scenarioId || 'full-app-master-simulation';
            chosenScenario = scenarios.find((s) => s.id === targetId);
            if (!chosenScenario) {
              const res = await fetch('/api/autopilot/scenarios');
              const data = await res.json();
              const list: AutopilotScenario[] = data?.scenarios || [];
              if (list.length > 0) {
                setScenarios(list);
                chosenScenario = list.find((s) => s.id === targetId) || list[0];
              }
            }
          }
        }

        if (!chosenScenario || !Array.isArray(chosenScenario.steps) || chosenScenario.steps.length === 0) {
          throw new Error('No simulation scenario steps available.');
        }

        if (runTokenRef.current !== token) return;

        setActiveScenario(chosenScenario);
        setStatus('running');

        let runningSpend = 0;
        let runningApiCalls = 0;
        let runningPurchases = 0;
        let runningSettled = 0;
        const collectedLogs: AutopilotLogEntry[] = [];

        const pushStepLog = (entry: Omit<AutopilotLogEntry, 'id' | 'runId' | 'timestamp'>) => {
          const full: AutopilotLogEntry = {
            ...entry,
            id: `${runId}_${collectedLogs.length + 1}_${Math.random().toString(36).slice(2, 6)}`,
            runId,
            timestamp: new Date().toISOString(),
          };
          collectedLogs.push(full);
          appendLog(full, setLogs);
        };

        pushStepLog({
          level: 'INFO',
          moduleId: 'ai-simulator',
          message: `Started "${chosenScenario.title}" (${chosenScenario.steps.length} autonomous steps)`,
        });

        for (let i = 0; i < chosenScenario.steps.length; i++) {
          if (runTokenRef.current !== token) throw new Error('__ABORTED__');
          await waitIfPaused(token);

          const step = chosenScenario.steps[i];
          setCurrentStepIndex(i);

          // 1. Navigate to target app module
          if (step.handoffPayload && bridgeRef.current?.deliverPayload) {
            bridgeRef.current.deliverPayload(step.handoffPayload);
          }
          bridgeRef.current?.navigateTab(step.targetTab);

          pushStepLog({
            level: 'NAV',
            moduleId: step.targetTab,
            message: `[${i + 1}/${chosenScenario.steps.length}] Switched workspace to @${step.targetTab}`,
            detail: step.narration,
          });

          await sleep(480, token);

          // 2. Optional pre-click (e.g. X Money sub-tab inside xAI console)
          if (step.preClickSelector) {
            const preEl = glideCursorToSelector(step.preClickSelector, `Selecting ${step.targetTab} sub-console`);
            if (preEl instanceof HTMLElement) {
              setCursorState((prev) => ({ ...prev, clicking: true }));
              preEl.click();
              await sleep(240, token);
              setCursorState((prev) => ({ ...prev, clicking: false }));
            }
          }

          // 3. Glide AI cursor to target UI surface
          glideCursorToSelector(step.targetSelector, step.title);
          pushStepLog({
            level: 'DOM',
            moduleId: step.targetTab,
            message: `Focused UI target (${step.targetSelector})`,
          });

          await sleep(360, token);

          // 4. Visible DOM typing if input selector is configured
          if (step.uiInputSelector && step.uiInputText) {
            const inputEl = glideCursorToSelector(step.uiInputSelector, 'Entering order parameters');
            if (inputEl instanceof HTMLInputElement || inputEl instanceof HTMLTextAreaElement) {
              inputEl.focus();
              // Stream visible chunks so the user watches the AI write the prompt live
              const words = step.uiInputText.split(' ');
              const chunkSize = Math.max(2, Math.ceil(words.length / 5));
              for (let w = chunkSize; w <= words.length + chunkSize; w += chunkSize) {
                if (runTokenRef.current !== token) throw new Error('__ABORTED__');
                setReactInputValue(inputEl, words.slice(0, w).join(' '));
                await sleep(110, token);
              }
              setReactInputValue(inputEl, step.uiInputText);
              pushStepLog({
                level: 'DOM',
                moduleId: step.targetTab,
                message: `Populated live form field ${step.uiInputSelector}`,
                detail: step.uiInputText,
              });
              await sleep(260, token);
            }
          }

          // 5. Visual click pulse on primary action button
          if (step.uiClickSelector) {
            glideCursorToSelector(step.uiClickSelector, 'Authorizing action');
            setCursorState((prev) => ({ ...prev, clicking: true }));
            await sleep(260, token);
            setCursorState((prev) => ({ ...prev, clicking: false }));
          }

          // 6. Execute real live API call and inspect real outcome
          if (step.apiAction) {
            const t0 = performance.now();
            const res = await fetch(step.apiAction.url, {
              method: step.apiAction.method,
              headers: step.apiAction.method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
              body: step.apiAction.method === 'POST' ? JSON.stringify(step.apiAction.body || {}) : undefined,
            });
            const latencyMs = Math.round(performance.now() - t0);
            runningApiCalls += 1;
            setApiCallsCount(runningApiCalls);

            let parsedBody: any = null;
            let rawText = '';
            try {
              rawText = await res.text();
              parsedBody = JSON.parse(rawText);
            } catch {
              parsedBody = { raw: rawText.slice(0, 300) };
            }

            const preview = JSON.stringify(parsedBody, null, 2).slice(0, 650);

            if (!res.ok) {
              pushStepLog({
                level: 'ERROR',
                moduleId: step.targetTab,
                statusCode: res.status,
                latencyMs,
                message: `${step.apiAction.method} ${step.apiAction.url} returned HTTP ${res.status}`,
                detail: parsedBody?.error || rawText.slice(0, 200),
                responsePreview: preview,
              });
            } else {
              // Extract real purchase / card / settlement amounts from server payload
              const purchase = parsedBody?.purchase;
              const issuedCard = parsedBody?.card;
              const xMoneyAmount =
                step.targetTab === 'xai-money' && typeof step.apiAction.body?.payload === 'object'
                  ? Number((step.apiAction.body.payload as any)?.amount || 0)
                  : 0;
              const wireAmount = Number(
                parsedBody?.totalPriorityWireUsd || parsedBody?.disbursement?.totalPriorityWireUsd || 0
              );

              if (purchase) {
                const amt = Number(purchase.totalAmount || purchase.amount || 0);
                runningSpend += amt;
                runningPurchases += 1;
                runningSettled += 1;
                setTotalSpentUsd(runningSpend);
                setPurchasesCount(runningPurchases);
                setTransactionsSettled(runningSettled);
                setPurchasedItems((prev) => [
                  {
                    id: purchase.id || `pur_${Date.now()}`,
                    timestamp: new Date().toISOString(),
                    title: purchase.itemDescription || step.title,
                    vendorOrRail: `${purchase.vendorName || 'Vendor'} • ${purchase.paymentMethod?.name || 'Corporate Card'}`,
                    amountUsd: amt,
                    authorizationCode: purchase.authorizationCode,
                    moduleId: step.targetTab,
                    status: purchase.qboStatus || 'EXECUTED',
                  },
                  ...prev,
                ]);
                window.dispatchEvent(new CustomEvent('kronos:refresh-ai-buyer-history'));
                pushStepLog({
                  level: 'PURCHASE',
                  moduleId: step.targetTab,
                  statusCode: res.status,
                  latencyMs,
                  amountUsd: amt,
                  message: `Purchased "${purchase.itemDescription}" ($${amt.toFixed(2)}) via ${purchase.paymentMethod?.name || 'Account'} [Auth: ${purchase.authorizationCode}]`,
                  detail: `QBO Account: ${purchase.qboExpenseAccount?.name || 'Expense'} | MT Ledger: ${purchase.modernTreasuryLedger?.transactionId || 'Synced'}`,
                  responsePreview: preview,
                });
              } else if (issuedCard) {
                const limitUsd = Number(issuedCard.spendingLimit || issuedCard.spending_limit || step.estimatedAmountUsd || 0);
                runningSettled += 1;
                setTransactionsSettled(runningSettled);
                setPurchasedItems((prev) => [
                  {
                    id: issuedCard.id || `ic_${Date.now()}`,
                    timestamp: new Date().toISOString(),
                    title: `Stripe Virtual Card (${issuedCard.brand || 'Visa'} •••• ${issuedCard.last4 || '4242'})`,
                    vendorOrRail: issuedCard.cardholderName || issuedCard.cardholder_name || 'Stripe Issuing',
                    amountUsd: limitUsd,
                    authorizationCode: issuedCard.id,
                    moduleId: step.targetTab,
                    status: issuedCard.status || 'active',
                  },
                  ...prev,
                ]);
                pushStepLog({
                  level: 'SETTLE',
                  moduleId: step.targetTab,
                  statusCode: res.status,
                  latencyMs,
                  amountUsd: limitUsd,
                  message: `Issued Stripe card •••• ${issuedCard.last4 || '4242'} ($${limitUsd.toLocaleString()} limit)`,
                  responsePreview: preview,
                });
              } else if (xMoneyAmount > 0 || wireAmount > 0) {
                const settledAmt = xMoneyAmount || wireAmount;
                runningSpend += settledAmt;
                runningSettled += 1;
                setTotalSpentUsd(runningSpend);
                setTransactionsSettled(runningSettled);
                pushStepLog({
                  level: 'SETTLE',
                  moduleId: step.targetTab,
                  statusCode: res.status,
                  latencyMs,
                  amountUsd: settledAmt,
                  message: `Settled $${settledAmt.toLocaleString()} via ${step.targetTab} (${step.apiAction.url})`,
                  responsePreview: preview,
                });
              } else {
                runningSettled += 1;
                setTransactionsSettled(runningSettled);
                pushStepLog({
                  level: 'API',
                  moduleId: step.targetTab,
                  statusCode: res.status,
                  latencyMs,
                  message: `Executed ${step.apiAction.method} ${step.apiAction.url} (${res.status} OK in ${latencyMs}ms)`,
                  responsePreview: preview,
                });
              }
            }

            // Broadcast step telemetry to iMessage & AI Component Mesh
            void broadcastFromComponent(
              'ai-simulator',
              `[Step ${i + 1}/${chosenScenario.steps.length}] ${step.title} (${latencyMs}ms, HTTP ${res.status})`,
              { stepId: step.id, targetTab: step.targetTab, statusCode: res.status }
            );
          }

          await persistRunSnapshot({
            runId,
            scenarioId: chosenScenario.id,
            missionTitle: chosenScenario.title,
            status: 'running',
            startedAt: collectedLogs[0]?.timestamp || new Date().toISOString(),
            totalSteps: chosenScenario.steps.length,
            completedSteps: i + 1,
            totalSpentUsd: runningSpend,
            apiCallsCount: runningApiCalls,
            purchasesCount: runningPurchases,
            logs: collectedLogs,
          });

          await sleep(550, token);
        }

        if (runTokenRef.current !== token) throw new Error('__ABORTED__');

        pushStepLog({
          level: 'INFO',
          moduleId: 'ai-simulator',
          message: `Completed "${chosenScenario.title}" — ${runningApiCalls} live API calls, ${runningPurchases} purchases, $${runningSpend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} settled.`,
        });

        await persistRunSnapshot({
          runId,
          scenarioId: chosenScenario.id,
          missionTitle: chosenScenario.title,
          status: 'completed',
          startedAt: collectedLogs[0]?.timestamp || new Date().toISOString(),
          finishedAt: new Date().toISOString(),
          totalSteps: chosenScenario.steps.length,
          completedSteps: chosenScenario.steps.length,
          totalSpentUsd: runningSpend,
          apiCallsCount: runningApiCalls,
          purchasesCount: runningPurchases,
          logs: collectedLogs,
        });

        setStatus('completed');
        setCursorState((prev) => ({ ...prev, highlightRect: null, label: 'Simulation Complete' }));
        setTimeout(() => {
          if (runTokenRef.current === token) {
            setCursorState((prev) => ({ ...prev, visible: false }));
          }
        }, 1600);
      } catch (err: any) {
        if (err?.message === '__ABORTED__') {
          return;
        }
        setErrorMessage(err?.message || 'Simulation encountered an unexpected error.');
        setStatus('error');
        setCursorState((prev) => ({ ...prev, visible: false, highlightRect: null }));
        appendLog(
          {
            id: `${runId}_err`,
            runId,
            timestamp: new Date().toISOString(),
            level: 'ERROR',
            moduleId: 'ai-simulator',
            message: err?.message || 'Simulation aborted with error.',
          },
          setLogs
        );
      }
    },
    [appendLog, broadcastFromComponent, glideCursorToSelector, persistRunSnapshot, scenarios, sleep, waitIfPaused]
  );

  const pauseSimulation = useCallback(() => {
    pausedRef.current = true;
    setStatus((prev) => (prev === 'running' ? 'paused' : prev));
  }, []);

  const resumeSimulation = useCallback(() => {
    pausedRef.current = false;
    setStatus((prev) => (prev === 'paused' ? 'running' : prev));
    if (resumeResolverRef.current) {
      const fn = resumeResolverRef.current;
      resumeResolverRef.current = null;
      stepAdvanceResolverRef.current = null;
      fn();
    }
  }, []);

  const stepNextSimulation = useCallback(() => {
    if (stepAdvanceResolverRef.current) {
      const fn = stepAdvanceResolverRef.current;
      stepAdvanceResolverRef.current = null;
      resumeResolverRef.current = null;
      fn();
    }
  }, []);

  const stopSimulation = useCallback(() => {
    runTokenRef.current = Date.now() + 9999;
    pausedRef.current = false;
    if (resumeResolverRef.current) {
      const fn = resumeResolverRef.current;
      resumeResolverRef.current = null;
      stepAdvanceResolverRef.current = null;
      fn();
    }
    setStatus('stopped');
    setCursorState((prev) => ({ ...prev, visible: false, clicking: false, highlightRect: null }));
    setLogs((prev) => [
      ...prev,
      {
        id: `stop_${Date.now()}`,
        runId: 'stopped',
        timestamp: new Date().toISOString(),
        level: 'INFO',
        moduleId: 'ai-simulator',
        message: 'Simulation stopped by operator.',
      },
    ]);
  }, []);

  const clearLogs = useCallback(() => {
    setLogs([]);
    setPurchasedItems([]);
    setTotalSpentUsd(0);
    setApiCallsCount(0);
    setPurchasesCount(0);
    setTransactionsSettled(0);
    setCurrentStepIndex(-1);
    setStatus('idle');
    setErrorMessage(null);
  }, []);

  return (
    <AiAutopilotContext.Provider
      value={{
        scenarios,
        recentRuns,
        activeScenario,
        status,
        errorMessage,
        currentStepIndex,
        speed,
        setSpeed,
        logs,
        purchasedItems,
        totalSpentUsd,
        apiCallsCount,
        purchasesCount,
        transactionsSettled,
        cursorState,
        isHudOpen,
        setIsHudOpen,
        isHudMinimized,
        setIsHudMinimized,
        registerAppController,
        startSimulation,
        pauseSimulation,
        resumeSimulation,
        stopSimulation,
        stepNextSimulation,
        clearLogs,
      }}
    >
      {children}
    </AiAutopilotContext.Provider>
  );
};

export function useAiAutopilot(): AiAutopilotContextValue {
  const ctx = useContext(AiAutopilotContext);
  if (!ctx) {
    throw new Error('useAiAutopilot must be used inside AiAutopilotProvider');
  }
  return ctx;
}
