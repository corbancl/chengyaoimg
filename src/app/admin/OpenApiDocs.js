'use client'
import { useState, useEffect } from 'react';
import { toast } from "react-toastify";

/* ---------- 线性 SVG 图标 ---------- */
const IconKey = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="7.5" cy="15.5" r="3.5" />
    <path d="M10 13l9-9" /><path d="M15.5 4.5l3 3" /><path d="M13 7l2 2" />
  </svg>
);
const IconUpload = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 16V4" /><path d="M7 9l5-5 5 5" /><path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
  </svg>
);
const IconGauge = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 19a8 8 0 1116 0" /><path d="M12 15l3.5-4" /><circle cx="12" cy="16" r="1" />
  </svg>
);
const IconTrash = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 7h16" /><path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2" /><path d="M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12" /><path d="M10 11v6M14 11v6" />
  </svg>
);
const IconShield = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" /><path d="M9 12l2 2 4-4" />
  </svg>
);
const IconServer = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="4" y="4" width="16" height="7" rx="1.5" /><rect x="4" y="13" width="16" height="7" rx="1.5" /><path d="M8 7.5h.01M8 16.5h.01" />
  </svg>
);
const IconCopy = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 012-2h9" />
  </svg>
);
const IconCheck = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M5 12l5 5 9-10" />
  </svg>
);
const IconBook = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5v-15z" /><path d="M4 20.5A2.5 2.5 0 016.5 18H20v3H6.5A2.5 2.5 0 014 20.5z" />
  </svg>
);
const IconArrowUp = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 19V5" /><path d="M6 11l6-6 6 6" />
  </svg>
);

/* ---------- 小组件 ---------- */
function CopyButton({ text, className = '', label = true }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {
      toast.error('复制失败，请手动选择复制');
    }
  };
  return (
    <button
      onClick={copy}
      title="复制"
      className={`inline-flex items-center gap-1 rounded px-1.5 py-1 text-xs transition-colors ${className}`}
    >
      {copied ? <IconCheck className="h-3.5 w-3.5" /> : <IconCopy className="h-3.5 w-3.5" />}
      {label && <span>{copied ? '已复制' : '复制'}</span>}
    </button>
  );
}

function CodeBlock({ code, title, lang }) {
  return (
    <div className="overflow-hidden rounded-lg border border-gray-800 bg-gray-900">
      <div className="flex items-center justify-between border-b border-gray-800 bg-gray-800/80 px-3 py-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-gray-400">{lang || title || 'code'}</span>
        <CopyButton text={code} className="text-gray-400 hover:bg-gray-700 hover:text-white" />
      </div>
      <pre className="overflow-auto p-3 text-xs leading-relaxed text-gray-100 sm:text-[13px]"><code>{code}</code></pre>
    </div>
  );
}

const METHOD_STYLE = {
  POST: 'bg-blue-50 text-blue-700 border-blue-200',
  GET: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  DELETE: 'bg-red-50 text-red-700 border-red-200',
};

function EndpointCard({ method, path, tag, desc, children }) {
  return (
    <div id={method === 'POST' ? 'upload' : method === 'GET' ? 'me' : 'delete'} className="scroll-mt-20 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-gray-100 bg-gray-50/60 px-4 py-3 sm:px-5">
        <span className={`rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${METHOD_STYLE[method] || 'bg-gray-100 text-gray-700 border-gray-200'}`}>{method}</span>
        <code className="break-all font-mono text-sm text-gray-800">{path}</code>
        {tag && <span className="ml-auto text-xs text-gray-400">{tag}</span>}
      </div>
      <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">
        {desc && <p className="text-sm leading-relaxed text-gray-600">{desc}</p>}
        {children}
      </div>
    </div>
  );
}

