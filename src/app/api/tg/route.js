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


  const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || request.socket.remoteAddress;
  const clientIp = ip ? ip.split(',')[0].trim() : 'IP not found';
  const Referer = request.headers.get('Referer') || "Referer";

  const req_url = new URL(request.url);
  
  const customDomain = env.CUSTOM_DOMAIN || req_url.origin;


  if (request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400', // 24小时
      },
    });
  }

  try {
    const res = await fetch(`https://telegra.ph/upload?source=bugtracker`, {
    // const res = await fetch(`https://telegra.ph/upload`, {
      method: request.method,
      headers: request.headers,
      body: request.body,
    })

    const resdata = await res.json()

    // telegra.ph/upload 成功返回数组 [{src:...}]，失败返回 {error:...}
    if (!Array.isArray(resdata) || !resdata[0] || !resdata[0].src) {
      const errMsg = (resdata && resdata.error) || '上传失败';
      return Response.json({
        status: 500,
        message: mapTelegraphError(errMsg),
        success: false
      }, {
        status: 500,
        headers: corsHeaders,
      });
    }
    const src = resdata[0].src;

    let data = {
      "url": `${customDomain}${src}`,
      "code": 200,
      "name": src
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
        const rating_index = await getRating(env, src)
        const nowTime = await get_nowTime()
        await insertImageData(env.IMG, src, Referer, clientIp, rating_index, nowTime);
        return Response.json({
          ...data,
          msg: "2",
          Referer:Referer,
          clientIp:clientIp,
          rating_index:rating_index,
          nowTime:nowTime
        }, {
          status: 200,
          headers: corsHeaders,
        })

      } catch (error) {
        console.log(error);
        await insertImageData(env.IMG, src, Referer, clientIp, -1, nowTime);


        return Response.json({
          "msg": error.message
        }, {
          status: 200,
          headers: corsHeaders,
        })
      }


    }


  } catch (error) {
    // console.log(error);
    return Response.json({
      status: 500,
      message: ` ${error.message}`,
      success: false
    }
      , {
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
      const res = await fetch(`${ratingApi}url=https://telegra.ph${url}`);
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

// 将 Telegraph 上传错误映射为友好的中文提示
function mapTelegraphError(err) {
  const e = (err || '').toLowerCase();
  if (e.includes('too big') || e.includes('size') || e.includes('exceed')) {
    return '文件超出大小限制，请压缩后再上传';
  }
  if (e.includes('type') || e.includes('format')) {
    return '文件格式不受支持，请更换后重试';
  }
  if (e.includes('rate') || e.includes('too many') || e.includes('limit')) {
    return '上传太频繁，请稍等几秒再试';
  }
  if (e.includes('invalid')) {
    return '上传参数无效，请重试';
  }
  return '上传失败，请稍后重试';
}

