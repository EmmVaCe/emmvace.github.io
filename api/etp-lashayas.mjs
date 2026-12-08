// Función serverless de Vercel: lee la tabla General de Airtable (solo Colegio Las Hayas)
// y devuelve los registros. El token vive en la variable de entorno AIRTABLE_TOKEN.

const BASE_ID = 'apppWj9qVn5m3y0qW';
const TABLE_ID = 'tblzgMho7OB6mWMer';
const FILTRO = "{Institución Educativa}='Colegio Las Hayas'";
const CAMPOS = [
  'fldsoCO60ZxPxvHJX', 'fldQCARJdWKkLVKyh', 'fldICY7JLFYDnPQle', 'fldFAPZVes5GPFpDY', 'fld7Ej3d0bHJwkSyA',
  'fldJ0FxxDczQVbetv', 'fldna9HOfj3pcLkOL', 'fldb0b3CuHLWCWj3l', 'fldi1G5pOY2PNGOGZ', 'fld5rT0gU2Draxp1C',
  'fldKzFUvTvOlk28Kc', 'fldj5hMKckzWGsQUK', 'fldRCObWWyedqx5Rp', 'fldU3s3o0oBSKSh51', 'fld0Z8mHCiTIE8Ugs',
  'fldXxNI0BtMIXiUds', 'fldyI2yT7VQOqm5WH', 'fldKhZ3ZeXiWWBCXW', 'fldQNKtgWFyxMtRMw', 'fld99nRVlcbwgXq5z',
  'fldUMiCSrREveRgXv', 'fldguhMSdGl61WbIz', 'fldXpyLgh7qZkhYLJ', 'fld1jWklC7RTXvwJV', 'fldZjwZxRKSxEOdqs',
  'fldjZIyxsEDIfJu51', 'fldIadbRQar0vG8Nb', 'fldF13lY5wksEqyvu'
];

export default async function handler(req, res) {
  const token = process.env.ETP_AIRTABLE_TOKEN;
  if (!token) {
    res.status(500).json({ error: { message: 'Falta configurar ETP_AIRTABLE_TOKEN en Vercel.' } });
    return;
  }
  try {
    const records = [];
    let offset;
    let pages = 0;
    do {
      const p = new URLSearchParams();
      p.set('filterByFormula', FILTRO);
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
    } while (offset && pages < 20);

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.status(200).json({ records, metadata: { totalRecordCount: records.length } });
  } catch (e) {
    res.status(500).json({ error: { message: String(e && e.message || e) } });
  }
}
