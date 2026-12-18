// Convierte los registros de Airtable en filas y calcula los indicadores del dashboard.
dash.loader('respuestas', {
  fn: async ({ answer }) => {
    const F = {fldxXR2Cgsvumw1q7:'rol',fldmXFDkX3J4PuOwS:'institucion',fld9VSSGroSZvSNAL:'niveles',fld5g7Rv1XgKj1vrR:'apple_teacher',fldmXe6uPb57HNbuv:'dispositivo_docentes',fldqMKAzecYZIOJt7:'dispositivo_docentes_del_colegio',fldUKDyquAIYiVgqu:'dispositivo_estudiantes_del_colegio',fldXGeDq9yvt0z7wr:'dispositivo_estudiantes',fldiw3awZulyf9Tfn:'calidad_internet',fldrSF5O0imvb3PJW:'uso_apple_iwork',fld9xagEIOvP3oErQ:'uso_google_workspace',fldOugB1zugdLH1Fp:'uso_microsoft_office',fldcXGWIJ5sVu6WhU:'plataformas',fldw40tglf7BGBDte:'herramienta_favorita',fldpOJVxzAmVMEXnJ:'enunciado_uso',fldLhMIgiVACUwbbV:'perfil',fldNULhlrVHtweqd6:'opinion_tecnologia',fldRIEaVBDP59UEpk:'etapa_vision',fldObsRisVLqwOI9N:'etapa_cultura',fldu8vCLrqy6IDUZb:'etapa_capacidad',fldE1W6tjm676T8P9:'etapa_equipo',fldz4D4wxmoYW57qx:'etapa_comunidad',fldm6L89I5N5kO7SO:'etapa_medicion',fldfmL0IT0dC4Ya6T:'adopcion_percibida',fld981v3ObcAcoocl:'clasificacion',fld6mVzXdop1qONM7:'fecha_recepcion',fldOxcT4LrIGaXWWh:'resumen_comentario',fldd7diwbG0LEfRXO:'acciones_sugeridas',fldeV5igKZjyj9jkb:'met_afirmaciones',fldOCLo90mWhX74TJ:'met_satisfaccion',fldI2tEFcqKtNS0JZ:'met_resumen',prev_enunciado:'prev_enunciado'};
    const rows = (answer.records || []).map((r) => {
      const c = r.cellValuesByFieldId || {}; const o = { id: r.id, creado: r.createdTime };
      for (const [fid, name] of Object.entries(F)) {
        let v = c[fid];
        if (Array.isArray(v)) v = v.map((x) => (x && x.name) || x).join(' | ');
        else if (v && typeof v === 'object' && 'state' in v) v = v.state === 'generated' ? (v.value ?? null) : null;
        else if (v && typeof v === 'object') v = v.name ?? null;
        o[name] = v ?? null;
      }
      // La aplicación de diciembre se cargó a partir del 1 de diciembre; la inicial, antes.
      o.fase = String(o.creado || '') >= '2026-12-01' ? 'diciembre' : 'inicial';
      if (o.fase === 'diciembre' && !o.rol) o.rol = 'Docente';
      return o;
    });
    return { rows };
  }
});

// Aplicación inicial del ETP (sep–oct) y aplicación de diciembre (docentes), separadas por fecha de carga.
dash.calc('inicial', { inputs: ['respuestas'], fn: (respuestas) => respuestas.filter((r) => r.fase === 'inicial') });
dash.calc('diciembre', { inputs: ['respuestas'], fn: (respuestas) => respuestas.filter((r) => r.fase === 'diciembre') });

