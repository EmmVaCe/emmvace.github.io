// Inicio de sesión propio para el dashboard ETP-LasHayas.
// Usuario y contraseña: variables ETP_DASHBOARD_USER y ETP_DASHBOARD_PASSWORD (Vercel).
// Las demás páginas del sitio no se ven afectadas.

export const config = { matcher: ['/ETP-LasHayas', '/ETP-LasHayas/:path*', '/api/etp-lashayas'] };

const COOKIE = 'etp_lashayas';
const TITLE = 'ETP 6.0: Colegio Las Hayas';

async function tokenFor(user, pass) {
  const data = new TextEncoder().encode(`${user}:${pass}:etp-lashayas`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function getCookie(request, name) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

function loginPage(error) {
  const html = `<!DOCTYPE html>
<html lang="es-MX"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE}</title>
<link rel="icon" href="/ETP-LasHayas/assets/distintivo-apple-teacher.png">
<style>
:root{--bg:#F0F0F0;--card:#FFFFFF;--fg:#212529;--muted:#5B6470;--line:#DADDE2;--navy:#00038A;--bad:#C0392F;color-scheme:light dark}
@media (prefers-color-scheme: dark){:root{--bg:#0B0D1F;--card:#15183A;--fg:#F2F4F8;--muted:#A9B0C2;--line:#2A2F55;--navy:#6E78FF;--bad:#FF7A6E}}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--fg);font-family:Roboto,-apple-system,BlinkMacSystemFont,'Segoe UI','Helvetica Neue',Arial,sans-serif;padding:24px;position:relative;overflow:hidden}
.bg{position:fixed;right:-80px;bottom:-60px;height:70vh;opacity:.9;pointer-events:none}
.card{position:relative;z-index:1;width:100%;max-width:420px;background:var(--card);border:1px solid var(--line);border-radius:25px;padding:32px 28px}
.logo{height:36px;display:block;margin-bottom:20px}
h1{font-family:Helvetica,Arial,sans-serif;font-weight:400;font-size:28px;line-height:1.15;margin:0 0 6px}
p{margin:0 0 22px;color:var(--muted);font-size:15px}
label{display:block;font-size:14px;color:var(--muted);margin:0 0 6px}
input{width:100%;font:inherit;font-size:16px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:transparent;color:var(--fg);margin-bottom:16px}
input:focus{outline:2px solid var(--navy);outline-offset:1px}
button{width:100%;font:inherit;font-size:16px;font-weight:500;letter-spacing:.04em;text-transform:uppercase;padding:13px;border:0;border-radius:30px;background:#00038A;color:#fff;cursor:pointer;margin-top:4px}
button:hover{filter:brightness(1.2)}
.err{color:var(--bad);font-size:14px;margin:-6px 0 14px}
.bar{width:72px;height:4px;border-radius:2px;background:linear-gradient(90deg,#00038A,#0A3CB0 45%,#0FB1B0);margin-bottom:16px}
</style></head>
<body>
<img class="bg" src="/ETP-LasHayas/assets/exa-x-corner.png" alt="">
<main class="card">
  <img class="logo" src="/ETP-LasHayas/assets/exa-logo.png" alt="exa">
  <div class="bar"></div>
  <h1>${TITLE}</h1>
  <p>Ingresa para ver los resultados del Education Technology Profile.</p>
  ${error ? '<div class="err">Usuario o contraseña incorrectos.</div>' : ''}
  <form method="post" action="/ETP-LasHayas/login">
    <label for="u">Usuario</label>
    <input id="u" name="user" autocomplete="username" required autofocus>
    <label for="p">Contraseña</label>
    <input id="p" name="password" type="password" autocomplete="current-password" required>
    <button type="submit">Iniciar sesión</button>
  </form>
</main>
</body></html>`;
  return new Response(html, {
    status: error ? 401 : 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }
  });
}

export default async function middleware(request) {
  const user = process.env.ETP_DASHBOARD_USER;
  const pass = process.env.ETP_DASHBOARD_PASSWORD;
  if (!user || !pass) {
    return new Response('Faltan ETP_DASHBOARD_USER o ETP_DASHBOARD_PASSWORD en Vercel.', { status: 500 });
  }
  const url = new URL(request.url);
  const path = url.pathname;

  // Imágenes de la página de acceso: públicas.
  if (path.startsWith('/ETP-LasHayas/assets/')) return;

  const expected = await tokenFor(user, pass);

  // Envío del formulario de acceso.
  if (path === '/ETP-LasHayas/login') {
    if (request.method !== 'POST') return Response.redirect(new URL('/ETP-LasHayas', url), 303);
    const form = new URLSearchParams(await request.text());
    if ((form.get('user') || '').trim() === user.trim() && (form.get('password') || '') === pass.trim()) {
      return new Response(null, {
        status: 303,
        headers: {
          location: '/ETP-LasHayas',
          'set-cookie': `${COOKIE}=${expected}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`
        }
      });
    }
    return loginPage(true);
  }

  // Cerrar sesión.
  if (path === '/ETP-LasHayas/logout') {
    return new Response(null, {
      status: 303,
      headers: { location: '/ETP-LasHayas', 'set-cookie': `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` }
    });
  }

  if (getCookie(request, COOKIE) === expected) return; // sesión válida: continúa

  if (path.startsWith('/api/')) {
    return new Response(JSON.stringify({ error: { message: 'Sesión no iniciada' } }), {
      status: 401, headers: { 'content-type': 'application/json' }
    });
  }
  return loginPage(false);
}
