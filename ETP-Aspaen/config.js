// Colegios de Aspaen y detección del colegio a partir de la dirección (/ETP-Aspaen/<Colegio>).
window.ETP = (function () {
  const COLEGIOS = {
    AltaMar: { nombre: 'Alta Mar', ciudad: 'Barranquilla' },
    CartagenaDeIndias: { nombre: 'Cartagena de Indias', ciudad: 'Cartagena' },
    Cerezos: { nombre: 'Cerezos', ciudad: 'Manizales' },
    Corales: { nombre: 'Corales', ciudad: 'Barranquilla' },
    GimnasioCartagena: { nombre: 'Gimnasio Cartagena', ciudad: 'Cartagena' },
    Horizontes: { nombre: 'Horizontes', ciudad: 'Manizales' },
    Iragua: { nombre: 'Iragua', ciudad: 'Bogotá' },
    Juanambu: { nombre: 'Juanambú', ciudad: 'Cali' },
    LaFragua: { nombre: 'La Fragua', ciudad: 'Neiva' },
    Saucara: { nombre: 'Saucará', ciudad: 'Bucaramanga' },
    Tacuri: { nombre: 'Tacurí', ciudad: 'Cali' },
    Yumana: { nombre: 'Yumaná', ciudad: 'Neiva' }
  };
  const seg = (location.pathname.split('/').filter(Boolean)[1] || '').replace(/\.html$/, '');
  const slug = Object.keys(COLEGIOS).find((k) => k.toLowerCase() === seg.toLowerCase()) || null;
  const general = !slug;
  const info = general ? { nombre: 'Aspaen', ciudad: '12 colegios' } : COLEGIOS[slug];
  const titulo = general ? 'Aspaen · Perfil de Tecnología Educativa' : 'Aspaen ' + info.nombre + ' · Perfil de Tecnología Educativa';
  const slugPorNombre = Object.fromEntries(Object.entries(COLEGIOS).map(([k, v]) => [v.nombre, k]));
  return { COLEGIOS, slug, general, info, titulo, slugPorNombre, respuestasUrl: 'https://sensei.s.gy/Respuestas-' + (slug || 'Aspaen') };
})();

document.title = ETP.titulo;
document.documentElement.classList.toggle('etp-general', ETP.general);
document.addEventListener('DOMContentLoaded', () => {
  const t = document.getElementById('titulo'); if (t) t.textContent = ETP.titulo;
  const lg = document.getElementById('logo-colegio'); if (lg) { lg.src = '/ETP-Aspaen/assets/logos/' + (ETP.slug || 'Aspaen') + '.png'; lg.alt = ETP.general ? 'Aspaen' : 'Aspaen ' + ETP.info.nombre; }
  const c = document.getElementById('ciudad'); if (c) c.textContent = ETP.general ? 'Resultados de los 12 colegios de Aspaen' : 'Aspaen · ' + ETP.info.ciudad;
  const r = document.getElementById('btn-respuestas');
  if (r) { r.href = ETP.respuestasUrl; r.title = 'Respuestas Individuales ETP — ' + (ETP.general ? 'Todos los colegios Aspaen' : 'Aspaen ' + ETP.info.nombre); }
  document.querySelectorAll(ETP.general ? '[data-only="colegio"]' : '[data-only="general"]').forEach((n) => n.remove());
});
