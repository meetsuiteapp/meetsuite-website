'use client';

import { useState } from 'react';
import { passwordScore, passwordStrengthLabel } from '@/lib/password-strength';

export function PasswordField({
    name,
    autoComplete,
    placeholder,
    withMeter,
}: {
    name: string;
    autoComplete: string;
    placeholder: string;
    withMeter?: boolean;
}) {
    const [visible, setVisible] = useState(false);
    const [score, setScore] = useState(0);

    return (
        <label>
            Password
            <span className="pw">
                <input
                    name={name}
                    type={visible ? 'text' : 'password'}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    data-meter={withMeter ? true : undefined}
                    onChange={(e) => {
                        if (withMeter) setScore(passwordScore(e.target.value));
                    }}
                />
                <button
                    type="button"
                    className="eye"
                    aria-label={visible ? 'Hide password' : 'Show password'}
                    onClick={() => setVisible((v) => !v)}
                >
                    {visible ? 'Hide' : 'Show'}
                </button>
            </span>
            {withMeter ? (
                <>
                    <span className="sm">
                        {[0, 1, 2, 3].map((index) => (
                            <i key={index} className={score > index ? `on${score}` : ''} />
                        ))}
                    </span>
                    <span className="sl">{passwordStrengthLabel(score)}</span>
                </>
            ) : null}
            <small />
        </label>
    );
}

export function PlainPasswordField({
    name,
    autoComplete,
    label,
}: {
    name: string;
    autoComplete: string;
    label: string;
}) {
    const [visible, setVisible] = useState(false);
    return (
        <label>
            {label}
            <span className="pw">
                <input name={name} type={visible ? 'text' : 'password'} autoComplete={autoComplete} />
                <button
                    type="button"
                    className="eye"
                    aria-label={visible ? 'Hide password' : 'Show password'}
                    onClick={() => setVisible((v) => !v)}
                >
                    {visible ? 'Hide' : 'Show'}
                </button>
            </span>
            <small />
        </label>
    );
}