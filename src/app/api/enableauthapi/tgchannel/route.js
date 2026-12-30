export const runtime = 'edge';
import { getRequestContext } from '@cloudflare/next-on-pages';



const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'Content-Type',
	'Access-Control-Max-Age': '86400', // 24 hours
	'Content-Type': 'application/json'
};

export async function POST(request) {
	const { env, cf, ctx } = getRequestContext();
	
	if (!env.TG_BOT_TOKEN || !env.TG_CHAT_ID) {
		return Response.json({
			status: 500,
			message: `TG_BOT_TOKEN or TG_CHAT_ID is not Set`,
			success: false
		}, {
			status: 500,
			headers: corsHeaders,
		})
	}

	const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || request.socket.remoteAddress;
	const clientIp = ip ? ip.split(',')[0].trim() : 'IP not found';
	const Referer = request.headers.get('Referer') || "Referer";

	const formData = await request.formData();
	const fileType = formData.get('file').type;

	const req_url = new URL(request.url);

	const fileTypeMap = {
		'image/': { url: 'sendPhoto', type: 'photo' },
		'video/': { url: 'sendVideo', type: 'video' },
		'audio/': { url: 'sendAudio', type: 'audio' },
		'application/pdf': { url: 'sendDocument', type: 'document' }
	};

	let defaultType = { url: 'sendDocument', type: 'document' };

	// GIF 必须走 sendAnimation 才能保留动图；
	// sendPhoto 只处理静态图片，GIF 会被 Telegram 服务端转换成 JPEG 静态图
	const animatedTypes = {
		'image/gif': { url: 'sendAnimation', type: 'animation' }
	};

	const { url: endpoint, type: fileTypevalue } = animatedTypes[fileType]
		|| (Object.keys(fileTypeMap).find(key => fileType.startsWith(key))
			? fileTypeMap[Object.keys(fileTypeMap).find(key => fileType.startsWith(key))]
			: defaultType);


	const up_url = `https://api.telegram.org/bot${env.TG_BOT_TOKEN}/${endpoint}`;
	let newformData = new FormData();
	newformData.append("chat_id", env.TG_CHAT_ID);
	newformData.append(fileTypevalue, formData.get('file'));

	try {
		const res_img = await fetch(up_url, {
			method: "POST",
			headers: {
				"User-Agent": " Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36 Edg/121.0.0.0"
			},
			body: newformData,
		});


		let responseData = await res_img.json();
		const fileData = await getFile(responseData);

		// Telegram 返回失败或无法识别文件类型 → 友好中文提示（不再访问 null.file_id）
		if (!fileData) {
			return Response.json({
				status: 500,
				message: '未能识别文件类型，请更换后重试',
				success: false
			}, {
				status: 500,
				headers: corsHeaders,
			});
		}
		if (fileData.error) {
			return Response.json({
				status: 500,
				message: mapTgError(fileData.error_code, fileData.description),
				success: false
			}, {
				status: 500,
				headers: corsHeaders,
			});
		}

		const data = {
			"url": `${req_url.origin}/api/cfile/${fileData.file_id}`,
			"code": 200,
			"name": fileData.file_name,
			"mediaType": fileData.mime_type && fileData.mime_type.startsWith('video/') ? 'video' : 'image'
		}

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
				const rating_index = await getRating(env, `${fileData.file_id}`);
				const nowTime = await get_nowTime()
				await insertImageData(env.IMG, `/cfile/${fileData.file_id}`, Referer, clientIp, rating_index, nowTime);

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
				await insertImageData(env.IMG, `/cfile/${fileData.file_id}`, Referer, clientIp, -1, nowTime);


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

async function getFile_path(env, file_id) {
	try {
		const url = `https://api.telegram.org/bot${env.TG_BOT_TOKEN}/getFile?file_id=${file_id}`;
		const res = await fetch(url, {
			method: 'GET',
			headers: {
				"User-Agent": " Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome"
			},
		})

		let responseData = await res.json();

		if (responseData.ok) {
			const file_path = responseData.result.file_path
			return file_path
		} else {
			return "error";
		}
	} catch (error) {
		return "error";

	}
}

const getFile = async (response) => {
	try {
		if (!response.ok) {
			// 透出 Telegram 真实错误，供前端映射为中文提示
			return {
				error: true,
				error_code: response.error_code,
				description: response.description || 'Telegram 返回错误'
			};
		}

		const getFileDetails = (file) => ({
			file_id: file.file_id,
			file_name: file.file_name || file.file_unique_id,
			mime_type: file.mime_type || null
		});

		if (response.result.photo) {
			const largestPhoto = response.result.photo.reduce((prev, current) =>
				(prev.file_size > current.file_size) ? prev : current
			);
			return getFileDetails(largestPhoto);
		}

		if (response.result.video) {
			return getFileDetails(response.result.video);
		}

		if (response.result.document) {
			return getFileDetails(response.result.document);
		}

		if (response.result.animation) {
			return getFileDetails(response.result.animation);
		}

		return null;
	} catch (error) {
		console.error('Error getting file id:', error.message);
		return null;
	}
};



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
		const file_path = await getFile_path(env, url);

		const apikey = env.ModerateContentApiKey
		const ModerateContentUrl = apikey ? `https://api.moderatecontent.com/moderate/?key=${apikey}&` : ""

		const ratingApi = env.RATINGAPI ? `${env.RATINGAPI}?` : ModerateContentUrl;

		if (ratingApi) {
			const res = await fetch(`${ratingApi}url=https://api.telegram.org/file/bot${env.TG_BOT_TOKEN}/${file_path}`);
			const data = await res.json();
			const rating_index = data.hasOwnProperty('rating_index') ? data.rating_index : -1;

			return rating_index;
		} else {
			return 0
		}


	} catch (error) {
		return -1
	}
}

// 将 Telegram 错误映射为友好的中文提示
function mapTgError(code, desc) {
	const d = (desc || '').toLowerCase();
	if (code === 429) return '上传太频繁，请稍等几秒再试';
	if (code === 401) return '图床配置错误（Telegram Token 无效），请联系管理员';
	if (code === 403) return '文件被 Telegram 拒绝，请更换文件后重试';
	if (code === 400) {
		if (d.includes('too big') || d.includes('too large') || d.includes('file is too')) {
			return '文件超出大小限制，请压缩后再上传';
		}
		if (d.includes('not enough rights')) return '机器人无权限发送到频道，请检查频道配置';
		if (d.includes('chat not found')) return '频道配置错误，请联系管理员';
		if (d.includes('not a valid')) return '文件格式不受支持，请更换后重试';
		return '文件不符合 Telegram 要求，请更换后重试';
	}
	if (code === 500 || code === 502 || code === 504) return 'Telegram 服务繁忙，请稍后重试';
	return '上传失败，请稍后重试';
}
