'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

type SessionSummary = { email: string; name: string } | null;

export function MarketingChrome({
    children,
    session,
}: {
    children: React.ReactNode;
    session: SessionSummary;
}) {
    const pathname = usePathname();
    const router = useRouter();
    const [mobileOpen, setMobileOpen] = useState(false);
    const isHome = pathname === '/';

    useEffect(() => {
        document.documentElement.classList.add('js');
    }, []);

    useEffect(() => {
        const header = document.querySelector('header');
        const bar = document.querySelector('.bar');
        const top = document.querySelector('.top');
        const onScroll = () => {
            header?.classList.toggle('s', window.scrollY > 8);
            top?.classList.toggle('v', window.scrollY > 700);
            const m = document.documentElement.scrollHeight - window.innerHeight;
            if (bar instanceof HTMLElement) {
                bar.style.width = `${m > 0 ? (window.scrollY / m) * 100 : 0}%`;
            }
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        if (!isHome) return;
        const links = [...document.querySelectorAll('.links>a,.dd>a')] as HTMLAnchorElement[];
        const sections = [...document.querySelectorAll('section[id]')];
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const id = entry.target.id;
                        links.forEach((a) => a.classList.toggle('on', a.hash === `#${id}`));
                    }
                });
            },
            { rootMargin: '-45% 0px -50% 0px' },
        );
        sections.forEach((s) => observer.observe(s));
        return () => observer.disconnect();
    }, [isHome]);

    useEffect(() => {
        const nodes = [...document.querySelectorAll('.rv')];
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('v');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.1 },
        );
        nodes.forEach((node, index) => {
            if (node instanceof HTMLElement) node.style.transitionDelay = `${(index % 3) * 90}ms`;
            observer.observe(node);
        });
        return () => observer.disconnect();
    });

    const toggleTheme = () => {
        const root = document.documentElement;
        const current =
            root.dataset.theme ||
            (window.matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
        root.dataset.theme = current === 'dark' ? 'light' : 'dark';
    };

    async function headerCtaClick(e: React.MouseEvent<HTMLAnchorElement>) {
        if (!session) return;
        if (e.currentTarget.dataset.out === '1') {
            e.preventDefault();
            await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
            router.refresh();
            router.push('/');
        }
    }

    return (
        <>
            <div className="bar" />
            <div className="ann">
                Early access is open for MeetSuite.{' '}
                <a href={isHome ? '#start' : '/#start'}>Join the waitlist</a>
            </div>
            <header>
                <nav className="w" aria-label="Main">
                    <Link className="logo" href="/#top">
                        <span className="mk" />
                        MeetSuite
                    </Link>
                    <div className={`links${mobileOpen ? ' o' : ''}`} id="links">
                        <div className="dd">
                            <a href={isHome ? '#features' : '/#features'}>Product</a>
                            <div className="menu">
                                <a href={isHome ? '#features' : '/#features'}>
                                    <div className="mi">
                                        <svg className="ic">
                                            <use href="#doc" />
                                        </svg>
                                    </div>
                                    <div>
                                        <b>Pre-call briefs</b>
                                        <span>Walk in with context and likely questions.</span>
                                    </div>
                                </a>
                                <a href={isHome ? '#tour' : '/#tour'}>
                                    <div className="mi">
                                        <svg className="ic">
                                            <use href="#msg" />
                                        </svg>
                                    </div>
                                    <div>
                                        <b>Live talking points</b>
                                        <span>Prompts from your own material, visible only to you.</span>
                                    </div>
                                </a>
                                <a href={isHome ? '#tour' : '/#tour'}>
                                    <div className="mi">
                                        <svg className="ic">
                                            <use href="#mal" />
                                        </svg>
                                    </div>
                                    <div>
                                        <b>Follow-ups</b>
                                        <span>Summaries, tasks and draft emails after every call.</span>
                                    </div>
                                </a>
                                <Link href="/download">
                                    <div className="mi">
                                        <svg className="ic">
                                            <use href="#dl" />
                                        </svg>
                                    </div>
                                    <div>
                                        <b>Download the app</b>
                                        <span>MeetSuite for Windows, next to your call.</span>
                                    </div>
                                </Link>
                            </div>
                        </div>
                        <a href={isHome ? '#demo' : '/#demo'}>Demo</a>
                        <a href={isHome ? '#usecases' : '/#usecases'}>Use cases</a>
                        <a href={isHome ? '#trust' : '/#trust'}>Security</a>
                        <a href={isHome ? '#pricing' : '/#pricing'}>Pricing</a>
                        <a href={isHome ? '#contact' : '/#contact'}>Contact</a>
                        <Link className="mo" href="/login">
                            Sign in
                        </Link>
                        <Link
                            className="mo p"
                            href={session ? '/' : '/signup'}
                            data-out={session ? '1' : undefined}
                            onClick={headerCtaClick}
                        >
                            {session ? 'Sign out' : 'Start free trial'}
                        </Link>
                    </div>
                    <div className="act">
                        <button type="button" className="sq tt" aria-label="Toggle theme" onClick={toggleTheme}>
                            ◐
                        </button>
                        <Link
                            className="btn gh"
                            id="si"
                            href={session ? '/account' : '/login'}
                        >
                            {session ? 'Dashboard' : 'Sign in'}
                        </Link>
                        <Link
                            className="btn p"
                            id="ct2"
                            href={session ? '/' : '/signup'}
                            data-out={session ? '1' : undefined}
                            onClick={headerCtaClick}
                        >
                            {session ? 'Sign out' : 'Start free trial'}
                        </Link>
                        <button
                            type="button"
                            className="sq hb"
                            aria-label="Menu"
                            aria-expanded={mobileOpen}
                            onClick={() => setMobileOpen((open) => !open)}
                        >
                            ☰
                        </button>
                    </div>
                </nav>
            </header>
            {children}
            <button
                type="button"
                className="top"
                aria-label="Back to top"
                onClick={() => window.scrollTo({ top: 0 })}
            >
                ↑
            </button>
        </>
    );
}