// Función serverless de Vercel: lee la tabla Aspaen de Airtable y devuelve las respuestas
// de un colegio (?colegio=AltaMar) o de todos. Solo pide campos sin datos personales (sin nombres).
// El token vive en la variable de entorno ETP_AIRTABLE_TOKEN.

const BASE_ID = 'apppWj9qVn5m3y0qW';
const TABLE_ID = 'tblHbOaYEwO8LoHMW';
const COLEGIOS = {
  AltaMar: 'Alta Mar', CartagenaDeIndias: 'Cartagena de Indias', Cerezos: 'Cerezos', Corales: 'Corales',
  GimnasioCartagena: 'Gimnasio Cartagena', Horizontes: 'Horizontes', Iragua: 'Iragua', Juanambu: 'Juanambú',
  LaFragua: 'La Fragua', Saucara: 'Saucará', Tacuri: 'Tacurí', Yumana: 'Yumaná'
};
const CAMPOS = [
  'fldxXR2Cgsvumw1q7', 'fldmXFDkX3J4PuOwS', 'fld9VSSGroSZvSNAL', 'fld5g7Rv1XgKj1vrR', 'fldmXe6uPb57HNbuv',
  'fldqMKAzecYZIOJt7', 'fldUKDyquAIYiVgqu', 'fldXGeDq9yvt0z7wr', 'fldiw3awZulyf9Tfn', 'fldrSF5O0imvb3PJW',
  'fld9xagEIOvP3oErQ', 'fldOugB1zugdLH1Fp', 'fldcXGWIJ5sVu6WhU', 'fldw40tglf7BGBDte', 'fldpOJVxzAmVMEXnJ',
  'fldLhMIgiVACUwbbV', 'fldNULhlrVHtweqd6', 'fldRIEaVBDP59UEpk', 'fldObsRisVLqwOI9N', 'fldu8vCLrqy6IDUZb',
  'fldE1W6tjm676T8P9', 'fldz4D4wxmoYW57qx', 'fldm6L89I5N5kO7SO', 'fldfmL0IT0dC4Ya6T', 'fld981v3ObcAcoocl',
  'fld6mVzXdop1qONM7', 'fldOxcT4LrIGaXWWh', 'fldd7diwbG0LEfRXO', 'fldeV5igKZjyj9jkb', 'fldOCLo90mWhX74TJ',
  'fldI2tEFcqKtNS0JZ'
];
// Solo para emparejar a la misma persona entre aplicaciones; nunca se devuelven.
const NOMBRE = 'fldAOxSdqZOhq7dYa';
const ROL = 'fldxXR2Cgsvumw1q7', COLEGIO = 'fldmXFDkX3J4PuOwS', ENUNCIADO = 'fldpOJVxzAmVMEXnJ';

export default async function handler(req, res) {
  const token = process.env.ETP_AIRTABLE_TOKEN;
  if (!token) {
    res.status(500).json({ error: { message: 'Falta configurar ETP_AIRTABLE_TOKEN en Vercel.' } });
    return;
  }
  const slug = String((req.query && req.query.colegio) || '').trim();
  let filtro = '';
  if (slug) {
    const nombre = Object.entries(COLEGIOS).find(([k]) => k.toLowerCase() === slug.toLowerCase())?.[1];
    if (!nombre) {
      res.status(404).json({ error: { message: 'No se encontró el colegio solicitado.' } });
      return;
    }
    filtro = `{Institución Educativa}='${nombre}'`;
  }
  try {
    const records = [];
    let offset;
    let pages = 0;
    do {
      const p = new URLSearchParams();
      if (filtro) p.set('filterByFormula', filtro);
      p.set('returnFieldsByFieldId', 'true');
      p.set('pageSize', '100');
      [...CAMPOS, NOMBRE].forEach((f) => p.append('fields[]', f));
      if (offset) p.set('offset', offset);
      const r = await fetch(`https://api.airtable.com/v0/${BASE_ID}/${TABLE_ID}?${p}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await r.json();
      if (!r.ok) {
        res.status(r.status).json({ error: { message: body?.error?.message || body?.error?.type || 'Error de Airtable' } });
        return;
      }
      for (const rec of body.records || []) {
        records.push({ id: rec.id, createdTime: rec.createdTime, cellValuesByFieldId: rec.fields || {} });
      }
      offset = body.offset;
      pages++;
    } while (offset && pages < 30);

    const emparejados = emparejar(records);
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.status(200).json({ records, metadata: { totalRecordCount: records.length, emparejados } });
  } catch (e) {
    res.status(500).json({ error: { message: String(e && e.message || e) } });
  }
}

// Empareja cada respuesta de diciembre (cargada desde el 1 de diciembre) con la respuesta inicial de la misma persona
// en el mismo colegio, comparando el nombre normalizado. Agrega «prev_enunciado» y borra los nombres.
const VACIAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'da', 'do']);
function tokens(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-zñ ]/g, ' ').split(/\s+/).filter((t) => t.length > 1 && !VACIAS.has(t));
}
function emparejar(records) {
  const esDic = (r) => String(r.createdTime || '') >= '2026-12-01';
  const iniciales = records.filter((r) => !esDic(r));
  const usados = new Set();
  let n = 0;
  for (const r of records.filter(esDic)) {
    const c = r.cellValuesByFieldId; const t = tokens(c[NOMBRE]);
    let mejor = null, mejorPuntos = 0;
    for (const i of iniciales) {
      const ci = i.cellValuesByFieldId;
      if (ci[COLEGIO] !== c[COLEGIO] || usados.has(i.id) || !ci[ENUNCIADO]) continue;
      const ti = tokens(ci[NOMBRE]);
      const comunes = t.filter((x) => ti.includes(x)).length;
      const minimo = Math.min(t.length, ti.length);
      if (comunes >= 2 && comunes >= minimo - 1 && (t[0] === ti[0] || comunes >= 3) && (comunes > mejorPuntos || (comunes === mejorPuntos && mejor && i.createdTime > mejor.createdTime))) { mejor = i; mejorPuntos = comunes; }
    }
    if (mejor) { c.prev_enunciado = mejor.cellValuesByFieldId[ENUNCIADO]; usados.add(mejor.id); n++; }
  }
  for (const r of records) delete r.cellValuesByFieldId[NOMBRE];
  return n;
}
