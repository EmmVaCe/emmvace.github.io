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
      CAMPOS.forEach((f) => p.append('fields[]', f));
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

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.status(200).json({ records, metadata: { totalRecordCount: records.length } });
  } catch (e) {
    res.status(500).json({ error: { message: String(e && e.message || e) } });
  }
}