dash.calc('resumen', {
  inputs: ['inicial', 'diciembre'],
  fn: (respuestas, dic) => {
    const doc = respuestas.filter((r) => r.rol === 'Docente');
    const lid = respuestas.filter((r) => r.rol && r.rol !== 'Docente');
    const top = (rows, k) => { const m = {}; rows.forEach((r) => { if (r[k]) m[r[k]] = (m[r[k]] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null; };
    const net = doc.map((r) => r.calidad_internet).filter((v) => v != null).map(Number);
    const adop = lid.map((r) => r.adopcion_percibida).filter((v) => v != null).map(Number);
    const at = doc.filter((r) => r.apple_teacher);
    const atIni = at.filter((r) => r.apple_teacher !== 'No he comenzado.');
    const atFin = at.filter((r) => String(r.apple_teacher).startsWith('Sí'));
    const prov = doc.filter((r) => r.dispositivo_docentes_del_colegio);
    const provSi = prov.filter((r) => String(r.dispositivo_docentes_del_colegio).startsWith('Sí'));
    const excl = doc.filter((r) => ['uso_apple_iwork', 'uso_google_workspace', 'uso_microsoft_office'].some((k) => r[k] != null && Number(r[k]) > 1)).length;
    const fechas = respuestas.map((r) => r.fecha_recepcion || r.creado).filter(Boolean).sort();
    const fechasDic = dic.map((r) => r.fecha_recepcion || r.creado).filter(Boolean).sort();
    const fmt = (s) => s ? new Date(s).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Mexico_City' }) : null;
    return [{
      respuestas: respuestas.length, docentes: doc.length, liderazgo: lid.length, diciembre: dic.length,
      internet_promedio: net.length ? Math.round(net.reduce((a, b) => a + b, 0) / net.length * 10) / 10 : null,
      adopcion_promedio_pct: adop.length ? Math.round(adop.reduce((a, b) => a + b, 0) / adop.length * 100) : null,
      apple_completado: atFin.length,
      apple_en_proceso: atIni.length - atFin.length,
      apple_no_comenzado: at.length - atIni.length,
      apple_iniciado_pct: at.length ? Math.round(atIni.length / at.length * 100) : null,
      prov_colegio_pct: prov.length ? Math.round(provSi.length / prov.length * 100) : null,
      perfil_top: top(doc, 'perfil'), enunciado_top: top(doc, 'enunciado_uso'),
      suite_excluidas: excl, fecha_inicio: fmt(fechas[0]), fecha_fin: fmt(fechas[fechas.length - 1]),
      // aplicación posterior a la capacitación (diciembre)
      dic_perfil_top: top(dic, 'perfil'), dic_enunciado_top: top(dic, 'enunciado_uso'),
      dic_apple_completado: dic.filter((r) => String(r.apple_teacher || '').startsWith('Sí')).length,
      dic_fecha_inicio: fmt(fechasDic[0]), dic_fecha_fin: fmt(fechasDic[fechasDic.length - 1])
    }];
  }
});

dash.calc('enunciado', {
  inputs: ['inicial'],
  fn: (respuestas) => {
    const orden = ['Rara vez uso herramientas tecnológicas.', 'Presento contenidos con herramientas tecnológicas.', 'Ofrezco opciones tecnológicas para tareas y proyectos.', 'Guío a los alumnos en el uso de herramientas tecnológicas.', 'Promuevo el uso tecnológico para actividades imposibles sin ellas.'];
    const rows = respuestas.filter((r) => r.rol === 'Docente' && r.enunciado_uso);
    const m = {}; rows.forEach((r) => { m[r.enunciado_uso] = (m[r.enunciado_uso] || 0) + 1; });
    const keys = [...orden, ...Object.keys(m).filter((k) => !orden.includes(k))];
    return keys.map((k) => ({ enunciado: k, docentes: m[k] || 0, pct: rows.length ? Math.round((m[k] || 0) / rows.length * 100) : 0 }));
  }
});

dash.calc('perfil', {
  inputs: ['inicial'],
  fn: (respuestas) => {
    const orden = ['Vacacionista en casa', 'Turista', 'Aventurero'];
    const rows = respuestas.filter((r) => r.rol === 'Docente' && r.perfil);
    const m = {}; rows.forEach((r) => { m[r.perfil] = (m[r.perfil] || 0) + 1; });
    const keys = [...orden.filter((k) => m[k]), ...Object.keys(m).filter((k) => !orden.includes(k))];
    return keys.map((k) => ({ perfil: k, docentes: m[k], pct: Math.round(m[k] / rows.length * 100) }));
  }
});

dash.calc('dispositivos', {
  inputs: ['inicial'],
  fn: (respuestas) => {
    const doc = respuestas.filter((r) => r.rol === 'Docente');
    const m = {};
    doc.forEach((r) => {
      if (r.dispositivo_docentes) { m[r.dispositivo_docentes] ??= { dispositivo: r.dispositivo_docentes, docentes: 0, estudiantes: 0 }; m[r.dispositivo_docentes].docentes++; }
      if (r.dispositivo_estudiantes) { m[r.dispositivo_estudiantes] ??= { dispositivo: r.dispositivo_estudiantes, docentes: 0, estudiantes: 0 }; m[r.dispositivo_estudiantes].estudiantes++; }
    });
    return Object.values(m).sort((a, b) => (b.docentes + b.estudiantes) - (a.docentes + a.estudiantes));
  }
});

dash.calc('suites', {
  inputs: ['inicial'],
  fn: (respuestas) => {
    const doc = respuestas.filter((r) => r.rol === 'Docente');
    return [['Google Workspace', 'uso_google_workspace'], ['Microsoft Office', 'uso_microsoft_office'], ['Apple iWork', 'uso_apple_iwork']].map(([suite, k]) => {
      const v = doc.map((r) => r[k]).filter((x) => x != null && Number(x) <= 1).map(Number);
      return { suite, promedio_pct: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 100) : 0, docentes: v.length };
    });
  }
});

dash.calc('plataformas', {
  inputs: ['inicial'],
  fn: (respuestas) => {
    const rows = respuestas.filter((r) => r.rol === 'Docente' && r.plataformas);
    const m = {}; rows.forEach((r) => String(r.plataformas).split(' | ').forEach((p) => { m[p] = (m[p] || 0) + 1; }));
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([plataforma, n]) => ({ plataforma, docentes: n, pct: Math.round(n / rows.length * 100) }));
  }
});

dash.calc('favoritas', {
  inputs: ['inicial'],
  fn: (respuestas) => {
    const alias = {'classroom': 'Google Classroom', 'google classroom': 'Google Classroom', 'google slides': 'Google Slides', 'google presentations': 'Google Slides', 'slides': 'Google Slides', 'canva': 'Canva', 'camba educación': 'Canva', 'canva educación': 'Canva', 'canva para educación': 'Canva', 'kahoot': 'Kahoot', 'youtube': 'YouTube', 'wordwall': 'Wordwall', 'sheets': 'Google Sheets', 'chrome': 'Chrome'};
    const skip = ['no tengo', 'ninguna', 'ninguno', '', 'na', 'n/a', 'n.a.', 'no aplica', 'nada', 'ninguna en particular'];
    const m = {};
    respuestas.filter((r) => r.rol === 'Docente' && r.herramienta_favorita).forEach((r) => {
      const seen = new Set();
      String(r.herramienta_favorita).split(/,|\/|\sy\s/i).map((s) => s.trim().replace(/\s+/g, ' ')).forEach((s) => {
        const low = s.toLowerCase();
        if (skip.includes(low) || /^no\s/.test(low) || !/[a-záéíóúñ]/i.test(low) || low.replace(/[^a-záéíóúñ]/gi, '').length < 2 || low.split(' ').length > 4) return;
        const name = alias[low] || (low === 'classrrom' ? 'Google Classroom' : (low === 'gamma' ? 'Gamma' : s.charAt(0).toUpperCase() + s.slice(1)));
        if (!seen.has(name)) { seen.add(name); m[name] = (m[name] || 0) + 1; }
      });
    });
    return Object.entries(m).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 20).map(([herramienta, docentes]) => ({ herramienta, docentes }));
  }
});

