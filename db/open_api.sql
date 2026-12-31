-- 开放 API 相关表（D1，绑定名 IMG）
-- 建表命令（Cloudflare D1 控制台 或 wrangler）：
--   npx wrangler d1 execute img --remote --file=db/open_api.sql

-- 删除令牌映射：上传时记录 filename ↔ delete_token
CREATE TABLE IF NOT EXISTS open_files (
  filename TEXT PRIMARY KEY,
  delete_token TEXT NOT NULL,
  created_at TEXT
);

-- 调用统计 / 限流计数：按 IP + 日期统计当日上传次数
CREATE TABLE IF NOT EXISTS open_api_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip TEXT,
  filename TEXT,
  size INTEGER,
  status TEXT,
  time TEXT
);

CREATE INDEX IF NOT EXISTS idx_open_api_log_ip_time ON open_api_log (ip, time);
