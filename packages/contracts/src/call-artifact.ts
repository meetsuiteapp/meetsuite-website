export interface CallTask { text: string; done: boolean; }
export interface CallArtifact { decisions: string[]; risks: string[]; commitments: string[]; tasks: CallTask[]; email: string; }
export function parseCallArtifact(value: unknown): CallArtifact {
    if (!value || typeof value !== 'object') throw new Error('Invalid call analysis');
    const data = value as Record<string, unknown>;
    const list = (key: string): string[] => {
        const items = data[key];
        if (!Array.isArray(items) || items.length > 30 || items.some(s => typeof s !== 'string' || s.length > 2000)) throw new Error('Invalid ' + key);
        return items as string[];
    };
    if (typeof data.email !== 'string' || data.email.length > 16000) throw new Error('Invalid email draft');
    return { decisions: list('decisions'), risks: list('risks'), commitments: list('commitments'),
        tasks: list('tasks').map(text => ({ text, done: false })), email: data.email };
}