dash.calc('niveles', {
  inputs: ['inicial'],
  fn: (respuestas) => {
    const orden = ['Preescolar', 'Primaria Baja', 'Primaria Alta', 'Secundaria', 'Bachillerato', 'Carrera', 'Posgrado'];
    const m = {}; respuestas.filter((r) => r.rol === 'Docente' && r.niveles).forEach((r) => String(r.niveles).split(' | ').forEach((p) => { m[p] = (m[p] || 0) + 1; }));
    const keys = [...orden.filter((k) => m[k]), ...Object.keys(m).filter((k) => !orden.includes(k))];
    return keys.map((nivel) => ({ nivel, docentes: m[nivel] }));
  }
});

dash.calc('etapas', {
  inputs: ['inicial'],
  fn: (respuestas) => {
    const dims = [['Visión', 'etapa_vision'], ['Cultura', 'etapa_cultura'], ['Capacidad', 'etapa_capacidad'], ['Equipo', 'etapa_equipo'], ['Comunidad', 'etapa_comunidad'], ['Medición del éxito', 'etapa_medicion']];
    const lid = respuestas.filter((r) => r.rol && r.rol !== 'Docente');
    return dims.map(([dimension, k]) => {
      const v = lid.map((r) => r[k]).filter(Boolean);
      return { dimension, Definir: v.filter((x) => x === 'Definir').length, Desarrollar: v.filter((x) => x === 'Desarrollar').length, Crecer: v.filter((x) => x === 'Crecer').length, respuestas: v.length };
    });
  }
});

