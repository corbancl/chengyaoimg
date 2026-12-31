export const runtime = 'edge';
import { getRequestContext } from '@cloudflare/next-on-pages';

const DEFAULT_MAX_SIZE = 10 * 1024 * 1024; // 10MB

// 允许的图片类型 → 扩展名（禁 svg/html，防 XSS）
const ALLOWED_TYPES = {
	'image/jpeg': 'jpg',
	'image/png': 'png',
	'image/gif': 'gif',
	'image/webp': 'webp',
	'image/bmp': 'bmp',
	'image/avif': 'avif'
};

// 构造 CORS 头：OPEN_API_CORS_ORIGINS 配置了就按白名单，否则 *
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

export async function POST(request) {
	const { env } = getRequestContext();
	const origin = request.headers.get('Origin') || '';
	const cors = buildCors(env, origin);

	if (!env.OPEN_API_KEY) {
		return fail(cors, 500, '开放 API 未配置（缺少 OPEN_API_KEY 环境变量）');
	}
	if (!env.IMGRS) {
		return fail(cors, 500, '图床存储未配置（缺少 R2 绑定 IMGRS）');
	}

	// 解析表单（兼容 fetch 和表单直传）
	let formData;
	try {
		formData = await request.formData();
	} catch (e) {
		return fail(cors, 400, '请求格式错误，请使用 multipart/form-data 上传文件');
	}

	// 鉴权：优先请求头 X-API-Key / Authorization: Bearer，其次表单字段 key
	const headerKey = request.headers.get('X-API-Key')
		|| (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
	const key = headerKey || (formData.get('key') || '');
	if (key !== env.OPEN_API_KEY) {
		return fail(cors, 401, 'API Key 无效，请在请求头携带 X-API-Key');
	}

	// 文件校验
	const file = formData.get('file');
	if (!file || typeof file === 'string') {
		return fail(cors, 400, '缺少文件字段 file');
	}
	const ext = ALLOWED_TYPES[file.type];
	if (!ext) {
		return fail(cors, 400, `不支持的文件类型（${file.type || '未知'}），仅支持 jpg/png/gif/webp/bmp/avif 图片`);
	}
	const maxSize = Number(env.OPEN_API_MAX_SIZE) || DEFAULT_MAX_SIZE;
	if (file.size > maxSize) {
		const mb = (maxSize / 1024 / 1024).toFixed(0);
		return fail(cors, 413, `文件超出大小限制（最大 ${mb}MB）`);
	}

	// 不限上传次数（仅保留日志统计）
	const ip = (request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '').split(',')[0].trim() || 'unknown';
	const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

	// 生成唯一文件名
	const filename = `open-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

	try {
		const header = new Headers();
		header.set('content-type', file.type);
		header.set('content-length', `${file.size}`);
		await env.IMGRS.put(filename, file, { httpMetadata: header });

		const url = `${new URL(request.url).origin}/api/rfile/${filename}`;
		const deleteToken = crypto.randomUUID().replace(/-/g, '');

		// 写统计/删除映射（表未建 → 忽略，不影响上传）
		if (env.IMG) {
			try {
				await env.IMG.prepare(
					'INSERT INTO imginfo (url, referer, ip, rating, total, time) VALUES (?, ?, ?, ?, 1, ?)'
				).bind(`/rfile/${filename}`, origin || 'open-api', ip, 0, nowIso).run();
				await env.IMG.prepare(
					'INSERT OR REPLACE INTO open_files (filename, delete_token, created_at) VALUES (?, ?, ?)'
				).bind(filename, deleteToken, nowIso).run();
				await env.IMG.prepare(
					'INSERT INTO open_api_log (ip, filename, size, status, time) VALUES (?, ?, ?, ?, ?)'
				).bind(ip, filename, file.size, 'success', nowIso).run();
			} catch (e) { /* 表未建 */ }
		}

		return Response.json({
			success: true,
			code: 200,
			message: '上传成功',
			data: {
				url,
				name: filename,
				type: file.type,
				size: file.size,
				delete_token: deleteToken
			}
		}, { status: 200, headers: cors });
	} catch (e) {
		return fail(cors, 500, '上传失败，请稍后重试');
	}
}
