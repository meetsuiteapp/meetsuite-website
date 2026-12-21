'use client';
import { useEffect, useState, type FormEvent } from 'react';

type Mode = 'toggle' | 'regenerate';

export function MfaSettings() {
    const [enabled, setEnabled] = useState<boolean | null>(null), [open, setOpen] = useState(false), [mode, setMode] = useState<Mode>('toggle');
    const [secret, setSecret] = useState(''), [codes, setCodes] = useState<string[]>([]), [error, setError] = useState(''), [busy, setBusy] = useState(false);
    useEffect(() => { fetch('/api/auth/mfa').then(async r => { if (!r.ok) throw new Error(); setEnabled((await r.json()).enabled); }).catch(() => setError('Could not load verification settings.')); }, []);
    function close() { setOpen(false); setSecret(''); setMode('toggle'); }
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault(); const form = event.currentTarget, data = new FormData(form); setBusy(true); setError('');
        const action = mode === 'regenerate' ? 'regenerate' : enabled ? 'disable' : secret ? 'enable' : 'begin';
        try {
            const response = await fetch('/api/auth/mfa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, password: data.get('password'), code: data.get('code') }) });
            const result = await response.json(); if (!response.ok) throw new Error(result.error);
            if (result.secret) { setSecret(result.secret); form.reset(); }
            else { setEnabled(result.enabled); if (result.recoveryCodes) setCodes(result.recoveryCodes); close(); }
        } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.'); } finally { setBusy(false); }
    }
    return <>
        <div className="cl f"><span className="mu">Require a code from your authenticator app when you sign in.</span><label className="sw3"><input type="checkbox" aria-label="Two-step verification" checked={enabled === true} disabled={enabled === null || busy} onChange={() => { setMode('toggle'); setOpen(true); setError(''); setCodes([]); }} /><span /></label></div>
        {enabled && !open && codes.length === 0 && <button type="button" className="btn" onClick={() => { setMode('regenerate'); setOpen(true); setError(''); }}>Get new recovery codes</button>}
        {codes.length > 0 && <div className="fm"><p><b>Save these recovery codes now.</b> Each works once if you lose your authenticator. They will not be shown again.</p>
            <code style={{ display: 'block', whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{codes.join('\n')}</code>
            <button type="button" className="btn" onClick={() => setCodes([])}>I have saved them</button></div>}
        {open && <form className="fm" onSubmit={submit}>
            {secret ? <><p>Add this setup key to your authenticator as a time-based MeetSuite account. Keep access to your authenticator; email reset does not remove this protection.</p><code style={{ overflowWrap: 'anywhere' }}>{secret}</code></> : <label>Current password<input name="password" type="password" autoComplete="current-password" required /></label>}
            {(secret || enabled) && <label>{secret ? 'Authenticator code' : 'Authenticator or recovery code'}<input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={16} required /></label>}
            <button className="btn p" disabled={busy}>{busy ? 'Please wait…' : mode === 'regenerate' ? 'Create new recovery codes' : enabled ? 'Turn off verification' : secret ? 'Verify and enable' : 'Set up authenticator'}</button>
            <button type="button" className="btn" onClick={close}>Cancel</button></form>}
        <p className="fe" role="alert">{error}</p></>;
}