dash.calc('opinion', {
  inputs: ['inicial'],
  fn: (respuestas) => {
    const rows = respuestas.filter((r) => r.rol && r.rol !== 'Docente' && r.opinion_tecnologia);
    const m = {}; rows.forEach((r) => { m[r.opinion_tecnologia] = (m[r.opinion_tecnologia] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([opinion, n]) => ({ opinion, lideres: n, pct: Math.round(n / rows.length * 100) }));
  }
});

dash.calc('roles', {
  inputs: ['inicial'],
  fn: (respuestas) => {
    const m = {}; respuestas.forEach((r) => { const k = r.rol || 'Sin rol'; m[k] = (m[k] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([rol, personas]) => ({ rol, personas }));
  }
});

dash.calc('comentarios', {
  inputs: ['inicial'],
  fn: (respuestas) => {
    const vacio = /^(todo bien|sin comentarios?|no hay (comentarios|sugerencias)|ninguna acci[oó]n)/i;
    return respuestas.filter((r) => r.resumen_comentario && !vacio.test(String(r.resumen_comentario).trim()))
      .map((r) => ({ id: r.id, rol: r.rol, colegio: r.institucion, clasificacion: r.clasificacion, resumen: r.resumen_comentario, acciones: vacio.test(String(r.acciones_sugeridas || '').trim()) ? null : r.acciones_sugeridas }));
  }
});

dash.calc('adopcion_rol', {
  inputs: ['inicial'],
  fn: (respuestas) => {
    const m = {};
    respuestas.filter((r) => r.rol && r.rol !== 'Docente' && r.adopcion_percibida != null).forEach((r) => { (m[r.rol] ??= []).push(Number(r.adopcion_percibida)); });
    return Object.entries(m).map(([rol, v]) => ({ rol, minimo: Math.round(Math.min(...v) * 100), maximo: Math.round(Math.max(...v) * 100), promedio: Math.round(v.reduce((a, b) => a + b, 0) / v.length * 100), lideres: v.length }))
      .sort((a, b) => b.promedio - a.promedio);
  }
});


// ---------- capacitación MET ----------
const metNivel = (v) => { const m = String(v || '').match(/★/g); return m ? m.length : null; };
const metEtiqueta = (v) => String(v || '').replace(/[★☆]/g, '').trim();

dash.calc('met_satisfaccion', {
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const rows = respuestas.filter((r) => r.met_satisfaccion);
    const orden = [5, 4, 3, 2, 1];
    const m = {}; rows.forEach((r) => { const n = metNivel(r.met_satisfaccion); if (n) m[n] = { n, etiqueta: metEtiqueta(r.met_satisfaccion), personas: (m[n]?.personas || 0) + 1 }; });
    const nombres = { 5: 'Extremadamente satisfecho', 4: 'Algo satisfecho', 3: 'Ni satisfecho ni insatisfecho', 2: 'Algo insatisfecho', 1: 'Extremadamente insatisfecho' };
    return orden.map((n) => ({ nivel: n, etiqueta: m[n]?.etiqueta || nombres[n], personas: m[n]?.personas || 0, pct: rows.length ? Math.round((m[n]?.personas || 0) / rows.length * 100) : 0, total: rows.length }));
  }
});

dash.calc('met_resumen', {
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const v = respuestas.map((r) => metNivel(r.met_satisfaccion)).filter((x) => x != null);
    const satisf = v.filter((x) => x >= 4).length;
    return [{ respuestas: v.length, promedio: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null, satisfechos_pct: v.length ? Math.round(satisf / v.length * 100) : null }];
  }
});

dash.calc('met_afirmaciones', {
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const rows = respuestas.filter((r) => r.met_afirmaciones || r.met_satisfaccion);
    const m = {}; rows.forEach((r) => String(r.met_afirmaciones || '').split(' | ').filter(Boolean).forEach((p) => { m[p] = (m[p] || 0) + 1; }));
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([afirmacion, n]) => ({ afirmacion: afirmacion.replace(/\.$/, ''), personas: n, pct: rows.length ? Math.round(n / rows.length * 100) : 0 }));
  }
});

