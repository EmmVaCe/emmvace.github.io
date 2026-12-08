// Pide contraseña solo para el dashboard ETP-LasHayas y su función de datos.
// Las demás páginas del sitio no se ven afectadas. Contraseña: variable ETP_DASHBOARD_PASSWORD.
export const config = { matcher: ['/ETP-LasHayas', '/ETP-LasHayas/:path*', '/api/etp-lashayas'] };

export default function middleware(request) {
  const password = process.env.ETP_DASHBOARD_PASSWORD;
  if (!password) return new Response('Falta configurar ETP_DASHBOARD_PASSWORD en Vercel.', { status: 500 });
  const auth = request.headers.get('authorization') || '';
  if (auth.startsWith('Basic ')) {
    try {
      const decoded = atob(auth.slice(6));
      if (decoded.slice(decoded.indexOf(':') + 1) === password) return;
    } catch (_) { /* cabecera inválida */ }
  }
  return new Response('Acceso restringido', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="ETP Colegio Las Hayas", charset="UTF-8"' }
  });
}
