export const runtime = 'edge';
import { getRequestContext } from '@cloudflare/next-on-pages';

const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'Content-Type',
	'Access-Control-Max-Age': '86400',
	'Content-Type': 'application/json'
};

// 上传完成后由前端调用的汇总 Bark 通知（一次上传合并成一条）
export async function POST(request) {
	const { env, ctx } = getRequestContext();

	if (!env.BARK_KEY) {
		return Response.json({ code: 200, success: false, message: 'BARK_KEY not set' }, { status: 200, headers: corsHeaders });
	}

	// 防滥用：仅允许本站页面来源触发通知
	const referer = request.headers.get('Referer') || '';
	const allowed = ['chengyaoimg.pages.dev', 'localhost', '127.0.0.1', '192.168'].some(h => referer.includes(h));
	if (!allowed) {
		return Response.json({ code: 403, success: false, message: 'Forbidden' }, { status: 403, headers: corsHeaders });
	}

	const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || request.socket.remoteAddress;
	const clientIp = ip ? ip.split(',')[0].trim() : 'IP not found';

	let { imgCount = 0, videoCount = 0, interfaceName = '' } = await request.json().catch(() => ({}));
	imgCount = Number(imgCount) || 0;
	videoCount = Number(videoCount) || 0;

	let totalText = '?';
	try {
		if (env.IMG) {
			const t = await env.IMG.prepare('SELECT COUNT(*) as total FROM imginfo').first();
			totalText = t.total;
		}
	} catch (e) { }

	const title = videoCount > 0
		? (imgCount > 0 ? '澄曜图床　有新图片/视频上传' : '澄曜图床　有新视频上传')
		: '澄曜图床　有新图片上传';
	const body = `上传成功 图片 ${imgCount}张 + 视频 ${videoCount}张　IP：${clientIp}　已托管 ${totalText}张图片　上传接口：${interfaceName}`;

	ctx.waitUntil(sendBark(env, { title, body }));

	return Response.json({ code: 200, success: true }, { status: 200, headers: corsHeaders });
}

// Bark 推送通知（BARK_KEY 未配置时静默跳过）
async function sendBark(env, { title, body }) {
	if (!env.BARK_KEY) return;
	try {
		await fetch('https://api.day.app/push', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				device_key: env.BARK_KEY,
				title: title,
				body: body,
				group: '澄曜图床',
				icon: 'https://chengyaoimg.pages.dev/logo.png'
			})
		});
	} catch (e) {
		console.error('Bark notify failed:', e.message);
	}
}