dash.calc('met_comentarios', {
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const vacio = /^(sin comentarios?|no hay (comentarios|sugerencias)|ninguna acci[oó]n)/i;
    return respuestas.filter((r) => r.met_resumen && !vacio.test(String(r.met_resumen).trim()))
      .map((r) => ({ id: r.id, rol: r.rol || 'Docente', colegio: r.institucion, satisfaccion: metEtiqueta(r.met_satisfaccion) || null, nivel: metNivel(r.met_satisfaccion), resumen: r.met_resumen }));
  }
});

// ---------- comparativo por colegio (solo en el general) ----------
dash.calc('comparativo', {
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const TRANSF = ['Guío a los alumnos en el uso de herramientas tecnológicas.', 'Promuevo el uso tecnológico para actividades imposibles sin ellas.'];
    const g = {}; respuestas.forEach((r) => { (g[r.institucion || 'Sin colegio'] ??= []).push(r); });
    const prom = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
    return Object.entries(g).map(([colegio, rs]) => {
      const ini = rs.filter((r) => r.fase === 'inicial');
      const doc = ini.filter((r) => r.rol === 'Docente');
      const lid = ini.filter((r) => r.rol && r.rol !== 'Docente');
      const en = doc.filter((r) => r.enunciado_uso);
      const enD = rs.filter((r) => r.fase === 'diciembre' && r.enunciado_uso);
      const at = doc.filter((r) => r.apple_teacher);
      const adop = prom(lid.map((r) => r.adopcion_percibida).filter((v) => v != null).map(Number));
      const net = prom(doc.map((r) => r.calidad_internet).filter((v) => v != null).map(Number));
      const met = prom(rs.map((r) => metNivel(r.met_satisfaccion)).filter((v) => v != null));
      return {
        colegio, respuestas: rs.filter((r) => r.fase === 'inicial').length, docentes: doc.length, liderazgo: lid.length, diciembre: rs.filter((r) => r.fase === 'diciembre').length,
        transformacion_dic_pct: enD.length ? Math.round(enD.filter((r) => TRANSF.includes(r.enunciado_uso)).length / enD.length * 100) : null,
        transformacion_pct: en.length ? Math.round(en.filter((r) => TRANSF.includes(r.enunciado_uso)).length / en.length * 100) : null,
        adopcion_pct: adop == null ? null : Math.round(adop * 100),
        apple_pct: at.length ? Math.round(at.filter((r) => r.apple_teacher !== 'No he comenzado.').length / at.length * 100) : null,
        apple_dic_pct: (() => { const ad = rs.filter((r) => r.fase === 'diciembre' && r.apple_teacher); return ad.length ? Math.round(ad.filter((r) => !String(r.apple_teacher).startsWith('No he')).length / ad.length * 100) : null; })(),
        internet: net == null ? null : Math.round(net * 10) / 10,
        met: met == null ? null : Math.round(met * 10) / 10
      };
    }).sort((a, b) => a.colegio.localeCompare(b.colegio, 'es'));
  }
});


