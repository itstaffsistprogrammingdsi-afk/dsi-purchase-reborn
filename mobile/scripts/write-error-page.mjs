import fs from 'node:fs'
import path from 'node:path'

const appUrl = process.env.CAPACITOR_SERVER_URL ?? 'https://purchase.dermasembilan.co.id'
const target = path.resolve('www/error.html')
const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
  <title>Tidak terhubung — DSI Purchase</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
      background: #f8f5f8; color: #2f2430; font-family: system-ui, -apple-system, sans-serif; }
    .card { width: min(420px, 100%); background: #fff; border: 1px solid #ece6ed;
      border-radius: 16px; padding: 24px; box-shadow: 0 8px 30px rgb(83 52 85 / 8%); }
    .badge { display: inline-flex; align-items: center; justify-content: center;
      width: 44px; height: 44px; border-radius: 12px; background: #f4ecf5; color: #533455;
      font-size: 22px; margin-bottom: 12px; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { color: #6b5b6c; font-size: 14px; line-height: 1.5; }
    button { width: 100%; min-height: 48px; margin-top: 16px; border: 0; border-radius: 10px;
      background: #533455; color: #fff; font-size: 15px; font-weight: 600; cursor: pointer; }
    button:active { opacity: .85; }
    code { font-size: 12px; color: #8a7a8b; word-break: break-all; }
  </style>
</head>
<body>
  <main class="card">
    <div class="badge">!</div>
    <h1>Tidak dapat terhubung</h1>
    <p>Server DSI Purchase tidak dapat dijangkau. Periksa koneksi internet, lalu coba lagi.</p>
    <p><code>${appUrl}</code></p>
    <button type="button" onclick="retry()">Coba lagi</button>
  </main>
  <script>
    function retry() {
      const target = ${JSON.stringify(appUrl)};
      window.location.replace(target + '/login?retry=' + Date.now());
    }
  </script>
</body>
</html>
`
fs.mkdirSync(path.dirname(target), { recursive: true })
fs.writeFileSync(target, html)
console.log(`error page written for ${appUrl}`)
