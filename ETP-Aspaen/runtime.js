// Pequeño motor del dashboard: pide los datos a /api/data, calcula los indicadores
// y redibuja cada elemento marcado con data-draw (también al cambiar el ancho de la ventana).
window.dash = (function () {
  const dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  const colors = dark
    ? ['#6E78FF', '#2FD0CF', '#7FCDF0', '#3A9CC6', '#22A8A6']
    : ['#00038A', '#0FB1B0', '#4DB7E6', '#11658A', '#097776'];
  const loaders = {};
  const calcs = {};
  const draws = [];
  const state = { respuestas: { status: 'loading', data: [] } };

  function data(id) {
    return state[id] || (calcs[id] ? { status: state.respuestas.status === 'ok' ? 'loading' : state.respuestas.status, data: [] } : { status: 'missing', data: [] });
  }
  function draw(name, fn) { draws.push([name, fn]); }
  function runDraws() {
    for (const [name, fn] of draws) {
      document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => {
        try { fn(el); } catch (e) { console.error('Error al dibujar', name, e); }
      });
    }
  }
  function computeCalcs() {
    for (const [id, def] of Object.entries(calcs)) {
      try {
        const inputs = def.inputs.map((i) => data(i).data);
        state[id] = { status: 'ok', data: def.fn(...inputs) };
      } catch (e) {
        console.error('Error en el cálculo', id, e);
        state[id] = { status: 'error', data: [], message: String(e) };
      }
    }
  }
  async function load() {
    try {
      const r = await fetch('/api/etp-aspaen' + (ETP.slug ? '?colegio=' + encodeURIComponent(ETP.slug) : ''), { cache: 'no-store' });
      const answer = await r.json();
      if (!r.ok || answer.error) throw new Error(answer?.error?.message || ('HTTP ' + r.status));
      const loader = loaders.respuestas;
      const out = loader ? await loader.fn({ answer, call: async () => ({}), args: {} }) : answer;
      state.respuestas = { status: 'ok', data: out.rows || out };
      computeCalcs();
      const upd = document.getElementById('actualizado');
      if (upd) upd.textContent = 'Datos de la base de datos de este ETP consultados el ' + new Date().toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Mexico_City' });
    } catch (e) {
      console.error(e);
      state.respuestas = { status: 'error', data: [], message: String(e.message || e) };
      for (const id of Object.keys(calcs)) state[id] = { status: 'error', data: [] };
      const upd = document.getElementById('actualizado');
      if (upd) upd.textContent = 'No se pudieron cargar los datos: ' + (e.message || e);
    }
    runDraws();
  }

  let lastW = 0, t;
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => { if (Math.abs(window.innerWidth - lastW) > 4) { lastW = window.innerWidth; runDraws(); } }, 150);
  });
  window.addEventListener('DOMContentLoaded', () => { lastW = window.innerWidth; runDraws(); load(); });

  return {
    colors,
    data,
    draw,
    loader: (id, def) => { loaders[id] = def; },
    calc: (id, def) => { calcs[id] = def; },
    refresh: load
  };
})();