// ---------- antes y después (docentes: aplicación inicial vs. diciembre) ----------
dash.calc('antes_despues', {
  inputs: ['inicial', 'diciembre'],
  fn: (inicial, dic) => {
    const fases = [['Inicial (sep–oct)', inicial.filter((r) => r.rol === 'Docente')], ['Diciembre', dic]];
    const SAMR = [['Rara vez', 'Rara vez uso herramientas tecnológicas.'], ['Sustitución', 'Presento contenidos con herramientas tecnológicas.'], ['Aumento', 'Ofrezco opciones tecnológicas para tareas y proyectos.'], ['Modificación', 'Guío a los alumnos en el uso de herramientas tecnológicas.'], ['Redefinición', 'Promuevo el uso tecnológico para actividades imposibles sin ellas.']];
    const PERFIL = ['Vacacionista en casa', 'Turista', 'Aventurero'];
    const APPLE = [['Completado', (v) => String(v).startsWith('Sí')], ['En proceso', (v) => String(v).startsWith('Empecé')], ['No ha comenzado', (v) => String(v).startsWith('No he')]];
    const dist = (rows, key, cats) => {
      const v = rows.filter((r) => r[key]);
      return { n: v.length, partes: cats.map(([nombre, test]) => { const k = v.filter((r) => test(r[key])).length; return { nombre, n: k, pct: v.length ? Math.round(k / v.length * 100) : 0 }; }) };
    };
    const prom = (a) => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null;
    return fases.map(([fase, rows]) => {
      const samr = dist(rows, 'enunciado_uso', SAMR.map(([n, e]) => [n, (v) => v === e]));
      const transf = samr.n ? Math.round((samr.partes[3].n + samr.partes[4].n) / samr.n * 100) : null;
      const apple = dist(rows, 'apple_teacher', APPLE);
      return {
        fase, docentes: rows.length, samr, transformacion_pct: transf,
        perfil: dist(rows, 'perfil', PERFIL.map((p) => [p, (v) => v === p])),
        apple, apple_completado_pct: apple.n ? apple.partes[0].pct : null,
        internet: prom(rows.map((r) => r.calidad_internet).filter((v) => v != null).map(Number))
      };
    });
  }
});


// ---------- movimientos SAMR de la misma persona (inicial → diciembre) ----------
dash.calc('movimientos', {
  inputs: ['diciembre'],
  fn: (dic) => {
    const NIVELES = ['Rara vez', 'Sustitución', 'Aumento', 'Modificación', 'Redefinición'];
    const ENUN = ['Rara vez uso herramientas tecnológicas.', 'Presento contenidos con herramientas tecnológicas.', 'Ofrezco opciones tecnológicas para tareas y proyectos.', 'Guío a los alumnos en el uso de herramientas tecnológicas.', 'Promuevo el uso tecnológico para actividades imposibles sin ellas.'];
    const con = dic.filter((r) => r.enunciado_uso);
    const pares = con.filter((r) => ENUN.includes(r.prev_enunciado) && ENUN.includes(r.enunciado_uso));
    const m = {};
    pares.forEach((r) => { const a = ENUN.indexOf(r.prev_enunciado), b = ENUN.indexOf(r.enunciado_uso); const k = a + '-' + b; m[k] ??= { de: a, a: b, desde: NIVELES[a], hacia: NIVELES[b], cambio: b - a, docentes: 0 }; m[k].docentes++; });
    const flujos = Object.values(m).sort((x, y) => y.docentes - x.docentes || y.cambio - x.cambio);
    const subieron = pares.filter((r) => ENUN.indexOf(r.enunciado_uso) > ENUN.indexOf(r.prev_enunciado)).length;
    const bajaron = pares.filter((r) => ENUN.indexOf(r.enunciado_uso) < ENUN.indexOf(r.prev_enunciado)).length;
    return [{ niveles: NIVELES, flujos, emparejados: pares.length, subieron, igual: pares.length - subieron - bajaron, bajaron, sin_par: con.length - pares.length, total_dic: con.length }];
  }
});
