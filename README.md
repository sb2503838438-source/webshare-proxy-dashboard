# WebShare Proxy Dashboard

实时同步 WebShare API 代理列表的监控面板。

## 🌐 访问地址

**https://webshare-proxy-dashboard.sb2503838438.workers.dev**

## ✨ 功能

- **实时同步** — 每 30 秒自动从 WebShare API 获取最新代理列表
- **状态监控** — 显示每个代理的有效性 (valid/invalid)
- **多城市分布** — 统计美国各城市的代理数量
- **快速复制** — 一键复制代理连接字符串 (SOCKS5/HTTP/cURL/比特浏览器格式)
- **搜索过滤** — 按 IP、城市、ASN 搜索和过滤
- **黑白配色** — 符合 baba 的审美偏好 ⚫⚪

## 📊 API 端点

| 端点 | 说明 |
|------|------|
| `GET /api/proxies` | 返回所有代理列表 (JSON) |
| `GET /api/health` | 健康检查 |

## 🔑 代理信息格式

```
p.webshare.io:10000:usazhihome-1:ww112233
p.webshare.io:10001:usazhihome-2:ww112233
...
```

## 🏗️ 技术栈

- **Cloudflare Workers** — 边缘部署
- **WebShare API** — 代理数据源 (backbone 模式)
- **原生 HTML/CSS/JS** — 无框架依赖

## 🚀 部署

```bash
cd webshare-dashboard

# 设置 Cloudflare API Token
$env:CLOUDFLARE_API_TOKEN = "your-token"

# 部署
wrangler deploy
```

## 📝 配置

API Token 在 `worker.js` 顶部定义:

```javascript
const API_TOKEN = 'b2op97ay99tuw346352nlqm1wstc25t12gv1d2y6';
```

## 📂 文件结构

```
webshare-dashboard/
├── worker.js      # Cloudflare Worker (包含 HTML 前端)
├── wrangler.toml  # Wrangler 配置
└── README.md       # 本文档
```