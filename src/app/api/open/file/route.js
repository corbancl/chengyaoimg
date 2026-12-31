export const runtime = 'edge';
import { getRequestContext } from '@cloudflare/next-on-pages';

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

async function handleDelete(request) {
	const { env } = getRequestContext();
	const origin = request.headers.get('Origin') || '';
	const cors = buildCors(env, origin);

	if (!env.OPEN_API_KEY) {
		return fail(cors, 500, '开放 API 未配置（缺少 OPEN_API_KEY 环境变量）');
	}
	if (!env.IMG || !env.IMGRS) {
		return fail(cors, 500, '图床存储未配置');
	}

	const headerKey = request.headers.get('X-API-Key')
		|| (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
	if (headerKey !== env.OPEN_API_KEY) {
		return fail(cors, 401, 'API Key 无效，请在请求头携带 X-API-Key');
	}

	let token = new URL(request.url).searchParams.get('token') || '';
	if (!token && request.method === 'POST') {
		try {
			const ct = request.headers.get('content-type') || '';
			if (ct.includes('application/json')) {
				const body = await request.json();
				token = body.token || '';
			} else {
				const fd = await request.formData();
				token = fd.get('token') || '';
			}
		} catch (e) { }
	}
	if (!token) {
		return fail(cors, 400, '缺少删除令牌 token');
	}

	try {
		const row = await env.IMG.prepare(
			'SELECT filename FROM open_files WHERE delete_token = ?'
		).bind(token).first();
		if (!row) {
			return fail(cors, 404, '删除令牌无效或文件不存在');
		}
		const filename = row.filename;
		await env.IMGRS.delete(filename);
		await env.IMG.prepare('DELETE FROM open_files WHERE delete_token = ?').bind(token).run();
		await env.IMG.prepare('DELETE FROM imginfo WHERE url = ?').bind(`/rfile/${filename}`).run();

		return Response.json({
			success: true,
			code: 200,
			message: '删除成功',
			data: { name: filename }
		}, { status: 200, headers: cors });
	} catch (e) {
		return fail(cors, 500, '删除失败，请稍后重试');
	}
}

export async function DELETE(request) {
	return handleDelete(request);
}

export async function POST(request) {
	return handleDelete(request);
}
