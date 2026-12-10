import { pilotFetch } from "@/lib/pilotFetch";
import { getActiveAccessToken, verifySameOriginAndCsrf } from '@/lib/studioServer';
import { getBackendApiBase } from '@/lib/cmsApi';
import { CORE_V2_PREVIEW } from '@/lib/catalogMode';

const routes = new Map([
    ['overview', 'GET'],
    ['attendance/mark', 'POST'],
    ['attendance/export', 'GET'],
]);

async function send(request, context) {
    const { path } = await context.params;
    const endpoint = path.join('/');
    if (!CORE_V2_PREVIEW || routes.get(endpoint) !== request.method) {
        return Response.json({ detail: 'Unknown Campus route.' }, { status: 404 });
    }
    const base = (process.env.PATHUP_V2_CAMPUS_API_URL || getBackendApiBase()).replace(/\/$/, '');
    const rehearsalCampus = process.env.PATHUP_V2_PRIVATE_PILOT === 'rehearsal' &&
        base === 'http://127.0.0.1:18201/api';
    if (!rehearsalCampus && !['http://127.0.0.1:18101/api', 'http://127.0.0.1:18100/api'].includes(base)) {
        return Response.json({ detail: 'The isolated Campus backend is unavailable.' }, { status: 503 });
    }
    const { access, csrf } = await getActiveAccessToken();
    if (!access) return Response.json({ detail: 'Sign in to access Campus attendance.' }, { status: 401 });
    const headers = { Authorization: `Bearer ${access}` };
    let body;
    if (request.method === 'POST') {
        if (!csrf || !request.headers.get('x-pathup-studio-csrf') || !verifySameOriginAndCsrf(request, csrf).ok) {
            return Response.json({ detail: 'The attendance request did not pass CSRF checks.' }, { status: 403 });
        }
        headers['Content-Type'] = 'application/json';
        body = await request.text();
        if (body.length > 140000) return Response.json({ detail: 'Attendance request is too large.' }, { status: 413 });
    }
    try {
        const upstream = await pilotFetch(`${base}/campus/${endpoint}/${new URL(request.url).search}`, {
            method: request.method, headers, body, cache: 'no-store', redirect: 'manual',
        });
        const outputHeaders = { 'Cache-Control': 'private, no-store',
            'Content-Type': upstream.headers.get('Content-Type') || 'application/json' };
        if (endpoint === 'attendance/export' && upstream.ok) {
            outputHeaders['Content-Disposition'] = 'attachment; filename="attendance.csv"';
        }
        return new Response(upstream.body, { status: upstream.status, headers: outputHeaders });
    } catch {
        return Response.json({ detail: 'Campus attendance is temporarily unavailable.' }, { status: 503 });
    }
}

export const GET = send;
export const POST = send;
