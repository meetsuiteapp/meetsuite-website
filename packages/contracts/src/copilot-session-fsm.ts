/** P0 live session FSM — toolbar / status rail (schema v1). */

export type CopilotSessionFsmState =
    | 'idle'
    | 'connecting'
    | 'listening'
    | 'processing'
    | 'error'
    | 'paused';

export interface CopilotSessionFsmSignals {
    sessionStarting: boolean;
    capturePhase: 'idle' | 'connecting' | 'listening' | 'reconnecting' | 'error';
    micEnabled: boolean;
    solveBusy: boolean;
    hasCaptureError: boolean;
}

const STATE_LABEL: Record<CopilotSessionFsmState, string> = {
    idle: 'Ready',
    connecting: 'Connecting',
    listening: 'Listening',
    processing: 'Processing',
    error: 'Error',
    paused: 'Paused',
};

export function copilotSessionFsmLabel(state: CopilotSessionFsmState): string {
    return STATE_LABEL[state];
}

export function reduceCopilotSessionFsm(signals: CopilotSessionFsmSignals): CopilotSessionFsmState {
    if (signals.hasCaptureError || signals.capturePhase === 'error') {
        return 'error';
    }
    if (
        signals.sessionStarting ||
        signals.capturePhase === 'connecting' ||
        signals.capturePhase === 'reconnecting'
    ) {
        return 'connecting';
    }
    if (signals.solveBusy) {
        return 'processing';
    }
    if (signals.capturePhase === 'listening' && !signals.micEnabled) {
        return 'paused';
    }
    if (signals.capturePhase === 'listening') {
        return 'listening';
    }
    return 'idle';
}

export function copilotSessionFsmCssClass(state: CopilotSessionFsmState): string {
    switch (state) {
        case 'listening':
            return 'ms-status ms-status--listening';
        case 'processing':
            return 'ms-status ms-status--processing';
        case 'paused':
            return 'ms-status ms-status--paused';
        case 'error':
            return 'ms-status ms-status--error';
        case 'connecting':
            return 'ms-status ms-status--processing';
        default:
            return 'ms-status';
    }
}