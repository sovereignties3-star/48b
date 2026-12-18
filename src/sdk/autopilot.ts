export interface AutopilotSimulateOptions {
  scenarioId?: 'full-app-master-simulation' | 'autonomous-buying-blitz' | 'treasury-settlement-run' | string;
  customPrompt?: string;
}

export class KronosAutopilotClient {
  private baseUrl: string;

  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  public async listScenarios() {
    const res = await fetch(`${this.baseUrl}/api/autopilot/scenarios`);
    if (!res.ok) throw new Error(`Failed to list autopilot scenarios: HTTP ${res.status}`);
    return res.json();
  }

  public async plan(options: AutopilotSimulateOptions) {
    const res = await fetch(`${this.baseUrl}/api/autopilot/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options.customPrompt ? { scenarioId: 'custom', customPrompt: options.customPrompt } : { scenarioId: options.scenarioId || 'full-app-master-simulation' }),
    });
    if (!res.ok) throw new Error(`Autopilot planning failed: HTTP ${res.status}`);
    return res.json();
  }

  public async simulate(options: AutopilotSimulateOptions = { scenarioId: 'full-app-master-simulation' }) {
    const res = await fetch(`${this.baseUrl}/api/autopilot/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    });
    if (!res.ok) throw new Error(`Autopilot simulation failed: HTTP ${res.status}`);
    return res.json();
  }

  public async listRuns() {
    const res = await fetch(`${this.baseUrl}/api/autopilot/runs`);
    if (!res.ok) throw new Error(`Failed to load autopilot runs: HTTP ${res.status}`);
    return res.json();
  }
}
