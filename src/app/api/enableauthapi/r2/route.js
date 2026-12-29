export const runtime = 'edge';
import { getRequestContext } from '@cloudflare/next-on-pages';




export async function POST(request) {



	const { env, cf, ctx } = getRequestContext();

	if (!env.IMGRS) {
		return Response.json({
			status: 500,
			message: `IMGRS is not Set`,
			success: false
		}, {
			status: 500,
			headers: corsHeaders,
		})
	}




	const req_url = new URL(request.url);



	const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || request.socket.remoteAddress;
	const clientIp = ip ? ip.split(',')[0].trim() : 'IP not found';
	const Referer = request.headers.get('Referer') || "Referer";

	const formData = await request.formData();
	const fileType = formData.get('file').type;
	const filename = formData.get('file').name;
	const file = formData.get('file');

	const header = new Headers()
	header.set("content-type", fileType)
	header.set("content-length", `${file.size}`)


	const corsHeaders = {
		'Access-Control-Allow-Origin': '*',
		'Access-Control-Allow-Headers': 'Content-Type',
		'Access-Control-Max-Age': '86400', // 24 hours
		'Content-Type': 'application/json'
	};





	try {

		const object = await env.IMGRS.put(filename, file, {
			httpMetadata: header
		})

		if (object === null) {
			return Response.json({
				status: 404,
				message: ` ${error.message}`,
				success: false
			}
				, {
					status: 404,
					headers: corsHeaders,
				})
		}

		const data = {
			"url": `${req_url.origin}/api/rfile/${filename}`,
			"code": 200,
			"name": filename
		}

		// Bark 通知（fire-and-forget，不阻塞上传响应）
		try {
			let totalText = '?';
			try {
				if (env.IMG) {
					const t = await env.IMG.prepare('SELECT COUNT(*) as total FROM imginfo').first();
					totalText = t.total;
				}
			} catch (e) { }
			const isVideo = fileType.startsWith('video/');
			const barkTitle = isVideo ? '澄曜图床　有新视频上传' : '澄曜图床　有新图片上传';
			const barkBody = `上传成功 1张：${filename || '图片'}　IP：${clientIp}　已托管 ${totalText}张图片　上传接口：R2`;
			ctx.waitUntil(sendBark(env, { title: barkTitle, body: barkBody }));
		} catch (e) { }

		if (!env.IMG) {
			data.env_img = "null"
			return Response.json({
				...data,
				msg: "1"
			}, {
				status: 200,
				headers: corsHeaders,
			})
		} else {
			try {
				const rating_index = await getRating(env, `${req_url.origin}/api/rfile/${filename}`);
				const nowTime = await get_nowTime()
				await insertImageData(env.IMG, `/rfile/${filename}`, Referer, clientIp, rating_index, nowTime);

				return Response.json({
					...data,
					msg: "2",
					Referer: Referer,
					clientIp: clientIp,
					rating_index: rating_index,
					nowTime: nowTime
				}, {
					status: 200,
					headers: corsHeaders,
				})


			} catch (error) {
				console.log(error);
				await insertImageData(env.IMG, `/rfile/${filename}`, Referer, clientIp, -1, nowTime);


				return Response.json({
					"msg": error.message
				}, {
					status: 500,
					headers: corsHeaders,
				})
			}
		}




	} catch (error) {
		return Response.json({
			status: 500,
			message: ` ${error.message}`,
			success: false
		}, {
			status: 500,
			headers: corsHeaders,
		})
	}

}






async function insertImageData(env, src, referer, ip, rating, time) {
	try {
		const instdata = await env.prepare(
			`INSERT INTO imginfo (url, referer, ip, rating, total, time)
           VALUES ('${src}', '${referer}', '${ip}', ${rating}, 1, '${time}')`
		).run()
	} catch (error) {

	};
}



async function get_nowTime() {
	const options = {
		timeZone: 'Asia/Shanghai',
		year: 'numeric',
		month: 'long',
		day: 'numeric',
		hour12: false,
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit'
	};
	const timedata = new Date();
	const formattedDate = new Intl.DateTimeFormat('zh-CN', options).format(timedata);

	return formattedDate

}



async function getRating(env, url) {

	try {
		const apikey = env.ModerateContentApiKey
		const ModerateContentUrl = apikey ? `https://api.moderatecontent.com/moderate/?key=${apikey}&` : ""

		const ratingApi = env.RATINGAPI ? `${env.RATINGAPI}?` : ModerateContentUrl;

		if (ratingApi) {
			const res = await fetch(`${ratingApi}url=${url}`);
			const data = await res.json();
			const rating_index = data.hasOwnProperty('rating_index') ? data.rating_index : -1;

			// return data;
			return rating_index;
		} else {
			return 0
		}


	} catch (error) {
		return error
	}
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
