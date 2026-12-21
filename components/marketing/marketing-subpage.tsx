import { MarketingChrome } from '@/components/marketing/marketing-chrome';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { getWebSessionUser } from '@/lib/web-session';

/**
 * Shared shell for content pages (About, Legal, Blog, Download): the site header and footer around a
 * left-aligned page on the same container as the rest of the site. `lead` is the intro line under the title.
 * Pass `bare` when the page lays out its own sections (cards, grids) instead of running prose.
 */
export async function MarketingSubpage({
    title,
    lead,
    bare = false,
    children,
}: {
    title: string;
    lead?: string;
    bare?: boolean;
    children: React.ReactNode;
}) {
    const user = await getWebSessionUser();
    const session = user
        ? { email: user.email, name: user.name ?? user.email.split('@')[0] }
        : null;

    return (
        <MarketingChrome session={session}>
            <main className="sp">
                <div className="w">
                    <h1 className="rv v">{title}</h1>
                    {lead && <p className="sp-lead rv v">{lead}</p>}
                    {bare ? children : <div className="sp-body rv v">{children}</div>}
                </div>
            </main>
            <MarketingFooter />
        </MarketingChrome>
    );
}
