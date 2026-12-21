const DEV_ORIGIN_PATTERNS = [
    /^http:\/\/localhost:\d+$/,
    /^http:\/\/127\.0\.0\.1:\d+$/,
    /^http:\/\/\[::1\]:\d+$/,
];

export function isAllowedDevCorsOrigin(origin: string | null): boolean {
    if (!origin) return false;
    return DEV_ORIGIN_PATTERNS.some((re) => re.test(origin));
}

export function corsHeadersForRequest(request: Request): HeadersInit | null {
    const origin = request.headers.get('origin');
    if (!isAllowedDevCorsOrigin(origin)) return null;
    return {
        'Access-Control-Allow-Origin': origin!,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
    };
}