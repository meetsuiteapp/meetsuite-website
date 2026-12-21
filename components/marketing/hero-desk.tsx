'use client';

import { useEffect, useRef } from 'react';

const STEPS = [
    { q: 'Can you hold the annual price through Q1?', t: 0, c: 0 },
    { q: 'We’d need the revised scope by Friday.', t: 1, c: 1 },
    { q: 'What does onboarding look like?', t: 2, c: 0 },
];

export function HeroDesk() {
    const stageRef = useRef<HTMLDivElement>(null);
    const deskRef = useRef<HTMLDivElement>(null);
    const linesRef = useRef<HTMLDivElement>(null);
    const commitmentRef = useRef<HTMLDivElement>(null);
    const stepRef = useRef(0);

    useEffect(() => {
        const stage = stageRef.current;
        const desk = deskRef.current;
        if (!stage || !desk) return;

        const onMove = (e: MouseEvent) => {
            const r = stage.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5;
            const y = (e.clientY - r.top) / r.height - 0.5;
            desk.style.transform = `perspective(1200px) rotateY(${x * 4}deg) rotateX(${-y * 3}deg)`;
        };
        const onLeave = () => {
            desk.style.transform = '';
        };
        stage.addEventListener('mousemove', onMove);
        stage.addEventListener('mouseleave', onLeave);
        return () => {
            stage.removeEventListener('mousemove', onMove);
            stage.removeEventListener('mouseleave', onLeave);
        };
    }, []);

    useEffect(() => {
        const lines = linesRef.current;
        const commitment = commitmentRef.current;
        const desk = deskRef.current;
        if (!lines || !commitment || !desk) return;

        const talkingPoints = [...desk.querySelectorAll('.wb .tp')] as HTMLElement[];

        const play = () => {
            if (stepRef.current >= STEPS.length) {
                lines.innerHTML = '';
                commitment.classList.remove('v');
                stepRef.current = 0;
            }
            const step = STEPS[stepRef.current++]!;
            const row = document.createElement('div');
            row.className = 'ln';
            row.textContent = `Client: ${step.q}`;
            lines.appendChild(row);
            talkingPoints.forEach((node, index) => node.classList.toggle('hl', index === step.t));
            if (step.c) commitment.classList.add('v');
        };

        const reduced = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
        play();
        if (reduced) {
            play();
            return;
        }
        const timer = window.setInterval(play, 3400);
        return () => window.clearInterval(timer);
    }, []);

    return (
        <div className="stage" ref={stageRef}>
            <div className="desk" id="desk" aria-label="MeetSuite running on a video call" ref={deskRef}>
                <div className="tiles" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                </div>
                <div className="gl pb">
                    <span className="pd" aria-hidden="true" />
                    <span className="tbn st">Start</span>
                    <span className="tbn">Notes</span>
                    <span className="tbn">Agenda</span>
                    <span className="tbn rc">Consent notice sent</span>
                </div>
                <div className="gl win">
                    <div className="wh">
                        <span>Pricing review with Acme</span>
                        <span className="mu" style={{ fontSize: '.78rem', fontWeight: 500 }}>
                            Private to you
                        </span>
                    </div>
                    <div className="wb">
                        <div>
                            <h4>Live transcript</h4>
                            <div id="lines" ref={linesRef} aria-live="polite" aria-relevant="additions" />
                        </div>
                        <div>
                            <h4>Talking points</h4>
                            <div className="tp">Annual plan: two months free. Price holds through March 31.</div>
                            <div className="tp">Revised scope is drafted. Offer to send it by Friday.</div>
                            <div className="tp">Onboarding: kickoff call, then a 10-day setup checklist.</div>
                            <div className="cm" id="cm" ref={commitmentRef}>
                                Commitment logged: send revised scope by Friday
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}