import Link from 'next/link';
import { SITE_LINKS, externalLinkProps } from '@/lib/site-links';
import { DemoVideos } from '@/components/marketing/video-modal';
import { HeroDesk } from '@/components/marketing/hero-desk';
import { TourTabs } from '@/components/marketing/tour-tabs';
import { PricingToggle } from '@/components/marketing/pricing-toggle';
import { ContactForm, WaitlistForm } from '@/components/marketing/marketing-forms';

export function MarketingHome() {
    return (
        <main id="top">
            <section className="hero c">
                <div className="w">
                    <a className="badge in" href="#tour">
                        <b>New</b>Follow-ups that sound like you
                    </a>
                    <h1 className="in">Every client call, prepared and followed up</h1>
                    <p className="lead in">
                        MeetSuite builds your pre-call brief, keeps talking points and commitments in front of you
                        during the call, and drafts the follow-up before you’ve closed the tab.
                    </p>
                    <div className="cta in">
                        <Link className="btn p l" href="/signup">
                            Start free trial
                        </Link>
                        <a className="btn l" href="#demo">
                            <span className="tri" />
                            Watch the demo
                        </a>
                    </div>
                    <p className="note in">
                        <span>Free plan available. No credit card required.</span>{' '}
                        <span className="sep" aria-hidden="true">·</span>{' '}
                        <Link href="/download">Download the app</Link>
                    </p>
                    <HeroDesk />
                </div>
            </section>

            <div className="strip">
                <div className="w">
                    <p>Works alongside the call apps you already use</p>
                    <div className="lg">
                        <span>Zoom</span>
                        <span>Google Meet</span>
                        <span>Microsoft Teams</span>
                        <span>Slack (soon)</span>
                        <span>HubSpot (soon)</span>
                        <span>Gmail (soon)</span>
                    </div>
                </div>
            </div>

            <DemoVideos />

            <section id="features" className="alt c">
                <div className="w">
                    <h2 className="rv">Everything you need around the call</h2>
                    <p className="sub rv">
                        One workspace for preparing, staying sharp and following up, built for people who sell, advise
                        and deliver on calls.
                    </p>
                    <div className="gr">
                        <FeatureCard icon="doc" title="Pre-call briefs" text="Agenda, past notes and context on one page, with likely client questions and a draft answer for each." />
                        <FeatureCard icon="lay" title="Context packs and playbooks" text="Add proposals, pricing and email threads, then pick a playbook for discovery, pricing or renewal." />
                        <FeatureCard icon="msg" title="Private talking points" text="Short prompts and facts from your own material appear on your screen while you talk." />
                        <FeatureCard icon="chk" title="Commitment tracker" text="When you say “I’ll send that by Friday,” it’s logged so nothing you promised slips." />
                        <FeatureCard icon="mal" title="Follow-ups in your voice" text="Summary, action items and a draft email learned from your own writing, ready to review." />
                        <FeatureCard icon="shd" title="Consent and control" text="Show participants a consent notice, keep data in your account and delete any call anytime." />
                    </div>
                </div>
            </section>

            <section id="tour" className="c">
                <div className="w">
                    <h2 className="rv">A look inside the app</h2>
                    <p className="sub rv">The same calm, paper-like workspace before, during and after the call.</p>
                    <TourTabs />
                </div>
            </section>

            <section id="usecases" className="alt c">
                <div className="w">
                    <h2 className="rv">Built for people who work on calls</h2>
                    <div className="gr f4">
                        <FeatureCard icon="usr" title="Freelancers" text="Scope, price and follow up with clients without losing track of what you promised." />
                        <FeatureCard icon="rkt" title="Founders" text="Handle investor, customer and partner calls with the right facts at hand." />
                        <FeatureCard icon="bri" title="Consultants" text="Keep every engagement’s context and decisions organized across clients." />
                        <FeatureCard icon="gph" title="Sales teams" text="Prepare for discovery, pricing and renewal calls with shared playbooks." />
                    </div>
                    <div className="vsx">
                        <div className="cd no rv">
                            <h3>Without MeetSuite</h3>
                            <ul>
                                <li>Scramble through old emails before each call</li>
                                <li>Forget what you promised in the meeting</li>
                                <li>Write follow-ups hours or days later</li>
                                <li>Playbooks live in scattered documents</li>
                            </ul>
                        </div>
                        <div className="cd yes rv">
                            <h3>With MeetSuite</h3>
                            <ul>
                                <li>One-page brief ready before you join</li>
                                <li>Promises logged as they’re made</li>
                                <li>Follow-up drafted when the call ends</li>
                                <li>Shared playbooks for your whole team</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            <section id="trust" className="dk c">
                <div className="w">
                    <h2 className="rv">Built on consent and privacy</h2>
                    <p className="sub rv">
                        Client conversations are sensitive. MeetSuite is designed so you stay in control and everyone on
                        the call knows where they stand.
                    </p>
                    <div className="gr">
                        <FeatureCard icon="shd" title="Consent notice" text="Show participants a notice before capture starts, as your local rules require." dark />
                        <FeatureCard icon="lay" title="Private by default" text="Transcripts and notes stay in your own account. Nothing is shared unless you choose." dark />
                        <FeatureCard icon="chk" title="Delete anytime" text="Remove any call, transcript or recording with one click." dark />
                    </div>
                </div>
            </section>

            <section id="pricing" className="c">
                <div className="w">
                    <h2 className="rv">Simple, transparent pricing</h2>
                    <p className="sub rv">Start free and upgrade when MeetSuite becomes part of your routine.</p>
                    <PricingToggle />
                </div>
            </section>

            <section id="faq" className="alt c">
                <div className="w">
                    <h2 className="rv">Frequently asked questions</h2>
                    <div className="fq rv">
                        <Faq q="Does the other side know MeetSuite is running?" a="MeetSuite is not a hidden tool. It can show participants a consent notice, and you’re responsible for telling people about recording or transcription as your local law requires." />
                        <Faq q="Who can see my notes and transcripts?" a="Only you. They stay in your private account and you can delete any call at any time." />
                        <Faq q="Which call apps does it work with?" a="It runs on your desktop alongside Zoom, Google Meet and Microsoft Teams. Windows comes first, with Mac planned next." />
                        <Faq q="Can I try it before paying?" a="Yes. The free plan covers three calls a month with no card required." />
                        <Faq q="Can my team share playbooks?" a="Yes. The Team plan adds a shared playbook library, admin controls and a usage dashboard." />
                        <Faq q="How do I get support?" a="Use the contact form below. We reply within one business day." />
                    </div>
                </div>
            </section>

            <section id="contact" className="c">
                <div className="w">
                    <h2 className="rv">Contact us</h2>
                    <p className="sub rv">
                        Questions about plans, security or a team rollout? Send a message and we’ll get back to you.
                    </p>
                    <div className="ct">
                        <div className="ci rv">
                            <div>
                                <div className="mi">
                                    <svg className="ic">
                                        <use href="#mal" />
                                    </svg>
                                </div>
                                <p style={{ margin: 0 }}>
                                    <b>Email</b>
                                    <span>hello@meetsuite.example</span>
                                </p>
                            </div>
                            <div>
                                <div className="mi">
                                    <svg className="ic">
                                        <use href="#msg" />
                                    </svg>
                                </div>
                                <p style={{ margin: 0 }}>
                                    <b>Support</b>
                                    <span>We reply within one business day</span>
                                </p>
                            </div>
                            <div>
                                <div className="mi">
                                    <svg className="ic">
                                        <use href="#pin" />
                                    </svg>
                                </div>
                                <p style={{ margin: 0 }}>
                                    <b>Office</b>
                                    <span>Your city, country</span>
                                </p>
                            </div>
                            <div>
                                <b style={{ marginBottom: 10 }}>Follow us</b>
                                <div className="soc">
                                    <a {...externalLinkProps(SITE_LINKS.linkedin)} aria-label="LinkedIn">
                                        <svg className="ic">
                                            <use href="#li" />
                                        </svg>
                                    </a>
                                    <a {...externalLinkProps(SITE_LINKS.x)} aria-label="X">
                                        <svg className="ic">
                                            <use href="#xx" />
                                        </svg>
                                    </a>
                                    <a {...externalLinkProps(SITE_LINKS.youtube)} aria-label="YouTube">
                                        <svg className="ic">
                                            <use href="#yt" />
                                        </svg>
                                    </a>
                                    <a {...externalLinkProps(SITE_LINKS.instagram)} aria-label="Instagram">
                                        <svg className="ic">
                                            <use href="#ig" />
                                        </svg>
                                    </a>
                                </div>
                            </div>
                        </div>
                        <ContactForm />
                    </div>
                </div>
            </section>

            <section id="start" style={{ padding: 0 }}>
                <div className="band rv">
                    <h2>Ready for your next client call?</h2>
                    <p>Join the early access list and be first in when MeetSuite opens.</p>
                    <WaitlistForm />
                </div>
            </section>
        </main>
    );
}

function FeatureCard({
    icon,
    title,
    text,
    dark,
}: {
    icon: string;
    title: string;
    text: string;
    dark?: boolean;
}) {
    return (
        <div className={`cd rv${dark ? '' : ''}`}>
            <div className="mi">
                <svg className="ic">
                    <use href={`#${icon}`} />
                </svg>
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
        </div>
    );
}

function Faq({ q, a }: { q: string; a: string }) {
    return (
        <details>
            <summary>{q}</summary>
            <p>{a}</p>
        </details>
    );
}