function SectionTitle({ id, icon: Icon, children }) {
  return (
    <div id={id} className="mb-3 flex scroll-mt-20 items-center gap-2">
      {Icon && <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-blue-50 text-blue-600"><Icon className="h-4 w-4" /></span>}
      <h2 className="text-lg font-semibold text-gray-900">{children}</h2>
    </div>
  );
}

function StatCard({ label, value, sub, tone = 'default', copyText }) {
  const valueTone = tone === 'ok' ? 'text-emerald-600' : tone === 'warn' ? 'text-amber-600' : tone === 'bad' ? 'text-red-600' : 'text-gray-900';
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="text-xs text-gray-400">{label}</div>
      <div className="mt-1.5 flex items-center gap-1">
        <div className={`min-w-0 break-all text-base font-semibold sm:text-lg ${valueTone}`}>{value}</div>
        {copyText && <CopyButton text={copyText} className="shrink-0 text-gray-400 hover:bg-gray-100 hover:text-gray-700" label={false} />}
      </div>
      {sub && <div className="mt-1 text-xs text-gray-400">{sub}</div>}
    </div>
  );
}

/* ---------- 主组件 ---------- */
export default function OpenApiDocs({ cfg: cfgProp, origin: originProp }) {
  const [cfg, setCfg] = useState(cfgProp || null);
  const [origin, setOrigin] = useState(originProp || '');
  const [showTopBtn, setShowTopBtn] = useState(false);

  useEffect(() => {
    if (!originProp) setOrigin(window.location.origin);
    if (cfgProp) return;
    fetch('/api/admin/openapi')
      .then(r => r.json())
      .then(res => {
        if (res?.success) setCfg(res.data);
        else toast.error(res?.message || '加载配置失败');
      })
      .catch(e => toast.error(e.message));
  }, [cfgProp, originProp]);

  useEffect(() => {
    const handleScroll = () => setShowTopBtn(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const maxMb = cfg ? Math.round(cfg.max_size / 1024 / 1024) : 10;
  const configured = !!cfg?.configured;

  const nav = [
    { id: 'auth', label: '鉴权' },
    { id: 'upload', label: '上传图片' },
    { id: 'me', label: '查询用量' },
    { id: 'delete', label: '删除图片' },
    { id: 'errors', label: '错误码' },
    { id: 'env', label: '环境变量' },
  ];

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

  const uploadResp = `{
  "success": true,
  "code": 200,
  "message": "上传成功",
  "data": {
    "url": "${origin}/api/rfile/open-xxxx.png",
    "name": "open-xxxx.png",
    "type": "image/png",
    "size": 12345,
    "delete_token": "删除令牌"
  }
}`;

  const meFetch = `const res = await fetch('${origin}/api/open/me', {
  headers: { 'X-API-Key': '你的 OPEN_API_KEY' }
});
console.log(await res.json());`;

  const meResp = `{
  "success": true,
  "code": 200,
  "data": {
    "daily_used": 3,
    "max_size": 10485760
  }
}`;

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

  const thCls = 'px-3 py-2 text-left text-xs font-medium text-gray-500';
  const tdCls = 'px-3 py-2 align-top text-gray-700';

  return (
    <div className="mx-auto w-full max-w-5xl pb-28 text-gray-900">
      {/* 头部 */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500 text-white"><IconBook className="h-5 w-5" /></span>
            <h1 className="text-2xl font-bold tracking-tight">开放 API 文档</h1>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${configured ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${configured ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {cfg ? (configured ? '已启用' : '未配置 OPEN_API_KEY') : '加载中…'}
            </span>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-gray-500">
            用于自有网站 / 项目把图片作为外链上传到澄曜图床，接口均在 <code className="rounded bg-gray-100 px-1 py-0.5 font-mono text-[13px] text-gray-700">/api/open/</code> 下，独立于站内上传接口。
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white py-1.5 pl-3 pr-1.5 shadow-sm">
          <span className="text-xs text-gray-400">Base URL</span>
          <code className="max-w-[240px] truncate font-mono text-xs text-gray-800 sm:max-w-none">{origin || '…'}</code>
          <CopyButton text={origin} className="text-gray-400 hover:bg-gray-100 hover:text-gray-700" label={false} />
        </div>
      </div>

      {/* 状态卡片 */}
      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="API Key" value={cfg ? (cfg.key_masked || '未设置') : '…'} sub="请求头 X-API-Key" tone={configured ? 'default' : 'warn'} copyText={cfg?.key || ''} />
        <StatCard label="单文件上限" value={`${maxMb} MB`} sub="OPEN_API_MAX_SIZE" />
        <StatCard label="上传次数" value="不限" sub="仅写入日志统计" tone="ok" />
        <StatCard label="CORS 允许来源" value={cfg ? cfg.cors_origins : '…'} sub="OPEN_API_CORS_ORIGINS" />
      </div>
      <div className="mb-10 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs text-gray-500">
        <span className="inline-flex items-center gap-1.5">
          <span className={`h-1.5 w-1.5 rounded-full ${cfg?.tables_ready ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          D1 表：{cfg ? (cfg.tables_ready ? '已就绪' : '未建表（删除 / 统计不可用）') : '…'}
        </span>
        <span>已上传 <span className="font-semibold text-gray-700">{cfg ? cfg.file_count : '…'}</span> 张</span>
        <span>今日上传 <span className="font-semibold text-gray-700">{cfg ? cfg.today_count : '…'}</span> 次</span>
        <span className="ml-auto hidden sm:inline">配置入口：Cloudflare Pages → 设置 → 环境变量</span>
      </div>

      {/* 移动端目录 */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {nav.map(item => (
          <a key={item.id} href={`#${item.id}`} className="whitespace-nowrap rounded-full border border-gray-200 bg-white px-3 py-1 text-xs text-gray-600 hover:border-blue-300 hover:text-blue-600">{item.label}</a>
        ))}
      </div>

      <div className="flex items-start gap-10">
        {/* 左侧目录 */}
        <nav className="sticky top-[72px] hidden w-40 shrink-0 lg:block">
          <div className="mb-2 px-2 text-xs font-medium uppercase tracking-wider text-gray-400">目录</div>
          <ul className="space-y-0.5 border-l border-gray-200">
            {nav.map(item => (
              <li key={item.id}>
                <a href={`#${item.id}`} className="-ml-px block border-l-2 border-transparent py-1.5 pl-3 text-sm text-gray-500 transition-colors hover:border-blue-500 hover:text-blue-600">{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        {/* 正文 */}
        <div className="min-w-0 flex-1 space-y-10">
          {/* 鉴权 */}
          <section>
            <SectionTitle id="auth" icon={IconShield}>鉴权</SectionTitle>
            <div className="rounded-xl border border-gray-200 bg-white px-4 py-4 sm:px-5">
              <p className="mb-3 text-sm text-gray-600">除 <code className="rounded bg-gray-100 px-1 py-0.5 font-mono text-[13px]">OPTIONS</code> 预检外，所有接口必须携带 API Key，支持以下任一方式：</p>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex items-center gap-2">
                  <span className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-mono text-xs text-gray-500">推荐</span>
                  <code className="font-mono text-[13px]">X-API-Key: 你的Key</code>
                </li>
                <li className="flex items-center gap-2">
                  <span className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-mono text-xs text-gray-500">可选</span>
                  <code className="font-mono text-[13px]">Authorization: Bearer 你的Key</code>
                </li>
                <li className="flex items-center gap-2">
                  <span className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-mono text-xs text-gray-500">上传接口</span>
                  <code className="font-mono text-[13px]">表单字段 key</code>
                  <span className="text-xs text-gray-400">不推荐，易进日志</span>
                </li>
              </ul>
            </div>
          </section>

          {/* 上传 */}
          <section>
            <SectionTitle id="upload" icon={IconUpload}>上传图片</SectionTitle>
            <EndpointCard
              method="POST"
              path="/api/open/upload"
              tag="multipart/form-data"
              desc="上传一张图片，成功返回永久外链地址与删除令牌。"
            >
              <div className="overflow-hidden rounded-lg border border-gray-200">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr><th className={thCls}>字段</th><th className={thCls}>类型</th><th className={thCls}>说明</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    <tr><td className={`${tdCls} font-mono text-[13px]`}>file</td><td className={tdCls}>file</td><td className={tdCls}>必填，图片文件</td></tr>
                    <tr><td className={`${tdCls} font-mono text-[13px]`}>key</td><td className={tdCls}>string</td><td className={tdCls}>可选，鉴权用（不推荐，优先用请求头）</td></tr>
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-gray-600">jpg / png / gif / webp / bmp / avif</span>
                <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-gray-600">禁止 SVG、HTML</span>
                <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-gray-600">最大 {maxMb} MB</span>
              </div>
              <div className="space-y-3">
                <CodeBlock lang="javascript" code={uploadFetch} />
                <CodeBlock lang="bash" code={uploadCurl} />
                <CodeBlock lang="json · 成功响应" code={uploadResp} />
              </div>
            </EndpointCard>
          </section>

          {/* 用量 */}
          <section>
            <SectionTitle icon={IconGauge}>查询用量</SectionTitle>
            <EndpointCard
              method="GET"
              path="/api/open/me"
              desc="返回当前 IP 当日已上传次数、单文件大小上限（不限上传次数）。"
            >
              <CodeBlock lang="javascript" code={meFetch} />
              <CodeBlock lang="json · 响应" code={meResp} />
            </EndpointCard>
          </section>

          {/* 删除 */}
          <section>
            <SectionTitle icon={IconTrash}>删除图片</SectionTitle>
            <EndpointCard
              method="DELETE"
              path="/api/open/file?token=删除令牌"
              desc="凭上传时返回的 delete_token 删除图片，会同时移除 R2 文件、D1 记录与站内统计。也支持 POST /api/open/file，JSON 传 { token } 或表单字段 token。"
            >
              <CodeBlock lang="javascript" code={deleteFetch} />
            </EndpointCard>
          </section>

          {/* 错误码 */}
          <section>
            <SectionTitle id="errors" icon={IconServer}>错误码对照</SectionTitle>
            <div className="mb-4 overflow-hidden rounded-xl border border-gray-200 bg-white">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr><th className={`${thCls} w-24`}>状态码</th><th className={thCls}>说明</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {errors.map(([code, desc]) => (
                    <tr key={code}>
                      <td className="px-3 py-2"><span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-semibold text-gray-700">{code}</span></td>
                      <td className={tdCls}>{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <CodeBlock lang="json · 失败响应" code={errorResp} />
          </section>

          {/* 环境变量 */}
          <section>
            <SectionTitle id="env" icon={IconKey}>环境变量</SectionTitle>
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr><th className={thCls}>变量名</th><th className={thCls}>说明</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr><td className="px-3 py-2 font-mono text-[13px] text-gray-800">OPEN_API_KEY</td><td className={tdCls}>必填，开放 API 密钥</td></tr>
                  <tr><td className="px-3 py-2 font-mono text-[13px] text-gray-800">OPEN_API_CORS_ORIGINS</td><td className={tdCls}>可选，允许跨域的来源，多个用英文逗号分隔；留空或 * 表示不限制</td></tr>
                  <tr><td className="px-3 py-2 font-mono text-[13px] text-gray-800">OPEN_API_MAX_SIZE</td><td className={tdCls}>可选，单文件最大字节数，默认 10485760（10MB）</td></tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      {/* 返回顶部 */}
      {showTopBtn && (
        <button
          onClick={scrollToTop}
          aria-label="返回顶部"
          className="fixed bottom-16 right-4 z-40 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-blue-500 text-white shadow-lg transition-colors hover:bg-blue-600"
        >
          <IconArrowUp className="h-[18px] w-[18px]" />
        </button>
      )}
    </div>
  );
}
