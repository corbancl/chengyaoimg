'use client'
import { useState, useEffect } from 'react';
import { toast } from "react-toastify";

function CodeBlock({ code, title }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {
      toast.error('复制失败，请手动选择复制');
    }
  };
  return (
    <div className="mb-4">
      {title && <div className="text-sm font-medium text-gray-700 mb-1">{title}</div>}
      <div className="relative">
        <pre className="bg-gray-900 text-gray-100 text-xs sm:text-sm rounded p-3 overflow-auto whitespace-pre"><code>{code}</code></pre>
        <button
          onClick={copy}
          className="absolute top-2 right-2 text-xs px-2 py-1 rounded bg-blue-500 text-white hover:bg-indigo-500"
        >
          {copied ? '已复制' : '复制'}
        </button>
      </div>
    </div>
  );
}

export default function OpenApiDocs() {
  const [cfg, setCfg] = useState(null);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
    fetch('/api/admin/openapi')
      .then(r => r.json())
      .then(res => {
        if (res?.success) setCfg(res.data);
        else toast.error(res?.message || '加载配置失败');
      })
      .catch(e => toast.error(e.message));
  }, []);

  const maxMb = cfg ? Math.round(cfg.max_size / 1024 / 1024) : 10;

  const uploadFetch = `// 上传图片（浏览器 / Node 18+ 通用）
const form = new FormData();
form.append('file', fileInput.files[0]);

const res = await fetch('${origin}/api/open/upload', {
  method: 'POST',
  headers: { 'X-API-Key': '你的 OPEN_API_KEY' },
  body: form
});
const json = await res.json();
if (json.success) {
  console.log('图片地址:', json.data.url);
  console.log('删除令牌:', json.data.delete_token); // 请妥善保存
} else {
  console.error(json.message);
}`;

  const uploadCurl = `curl -X POST '${origin}/api/open/upload' \\
  -H 'X-API-Key: 你的 OPEN_API_KEY' \\
  -F 'file=@./demo.png'`;

  const meFetch = `const res = await fetch('${origin}/api/open/me', {
  headers: { 'X-API-Key': '你的 OPEN_API_KEY' }
});
console.log(await res.json());`;

  const deleteFetch = `// 方式一：DELETE
await fetch('${origin}/api/open/file?token=删除令牌', {
  method: 'DELETE',
  headers: { 'X-API-Key': '你的 OPEN_API_KEY' }
});

// 方式二：POST JSON
await fetch('${origin}/api/open/file', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': '你的 OPEN_API_KEY'
  },
  body: JSON.stringify({ token: '删除令牌' })
});`;

  const uploadResp = `{
  "success": true,
  "code": 200,
  "message": "上传成功",
  "data": {
    "url": "https://chengyaoimg.pages.dev/api/rfile/open-xxxx.png",
    "name": "open-xxxx.png",
    "type": "image/png",
    "size": 12345,
    "delete_token": "删除令牌"
  }
}`;

  const errorResp = `{
  "success": false,
  "code": 401,
  "message": "API Key 无效，请在请求头携带 X-API-Key"
}`;

  const errors = [
    ['400', '缺少 file 字段 / 文件类型不支持 / 请求格式错误 / 缺少删除令牌'],
    ['401', 'API Key 无效'],
    ['404', '删除令牌无效或文件不存在'],
    ['413', `文件超出大小限制（最大 ${maxMb}MB）`],
    ['500', '服务未配置 / 上传或删除失败'],
  ];

  return (
    <div className="w-full pb-24">
      <h1 className="text-2xl font-bold mb-4">开放 API 文档</h1>
      <p className="text-sm text-gray-600 mb-6">
        用于自有网站 / 项目将图片作为外链上传到澄曜图床。所有接口均在 <code>/api/open/</code> 下，独立于站内接口。
      </p>

      {/* 状态卡 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        <div className="border rounded p-3 bg-white">
          <div className="text-xs text-gray-500">API 状态</div>
          <div className={`text-lg font-semibold ${cfg?.configured ? 'text-green-600' : 'text-red-600'}`}>
            {cfg ? (cfg.configured ? '已启用' : '未配置') : '加载中…'}
          </div>
        </div>
        <div className="border rounded p-3 bg-white">
          <div className="text-xs text-gray-500">API Key</div>
          <div className="text-sm font-mono break-all">{cfg ? (cfg.key_masked || '—') : '…'}</div>
        </div>
        <div className="border rounded p-3 bg-white">
          <div className="text-xs text-gray-500">CORS 允许来源</div>
          <div className="text-sm break-all">{cfg ? cfg.cors_origins : '…'}</div>
        </div>
        <div className="border rounded p-3 bg-white">
          <div className="text-xs text-gray-500">限制</div>
          <div className="text-sm">{cfg ? `${maxMb}MB / 文件，不限次数` : '…'}</div>
        </div>
        <div className="border rounded p-3 bg-white">
          <div className="text-xs text-gray-500">D1 表状态</div>
          <div className={`text-sm font-semibold ${cfg?.tables_ready ? 'text-green-600' : 'text-orange-600'}`}>
            {cfg ? (cfg.tables_ready ? '已就绪' : '未建表（删除/统计不可用）') : '…'}
          </div>
        </div>
        <div className="border rounded p-3 bg-white">
          <div className="text-xs text-gray-500">开放 API 已上传</div>
          <div className="text-lg font-semibold">{cfg ? cfg.file_count : '…'}</div>
        </div>
        <div className="border rounded p-3 bg-white">
          <div className="text-xs text-gray-500">今日上传</div>
          <div className="text-lg font-semibold">{cfg ? cfg.today_count : '…'}</div>
        </div>
        <div className="border rounded p-3 bg-white">
          <div className="text-xs text-gray-500">配置方式</div>
          <div className="text-xs text-gray-600">Cloudflare Pages → 设置 → 环境变量</div>
        </div>
      </div>

      {/* 鉴权 */}
      <h2 className="text-xl font-semibold mb-2">鉴权</h2>
      <p className="text-sm text-gray-600 mb-2">
        除 OPTIONS 预检外，所有接口必须携带 API Key。支持以下任一方式：
      </p>
      <ul className="list-disc pl-5 text-sm text-gray-700 mb-6">
        <li>请求头 <code>X-API-Key: 你的Key</code>（推荐）</li>
        <li>请求头 <code>Authorization: Bearer 你的Key</code></li>
        <li>上传接口也支持表单字段 <code>key</code>（不推荐，易进日志）</li>
      </ul>

      {/* 1. 上传 */}
      <h2 className="text-xl font-semibold mb-2">1. 上传图片</h2>
      <div className="text-sm text-gray-700 mb-2">
        <span className="inline-block px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-mono mr-2">POST</span>
        <code>{origin}/api/open/upload</code>
      </div>
      <table className="w-full text-sm border mb-3">
        <tbody>
          <tr className="border-b"><td className="p-2 font-medium w-32">Content-Type</td><td className="p-2"><code>multipart/form-data</code></td></tr>
          <tr className="border-b"><td className="p-2 font-medium">file</td><td className="p-2">必填，图片文件</td></tr>
          <tr className="border-b"><td className="p-2 font-medium">支持格式</td><td className="p-2">jpg / png / gif / webp / bmp / avif（禁止 SVG、HTML）</td></tr>
          <tr><td className="p-2 font-medium">大小限制</td><td className="p-2">{maxMb}MB</td></tr>
        </tbody>
      </table>
      <CodeBlock title="JavaScript (fetch)" code={uploadFetch} />
      <CodeBlock title="curl" code={uploadCurl} />
      <CodeBlock title="成功响应" code={uploadResp} />

      {/* 2. 用量 */}
      <h2 className="text-xl font-semibold mb-2 mt-6">2. 查询用量</h2>
      <div className="text-sm text-gray-700 mb-2">
        <span className="inline-block px-2 py-0.5 rounded bg-green-100 text-green-700 font-mono mr-2">GET</span>
        <code>{origin}/api/open/me</code>
      </div>
      <p className="text-sm text-gray-600 mb-2">返回当前 IP 当日已上传次数、单文件大小上限（不限上传次数）。</p>
      <CodeBlock code={meFetch} />

      {/* 3. 删除 */}
      <h2 className="text-xl font-semibold mb-2 mt-6">3. 删除图片</h2>
      <div className="text-sm text-gray-700 mb-2">
        <span className="inline-block px-2 py-0.5 rounded bg-red-100 text-red-700 font-mono mr-2">DELETE</span>
        <code>{origin}/api/open/file?token=删除令牌</code>
      </div>
      <p className="text-sm text-gray-600 mb-2">
        也支持 <code>POST /api/open/file</code>，JSON 传 <code>{'{ "token": "删除令牌" }'}</code> 或表单字段 <code>token</code>。
        删除会同时移除 R2 文件、D1 记录与站内统计。
      </p>
      <CodeBlock code={deleteFetch} />

      {/* 错误码 */}
      <h2 className="text-xl font-semibold mb-2 mt-6">错误码对照</h2>
      <table className="w-full text-sm border mb-4">
        <thead>
          <tr className="bg-gray-100 border-b">
            <th className="p-2 text-left w-20">状态码</th>
            <th className="p-2 text-left">说明</th>
          </tr>
        </thead>
        <tbody>
          {errors.map(([code, desc]) => (
            <tr key={code} className="border-b">
              <td className="p-2 font-mono">{code}</td>
              <td className="p-2">{desc}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <CodeBlock title="失败响应格式" code={errorResp} />

      {/* 配置说明 */}
      <h2 className="text-xl font-semibold mb-2 mt-6">环境变量</h2>
      <table className="w-full text-sm border">
        <thead>
          <tr className="bg-gray-100 border-b">
            <th className="p-2 text-left w-56">变量名</th>
            <th className="p-2 text-left">说明</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b"><td className="p-2 font-mono">OPEN_API_KEY</td><td className="p-2">必填，开放 API 密钥</td></tr>
          <tr className="border-b"><td className="p-2 font-mono">OPEN_API_CORS_ORIGINS</td><td className="p-2">可选，允许跨域的来源，多个用英文逗号分隔；留空或 * 表示不限制</td></tr>
          <tr className="border-b"><td className="p-2 font-mono">OPEN_API_MAX_SIZE</td><td className="p-2">可选，单文件最大字节数，默认 10485760（10MB）</td></tr>
        </tbody>
      </table>
    </div>
  );
}
