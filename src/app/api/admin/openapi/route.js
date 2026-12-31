export const runtime = 'edge';
import { getRequestContext } from '@cloudflare/next-on-pages';

function maskKey(key) {
	if (!key) return '';
	if (key.length <= 8) return '****';
	return `${key.slice(0, 4)}****${key.slice(-4)}`;
}

export async function GET() {
	const { env } = getRequestContext();
	const key = env.OPEN_API_KEY || '';

	let tablesReady = false;
	let fileCount = 0;
	let todayCount = 0;
	if (env.IMG) {
		try {
			const r = await env.IMG.prepare('SELECT COUNT(*) as n FROM open_files').first();
			fileCount = r ? r.n : 0;
			const today = new Date().toISOString().slice(0, 10);
			const t = await env.IMG.prepare(
				'SELECT COUNT(*) as n FROM open_api_log WHERE time LIKE ?'
			).bind(today + '%').first();
			todayCount = t ? t.n : 0;
			tablesReady = true;
		} catch (e) {
			tablesReady = false;
		}
	}

	return Response.json({
		success: true,
		code: 200,
		data: {
			configured: !!key,
			key_masked: maskKey(key),
			key: key, // 明文仅返回给已登录管理员，用于文档页一键复制
			cors_origins: env.OPEN_API_CORS_ORIGINS || '*',
			max_size: Number(env.OPEN_API_MAX_SIZE) || 10 * 1024 * 1024,
			tables_ready: tablesReady,
			file_count: fileCount,
			today_count: todayCount
		}
	});
}
