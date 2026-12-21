'use client';

import { useState } from 'react';

const TABS = [
    {
        id: 't1',
        title: 'Pre-call brief',
        detail: 'Goals, open items, likely questions and the files behind them, on a single page.',
    },
    {
        id: 't2',
        title: 'Live panel',
        detail: 'Talking points, an agenda checklist and a promise log, visible only on your screen.',
    },
    {
        id: 't3',
        title: 'Follow-up',
        detail: 'A summary, tasks and a draft email in your voice, ready to review and send.',
    },
] as const;

export function TourTabs() {
    const [active, setActive] = useState<(typeof TABS)[number]['id']>('t1');

    return (
        <div className="tour rv">
            <div className="tabs">
                {TABS.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        className={`tb${active === tab.id ? ' on' : ''}`}
                        data-t={tab.id}
                        onClick={() => setActive(tab.id)}
                    >
                        <b>{tab.title}</b>
                        <span>{tab.detail}</span>
                    </button>
                ))}
            </div>
            <div className="pv">
                <div className={`pn${active === 't1' ? ' on' : ''}`} id="t1">
                    <div className="gl shot">
                        <div className="wh">
                            <span>Pre-call brief: Acme</span>
                            <span className="ch" style={{ margin: 0 }}>
                                Pricing review
                            </span>
                        </div>
                        <div className="sh">
                            <h4>Goal</h4>
                            <div className="rw">Agree annual plan and a next step</div>
                            <h4>Likely questions</h4>
                            <div className="rw">
                                Can pricing hold through Q1? <span className="mu">Draft ready</span>
                            </div>
                            <div className="rw">
                                What does onboarding involve? <span className="mu">Draft ready</span>
                            </div>
                            <h4>Context pack</h4>
                            <span className="ch">Proposal.pdf</span>
                            <span className="ch">Pricing.xlsx</span>
                            <span className="ch">Email thread</span>
                        </div>
                    </div>
                </div>
                <div className={`pn${active === 't2' ? ' on' : ''}`} id="t2">
                    <div className="gl shot">
                        <div className="wh">
                            <span>Live panel</span>
                            <span className="tbn rc">Recording with consent</span>
                        </div>
                        <div className="sh">
                            <h4>Agenda</h4>
                            <div className="rw">
                                <i className="d" />
                                Pricing options
                            </div>
                            <div className="rw">
                                <i className="d" />
                                Pilot scope
                            </div>
                            <div className="rw">
                                <i />
                                Timeline
                            </div>
                            <h4>Promises</h4>
                            <div className="rw">
                                <i />
                                Send revised scope by Friday
                            </div>
                            <h4>Talking point</h4>
                            <div className="tp hl">Annual plan: two months free. Price holds through March 31.</div>
                        </div>
                    </div>
                </div>
                <div className={`pn${active === 't3' ? ' on' : ''}`} id="t3">
                    <div className="gl shot">
                        <div className="wh">
                            <span>Follow-up: Acme</span>
                            <span className="tbn st">Send</span>
                        </div>
                        <div className="sh">
                            <h4>Summary</h4>
                            <div className="rw">Annual plan agreed in principle</div>
                            <div className="rw">Scope update due Friday</div>
                            <h4>Draft email</h4>
                            <div className="em">
                                Hi Priya, thanks for the time today. As discussed, I’ll send the revised scope by Friday and hold the annual price through March 31. Happy to set up the kickoff once you confirm.
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}