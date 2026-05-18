// WebShare Proxy Dashboard - Cloudflare Worker
// Real-time sync WebShare proxy list

const API_TOKEN = 'b2op97ay99tuw346352nlqm1wstc25t12gv1d2y6';
const WEBSHARE_API = 'https://proxy.webshare.io/api/v2/proxy/list/';

// In-memory cache
let cache = { data: null, timestamp: 0 };
const CACHE_TTL = 30000; // 30 seconds

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    
    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        }
      });
    }
    
    // Serve static files
    if (url.pathname === '/' || url.pathname === '/index.html') {
      return new Response(INDEX_HTML, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }
    
    // API endpoint
    if (url.pathname === '/api/proxies') {
      return handleProxyList(request);
    }
    
    // Health check
    if (url.pathname === '/api/health') {
      return new Response(JSON.stringify({ status: 'ok', time: new Date().toISOString() }), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });
    }
    
    return new Response('Not Found', { status: 404 });
  }
};

async function handleProxyList(request) {
  // Return cached if fresh
  if (cache.data && (Date.now() - cache.timestamp) < CACHE_TTL) {
    return new Response(JSON.stringify(cache.data), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'X-Cache': 'HIT',
        'X-Cache-Age': Math.floor((Date.now() - cache.timestamp) / 1000) + 's'
      }
    });
  }
  
  // Fetch fresh
  try {
    const resp = await fetch(`${WEBSHARE_API}?mode=backbone&page=1&page_size=100`, {
      headers: {
        'Authorization': `Token ${API_TOKEN}`,
        'User-Agent': 'WebShare-Dashboard/1.0'
      }
    });
    
    if (!resp.ok) {
      throw new Error(`WebShare API error: ${resp.status}`);
    }
    
    const data = await resp.json();
    
    const proxies = data.results.map(p => ({
      id: p.id,
      ip: p.proxy_address,
      port: p.port,
      username: p.username,
      password: p.password,
      country: p.country_code,
      city: p.city_name,
      asn: p.asn_name,
      asnNumber: p.asn_number,
      valid: p.valid,
      lastCheck: p.last_verification,
      created: p.created_at
    }));
    
    const result = {
      count: data.count,
      timestamp: Date.now(),
      proxies: proxies
    };
    
    cache.data = result;
    cache.timestamp = Date.now();
    
    return new Response(JSON.stringify(result), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'X-Cache': 'MISS'
      }
    });
    
  } catch (err) {
    // Return stale cache on error
    if (cache.data) {
      return new Response(JSON.stringify(cache.data), {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'X-Cache': 'STALE',
          'X-Error': err.message
        }
      });
    }
    
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    });
  }
}

