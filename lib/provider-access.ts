import { NextResponse } from 'next/server';
import { prisma } from './prisma';
import { sharedRateLimit } from './rate-limit';
import { ACTIVE_MAX_MS, ANALYSIS_WINDOW_MS, MEETING_ID_PATTERN, RESERVATION_TTL_MS } from './meeting-lifecycle';

type Feature = 'speech' | 'answer' | 'translation' | 'analysis';

/**
 * Provider calls cost money, so in production every one must name the exact meeting (header
 * x-meetsuite-meeting-id) that this account owns and that is in a state allowing the feature:
 *   speech (credential issue/refresh): reserved (just starting, not expired) or active
 *   answer / translation:              active
 *   analysis (post-call):              active, or completed within the analysis window
 */
async function meetingAccessDenied(email: string, feature: Feature, meetingId: string | null | undefined): Promise<NextResponse | null> {
    if (process.env.NODE_ENV !== 'production') return null;
    if (!meetingId || !MEETING_ID_PATTERN.test(meetingId)) return NextResponse.json({ error: 'Start a meeting from the MeetSuite app before using this feature.' }, { status: 402 });
    try {
        const meeting = await prisma.callSession.findFirst({
            where: { desktopSessionId: meetingId, user: { email } },
            select: { status: true, startedAt: true, activatedAt: true },
        });
        if (meeting) {
            const now = Date.now();
            const liveSince = (meeting.activatedAt ?? meeting.startedAt).getTime();
            const allowed =
                (feature === 'speech' && meeting.status === 'reserved' && meeting.startedAt.getTime() > now - RESERVATION_TTL_MS) ||
                ((feature === 'speech' || feature === 'answer' || feature === 'translation') && meeting.status === 'active' && liveSince > now - ACTIVE_MAX_MS) ||
                (feature === 'analysis' && (meeting.status === 'active' || meeting.status === 'completed') && liveSince > now - ANALYSIS_WINDOW_MS);
            if (allowed) return null;
        }
    } catch {
        return NextResponse.json({ error: 'Could not verify your meeting. Please try again.' }, { status: 503 });
    }
    return NextResponse.json({ error: 'This meeting is not active. Start a meeting from the MeetSuite app.' }, { status: 402 });
}

/** Bound paid provider calls per account and per meeting, across all deployed instances. */
export async function providerAccess(email: string, feature: Feature, meetingId?: string | null) {
    const limits = { speech: 12, answer: 60, translation: 90, analysis: 24 };
    const result = await sharedRateLimit(`provider:${feature}:${email}`, limits[feature], 60_000);
    if (!result.ok) return NextResponse.json({ error: 'Request limit reached. Please try again shortly.' }, { status: 429, headers: { 'Retry-After': String(result.retryAfterSec) } });
    const denied = await meetingAccessDenied(email, feature, meetingId);
    if (denied) return denied;
    if (meetingId && process.env.NODE_ENV === 'production') {
        const perMeeting = await sharedRateLimit(`provider-meeting:${feature}:${meetingId}`, limits[feature], 60_000);
        if (!perMeeting.ok) return NextResponse.json({ error: 'Request limit reached. Please try again shortly.' }, { status: 429, headers: { 'Retry-After': String(perMeeting.retryAfterSec) } });
    }
    return null;
}
