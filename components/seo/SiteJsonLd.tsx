import { siteJsonLdGraph } from '@/lib/seo/json-ld';

export function SiteJsonLd({ nonce }: { nonce?: string }) {
    const graph = siteJsonLdGraph();
    return (
        <script
            nonce={nonce}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, '\\u003c') }}
        />
    );
}