const INDEX_HTML = `<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WebShare Proxy Monitor</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      background: #0a0a0a; 
      color: #e0e0e0; 
      font-family: 'Courier New', monospace;
      min-height: 100vh;
    }
    .container { max-width: 1400px; margin: 0 auto; padding: 20px; }
    
    /* Header */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 0;
      border-bottom: 1px solid #333;
      margin-bottom: 20px;
    }
    .title { font-size: 24px; font-weight: bold; color: #fff; }
    .status { font-size: 12px; color: #888; }
    .status-dot {
      display: inline-block;
      width: 8px; height: 8px;
      border-radius: 50%;
      background: #444;
      margin-right: 6px;
    }
    .status-dot.live { background: #00ff00; animation: pulse 2s infinite; }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    
    /* Stats */
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 15px;
      margin-bottom: 20px;
    }
    .stat {
      background: #111;
      border: 1px solid #333;
      border-radius: 8px;
      padding: 15px;
      text-align: center;
    }
    .stat-value { font-size: 28px; font-weight: bold; color: #fff; }
    .stat-label { font-size: 11px; color: #888; margin-top: 5px; text-transform: uppercase; }
    .stat-value.valid { color: #00ff00; }
    .stat-value.invalid { color: #ff4444; }
    
    /* Controls */
    .controls {
      display: flex;
      gap: 10px;
      margin-bottom: 20px;
      flex-wrap: wrap;
    }
    .search-box {
      flex: 1;
      min-width: 200px;
    }
    input, select {
      background: #111;
      border: 1px solid #333;
      color: #fff;
      padding: 10px 15px;
      border-radius: 6px;
      font-family: inherit;
      font-size: 14px;
      width: 100%;
    }
    input:focus, select:focus {
      outline: none;
      border-color: #666;
    }
    select { cursor: pointer; }
    .btn {
      background: #222;
      border: 1px solid #444;
      color: #e0e0e0;
      padding: 10px 20px;
      border-radius: 6px;
      cursor: pointer;
      font-family: inherit;
      transition: all 0.2s;
    }
    .btn:hover { background: #333; border-color: #666; }
    .btn.primary { background: #1a1a2e; border-color: #4a4a6a; }
    .btn.primary:hover { background: #2a2a4e; }
    
    /* Table */
    .table-wrapper { overflow-x: auto; }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th, td {
      padding: 10px 12px;
      text-align: left;
      border-bottom: 1px solid #222;
    }
    th {
      background: #111;
      color: #888;
      font-weight: normal;
      text-transform: uppercase;
      font-size: 11px;
      position: sticky;
      top: 0;
    }
    tr:hover { background: #0d0d0d; }
    tr:nth-child(even) { background: #0f0f0f; }
    tr:nth-child(even):hover { background: #0d0d0d; }
    
    /* Badges */
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: bold;
    }
    .badge-us { background: #1a3a1a; color: #4ade80; }
    .badge-valid { background: #0a330a; color: #00ff00; }
    .badge-invalid { background: #330a0a; color: #ff4444; }
    
    /* Format tags */
    .proxy-format {
      font-family: 'Courier New', monospace;
      font-size: 11px;
      color: #888;
      background: #0a0a0a;
      padding: 4px 8px;
      border-radius: 4px;
      cursor: pointer;
      transition: all 0.2s;
      border: 1px solid transparent;
    }
    .proxy-format:hover {
      border-color: #444;
      color: #fff;
    }
    .proxy-format.copied {
      border-color: #00ff00;
      color: #00ff00;
    }
    
    .country-flag { font-size: 16px; margin-right: 5px; }
    .city { color: #888; font-size: 12px; }
    .asn { color: #666; font-size: 11px; }
    .time { color: #555; font-size: 11px; }
    
    /* Loading */
    .loading {
      text-align: center;
      padding: 40px;
      color: #666;
    }
    .spinner {
      display: inline-block;
      width: 30px; height: 30px;
      border: 2px solid #333;
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-bottom: 10px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    
    /* Error */
    .error {
      background: #1a0a0a;
      border: 1px solid #440;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
      color: #ff6666;
    }
    
    /* Copy toast */
    .toast {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: #111;
      border: 1px solid #00ff00;
      color: #00ff00;
      padding: 10px 20px;
      border-radius: 6px;
      font-size: 13px;
      opacity: 0;
      transition: opacity 0.3s;
      pointer-events: none;
    }
    .toast.show { opacity: 1; }
    
    /* Modal */
    .modal-overlay {
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0,0,0,0.8);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    .modal-overlay.show { display: flex; }
    .modal {
      background: #111;
      border: 1px solid #333;
      border-radius: 12px;
      padding: 25px;
      max-width: 600px;
      width: 90%;
    }
    .modal h3 { margin-bottom: 15px; color: #fff; }
    .modal pre {
      background: #0a0a0a;
      padding: 15px;
      border-radius: 6px;
      font-size: 12px;
      overflow-x: auto;
      border: 1px solid #222;
    }
    .modal-close {
      float: right;
      background: none;
      border: none;
      color: #666;
      font-size: 20px;
      cursor: pointer;
      padding: 5px;
    }
    .modal-close:hover { color: #fff; }
    
    /* Refresh indicator */
    .refresh-bar {
      height: 2px;
      background: #222;
      margin-bottom: 15px;
      border-radius: 1px;
      overflow: hidden;
    }
    .refresh-bar-fill {
      height: 100%;
      background: #4a4a6a;
      width: 0%;
      transition: width 0.1s linear;
    }
    
    /* Responsive */
    @media (max-width: 768px) {
      .container { padding: 10px; }
      .header { flex-direction: column; gap: 10px; }
      table { font-size: 11px; }
      th, td { padding: 8px; }
      .stats { grid-template-columns: repeat(2, 1fr); }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="title">🔗 WebShare Proxy Monitor</div>
      <div class="status">
        <span class="status-dot" id="statusDot"></span>
        <span id="statusText">Connecting...</span>
      </div>
    </div>
    
    <div class="refresh-bar"><div class="refresh-bar-fill" id="refreshBar"></div></div>
    
    <div class="stats">
      <div class="stat">
        <div class="stat-value" id="totalCount">-</div>
        <div class="stat-label">Total Proxies</div>
      </div>
      <div class="stat">
        <div class="stat-value valid" id="validCount">-</div>
        <div class="stat-label">Valid</div>
      </div>
      <div class="stat">
        <div class="stat-value invalid" id="invalidCount">-</div>
        <div class="stat-label">Invalid</div>
      </div>
      <div class="stat">
        <div class="stat-value" id="citiesCount">-</div>
        <div class="stat-label">Cities</div>
      </div>
      <div class="stat">
        <div class="stat-value" id="lastUpdate">-</div>
        <div class="stat-label">Last Update</div>
      </div>
    </div>
    
    <div class="controls">
      <div class="search-box">
        <input type="text" id="searchInput" placeholder="Search IP, city, ASN...">
      </div>
      <select id="cityFilter">
        <option value="">All Cities</option>
      </select>
      <select id="sortBy">
        <option value="port">Sort by Port</option>
        <option value="ip">Sort by IP</option>
        <option value="city">Sort by City</option>
      </select>
      <button class="btn primary" onclick="loadProxies()">🔄 Refresh</button>
    </div>
    
    <div id="errorBox" class="error" style="display:none"></div>
    
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Status</th>
            <th>Proxy</th>
            <th>Format</th>
            <th>Location</th>
            <th>ASN</th>
            <th>Last Check</th>
          </tr>
        </thead>
        <tbody id="proxyTable">
          <tr><td colspan="7" class="loading"><div class="spinner"></div>Loading...</td></tr>
        </tbody>
      </table>
    </div>
  </div>
  
  <!-- Copy Toast -->
  <div class="toast" id="toast">Copied!</div>
  
  <!-- Detail Modal -->
  <div class="modal-overlay" id="modalOverlay" onclick="closeModal(event)">
    <div class="modal" onclick="event.stopPropagation()">
      <button class="modal-close" onclick="closeModal()">×</button>
      <h3>Proxy Details</h3>
      <pre id="modalContent"></pre>
    </div>
  </div>

  <script>
    let allProxies = [];
    let refreshSeconds = 30;
    let refreshTimer = null;
    let countdownTimer = null;
    let countdown = refreshSeconds;
    
    // Show toast
    function showToast(msg) {
      const toast = document.getElementById('toast');
      toast.textContent = msg;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 1500);
    }
    
    // Copy to clipboard
    async function copyToClipboard(text) {
      try {
        await navigator.clipboard.writeText(text);
        showToast('Copied: ' + text);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('Copied: ' + text);
      }
    }
    
    // Format proxy string
    function formatProxy(p, type) {
      const host = 'p.webshare.io';
      const creds = \`\${p.username}:\${p.password}\`;
      switch(type) {
        case 'socks5': return \`socks5://\${creds}@\${host}:\${p.port}\`;
        case 'http': return \`http://\${creds}@\${host}:\${p.port}\`;
        case 'curl': return \`-x \${host}:\${p.port} -U \${creds}\`;
        default: return \`\${host}:\${p.port}:\${p.username}:\${p.password}\`;
      }
    }
    
    // Time ago
    function timeAgo(dateStr) {
      const date = new Date(dateStr);
      const now = new Date();
      const secs = Math.floor((now - date) / 1000);
      if (secs < 60) return secs + 's ago';
      if (secs < 3600) return Math.floor(secs / 60) + 'm ago';
      return Math.floor(secs / 3600) + 'h ago';
    }
    
    // Country flag
    function getFlag(countryCode) {
      const flags = { US: '🇺🇸' };
      return flags[countryCode] || '🌐';
    }
    
    // Modal
    function showModal(proxy) {
      const content = \`Proxy Details
━━━━━━━━━━━━━━━━━━━━━━━━
ID:        \${proxy.id}
IP:        \${proxy.ip}
Port:      \${proxy.port}
Username:  \${proxy.username}
Password:  \${proxy.password}
Country:   \${proxy.country}
City:      \${proxy.city}
ASN:       \${proxy.asn} (AS\${proxy.asnNumber})
Valid:     \${proxy.valid ? '✅ Yes' : '❌ No'}
Last Check:\${proxy.lastCheck}
Created:   \${proxy.created}

Connection Strings:
━━━━━━━━━━━━━━━━━━━━━━━━
SOCKS5:  \${formatProxy(proxy, 'socks5')}
HTTP:    \${formatProxy(proxy, 'http')}
cURL:    curl \${formatProxy(proxy, 'curl')}

BitBrowser Format:
\${proxy.ip}:\${proxy.port}:\${proxy.username}:\${proxy.password}\`;
      document.getElementById('modalContent').textContent = content;
      document.getElementById('modalOverlay').classList.add('show');
    }
    
    function closeModal(e) {
      if (e && e.target !== e.currentTarget) return;
      document.getElementById('modalOverlay').classList.remove('show');
    }
    
    // Render table
    function renderTable(proxies) {
      const tbody = document.getElementById('proxyTable');
      if (!proxies.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="loading">No proxies found</td></tr>';
        return;
      }
      
      tbody.innerHTML = proxies.map((p, i) => \`
        <tr onclick="showModal(allProxies[\${i}])" style="cursor:pointer">
          <td>\${i + 1}</td>
          <td>
            <span class="badge \${p.valid ? 'badge-valid' : 'badge-invalid'}">
              \${p.valid ? '✓' : '✗'}
            </span>
          </td>
          <td>
            <strong>\${p.ip}</strong>
            <div style="color:#555;font-size:11px">:\${p.port}</div>
          </td>
          <td>
            <span class="proxy-format" onclick="event.stopPropagation();copyToClipboard('\${formatProxy(p, 'default')}')" title="Click to copy">
              \${p.ip}:\${p.port}:\${p.username}:****
            </span>
          </td>
          <td>
            <span class="country-flag">\${getFlag(p.country)}</span>
            <strong>\${p.city}</strong>
            <div class="city">\${p.country}</div>
          </td>
          <td>
            <div class="asn">\${p.asn}</div>
            <div class="asn">AS\${p.asnNumber}</div>
          </td>
          <td>
            <div class="time">\${timeAgo(p.lastCheck)}</div>
          </td>
        </tr>
      \`).join('');
    }
    
    // Update stats
    function updateStats(data) {
      document.getElementById('totalCount').textContent = data.count || 0;
      const valid = data.proxies ? data.proxies.filter(p => p.valid).length : 0;
      const invalid = data.proxies ? data.proxies.length - valid : 0;
      document.getElementById('validCount').textContent = valid;
      document.getElementById('invalidCount').textContent = invalid;
      
      if (data.proxies) {
        const cities = [...new Set(data.proxies.map(p => p.city))];
        document.getElementById('citiesCount').textContent = cities.length;
        
        // Update city filter
        const cityFilter = document.getElementById('cityFilter');
        const currentVal = cityFilter.value;
        cityFilter.innerHTML = '<option value="">All Cities</option>' +
          cities.sort().map(c => \`<option value="\${c}"\${c === currentVal ? ' selected' : ''}>\${c}</option>\`).join('');
      }
      
      if (data.timestamp) {
        document.getElementById('lastUpdate').textContent = new Date(data.timestamp).toLocaleTimeString();
      }
    }
    
    // Filter and sort
    function getFilteredProxies() {
      let proxies = [...allProxies];
      
      const search = document.getElementById('searchInput').value.toLowerCase();
      if (search) {
        proxies = proxies.filter(p =>
          p.ip.includes(search) ||
          p.city.toLowerCase().includes(search) ||
          p.asn.toLowerCase().includes(search) ||
          p.country.toLowerCase().includes(search)
        );
      }
      
      const city = document.getElementById('cityFilter').value;
      if (city) {
        proxies = proxies.filter(p => p.city === city);
      }
      
      const sortBy = document.getElementById('sortBy').value;
      proxies.sort((a, b) => {
        if (sortBy === 'ip') return a.ip.localeCompare(b.ip, undefined, { numeric: true });
        if (sortBy === 'city') return a.city.localeCompare(b.city);
        return a.port - b.port;
      });
      
      return proxies;
    }
    
    // Load proxies
    async function loadProxies() {
      const errorBox = document.getElementById('errorBox');
      errorBox.style.display = 'none';
      
      try {
        const resp = await fetch('/api/proxies');
        if (!resp.ok) throw new Error('API error: ' + resp.status);
        
        const data = await resp.json();
        allProxies = data.proxies || [];
        
        updateStats(data);
        renderTable(getFilteredProxies());
        
        document.getElementById('statusDot').classList.add('live');
        document.getElementById('statusText').textContent = \`Live • \${allProxies.length} proxies • Updated \${new Date().toLocaleTimeString()}\`;
        
        // Reset countdown
        countdown = refreshSeconds;
        updateCountdown();
        
      } catch (err) {
        document.getElementById('statusDot').classList.remove('live');
        document.getElementById('statusText').textContent = 'Connection error';
        errorBox.textContent = 'Failed to load proxies: ' + err.message;
        errorBox.style.display = 'block';
      }
    }
    
    // Update refresh bar
    function updateCountdown() {
      const pct = (countdown / refreshSeconds) * 100;
      document.getElementById('refreshBar').style.width = pct + '%';
      if (countdown > 0) {
        countdown--;
        setTimeout(updateCountdown, 1000);
      }
    }
    
    // Event listeners
    document.getElementById('searchInput').addEventListener('input', () => {
      renderTable(getFilteredProxies());
    });
    
    document.getElementById('cityFilter').addEventListener('change', () => {
      renderTable(getFilteredProxies());
    });
    
    document.getElementById('sortBy').addEventListener('change', () => {
      renderTable(getFilteredProxies());
    });
    
    // Keyboard close modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
    
    // Start
    loadProxies();
    
    // Auto refresh every 30s
    refreshTimer = setInterval(loadProxies, refreshSeconds * 1000);
  </script>
</body>
</html>`;