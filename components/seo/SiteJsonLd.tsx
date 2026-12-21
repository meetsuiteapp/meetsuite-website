import { siteJsonLdGraph } from '@/lib/seo/json-ld';

export function SiteJsonLd() {
    const graph = siteJsonLdGraph();
    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
        />
    );
}