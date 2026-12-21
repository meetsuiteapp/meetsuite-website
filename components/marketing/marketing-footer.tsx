import Link from 'next/link';
import { SITE_LINKS, externalLinkProps } from '@/lib/site-links';

export function MarketingFooter() {
    return (
        <footer>
            <div className="w">
                <div className="fg">
                    <div>
                        <Link className="logo" href="/#top">
                            <span className="mk" />
                            MeetSuite
                        </Link>
                        <p className="mu" style={{ margin: '14px 0 16px', maxWidth: '20em', fontSize: '.93rem' }}>
                            The copilot for client calls: prepared before, on track during, followed up after.
                        </p>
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
                    <div>
                        <h5>Product</h5>
                        <a className="l" href="/#features">
                            Features
                        </a>
                        <a className="l" href="/#tour">
                            App tour
                        </a>
                        <a className="l" href="/#pricing">
                            Pricing
                        </a>
                        <a className="l" href="/#demo">
                            Demo videos
                        </a>
                        <Link className="l" href="/download">
                            Download
                        </Link>
                    </div>
                    <div>
                        <h5>Company</h5>
                        <Link className="l" href="/about">
                            About
                        </Link>
                        <a className="l" {...externalLinkProps(SITE_LINKS.careers)}>
                            Careers
                        </a>
                        <a className="l" href="/#contact">
                            Contact
                        </a>
                    </div>
                    <div>
                        <h5>Resources</h5>
                        <a className="l" href="/#faq">
                            FAQ
                        </a>
                        <Link className="l" href="/blog">
                            Blog
                        </Link>
                        <a className="l" href={SITE_LINKS.help}>
                            Help center
                        </a>
                    </div>
                    <div>
                        <h5>Legal</h5>
                        <Link className="l" href="/legal#privacy">
                            Privacy policy
                        </Link>
                        <Link className="l" href="/legal#terms">
                            Terms of service
                        </Link>
                        <a className="l" href="/#trust">
                            Security
                        </a>
                    </div>
                </div>
                <div className="cp">
                    <span>© 2026 MeetSuite. All rights reserved.</span>
                    <span>Made for people who work on calls.</span>
                </div>
            </div>
        </footer>
    );
}