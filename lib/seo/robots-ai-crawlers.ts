export const AI_TRAINING_CRAWLER_USER_AGENTS = [
    'GPTBot',
    'ChatGPT-User',
    'Google-Extended',
    'ClaudeBot',
    'anthropic-ai',
    'CCBot',
] as const;

export function shouldDisallowAiTrainingCrawlers(): boolean {
    const raw = process.env.SEO_DISALLOW_AI_TRAINING_CRAWLERS?.trim().toLowerCase();
    return raw === '1' || raw === 'true' || raw === 'yes';
}

export function aiTrainingCrawlerRobotsRules(
    disallowPaths: readonly string[],
): { userAgent: string; allow: string; disallow: string[] }[] {
    if (!shouldDisallowAiTrainingCrawlers()) {
        return [];
    }
    const disallow = [...disallowPaths];
    return AI_TRAINING_CRAWLER_USER_AGENTS.map((userAgent) => ({
        userAgent,
        allow: '/',
        disallow,
    }));
}