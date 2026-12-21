'use client';

import Link from 'next/link';
import { useState } from 'react';

export function PricingToggle() {
    const [yearly, setYearly] = useState(false);

    return (
        <>
            <div className="sw">
                <button type="button" className={yearly ? '' : 'on'} onClick={() => setYearly(false)} data-p="m">
                    Monthly
                </button>
                <button type="button" className={yearly ? 'on' : ''} onClick={() => setYearly(true)} data-p="y">
                    Yearly (save 20%)
                </button>
            </div>
            <div className="pg">
                <div className="pl rv">
                    <h3>Free</h3>
                    <p className="mu" style={{ margin: '6px 0 0' }}>
                        Try it on a few real calls.
                    </p>
                    <div className="pr">$0</div>
                    <ul>
                        <li>3 calls a month</li>
                        <li>Pre-call briefs</li>
                        <li>Call summaries</li>
                    </ul>
                    <Link className="btn" href="/signup">
                        Get started
                    </Link>
                </div>
                <div className="pl hot rv">
                    <span className="tg">Most popular</span>
                    <h3>Pro</h3>
                    <p className="mu" style={{ margin: '6px 0 0' }}>
                        For people who live on client calls.
                    </p>
                    <div className="pr">
                        <span>{yearly ? '$15' : '$19'}</span>
                        <small> /month</small>
                    </div>
                    <ul>
                        <li>40 calls a month</li>
                        <li>Playbooks and context packs</li>
                        <li>Follow-ups in your voice</li>
                        <li>Commitment tracker</li>
                    </ul>
                    <Link className="btn p" href="/signup">
                        Start free trial
                    </Link>
                </div>
                <div className="pl rv">
                    <h3>Team</h3>
                    <p className="mu" style={{ margin: '6px 0 0' }}>
                        Shared playbooks for your team.
                    </p>
                    <div className="pr">
                        <span>{yearly ? '$31' : '$39'}</span>
                        <small> /seat/month</small>
                    </div>
                    <ul>
                        <li>Everything in Pro</li>
                        <li>Shared playbook library</li>
                        <li>Admin and usage dashboard</li>
                        <li>CRM sync</li>
                    </ul>
                    <a className="btn" href="/#contact">
                        Contact sales
                    </a>
                </div>
            </div>
        </>
    );
}