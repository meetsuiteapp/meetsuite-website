/** Live copilot shell status — shared main/renderer/API contract (schema v1). */

import type { CopilotSessionFsmState } from './copilot-session-fsm';

export type CopilotStatusSource = 'live' | 'mock';

export type CopilotConnectionState =
    | 'idle'
    | 'connecting'
    | 'connected'
    | 'disconnected'
    | 'error';

export type CopilotMeterAvailability = 'available' | 'unavailable' | 'loading';

export type CopilotStealthSummary = 'active' | 'partial' | 'paused' | 'unavailable';

export interface CopilotStealthStatus {
    ok: boolean;
    paused: boolean;
    nativeApplied: boolean;
    nativeVerified: boolean;
    summary: CopilotStealthSummary;
}

export interface CopilotSttMeter {
    availability: CopilotMeterAvailability;
    /** Billable STT seconds consumed in the current period; null when unknown. */
    secondsUsed: number | null;
}

export interface CopilotCreditsMeter {
    availability: CopilotMeterAvailability;
    /** Remaining calls in the current billing period (not token credits). */
    balance: number | null;
}

export interface CopilotPlanMeter {
    availability: CopilotMeterAvailability;
    label: string | null;
}

export interface CopilotBillingUsageMeter {
    availability: CopilotMeterAvailability;
    monthlyCallCount: number | null;
    callLimit: number | null;
    /** 0–100 for dashboard usage bar. */
    usagePercent: number | null;
}

export interface CopilotLiveStatus {
    schemaVersion: 1;
    /** `mock` only when `BUSINESS_SUITE_DEV_MOCK_STATUS=1` — never default in production builds. */
    source: CopilotStatusSource;
    stealth: CopilotStealthStatus;
    sessionActive: boolean;
    connectionState: CopilotConnectionState;
    /** Renderer-reported capture/solve FSM for status rail.session chip. */
    sessionFsm: CopilotSessionFsmState;
    stt: CopilotSttMeter;
    credits: CopilotCreditsMeter;
    plan: CopilotPlanMeter;
    billingUsage: CopilotBillingUsageMeter;
    updatedAt: number;
}