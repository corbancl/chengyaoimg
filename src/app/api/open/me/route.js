export const runtime = 'edge';
import { getRequestContext } from '@cloudflare/next-on-pages';

const DEFAULT_MAX_SIZE = 10 * 1024 * 1024;

function buildCors(env, origin) {
	const raw = (env.OPEN_API_CORS_ORIGINS || '').trim();
	let allow = '*';
	if (raw && raw !== '*') {
		const list = raw.split(',').map(s => s.trim()).filter(Boolean);
		allow = list.includes(origin) ? origin : '';
	}
	return {
		'Access-Control-Allow-Origin': allow || 'null',
		'Access-Control-Allow-Headers': 'Content-Type, X-API-Key, Authorization',
		'Access-Control-Allow-Methods': 'POST, DELETE, GET, OPTIONS',
		'Access-Control-Max-Age': '86400',
		'Content-Type': 'application/json'
	};
}

function fail(cors, status, message) {
	return Response.json({ success: false, code: status, message }, { status, headers: cors });
}

export async function OPTIONS(request) {
	const { env } = getRequestContext();
	const origin = request.headers.get('Origin') || '';
	return new Response(null, { status: 204, headers: buildCors(env, origin) });
}

export async function GET(request) {
	const { env } = getRequestContext();
	const origin = request.headers.get('Origin') || '';
	const cors = buildCors(env, origin);

	if (!env.OPEN_API_KEY) {
		return fail(cors, 500, '开放 API 未配置（缺少 OPEN_API_KEY 环境变量）');
	}

	const headerKey = request.headers.get('X-API-Key')
		|| (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
	if (headerKey !== env.OPEN_API_KEY) {
		return fail(cors, 401, 'API Key 无效，请在请求头携带 X-API-Key');
	}

	const ip = (request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '').split(',')[0].trim() || 'unknown';
	let used = 0;
	if (env.IMG) {
		try {
			const today = new Date().toISOString().slice(0, 10);
			const row = await env.IMG.prepare(
				'SELECT COUNT(*) as n FROM open_api_log WHERE ip = ? AND time LIKE ?'
			).bind(ip, today + '%').first();
			used = row ? row.n : 0;
		} catch (e) { /* 表未建 */ }
	}

	return Response.json({
		success: true,
		code: 200,
		data: {
			daily_used: used,
			max_size: Number(env.OPEN_API_MAX_SIZE) || DEFAULT_MAX_SIZE
		}
	}, { status: 200, headers: cors });
}
