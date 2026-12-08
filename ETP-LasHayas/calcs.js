// Convierte los registros de Airtable en filas y calcula los indicadores del dashboard.
dash.loader('respuestas', {
  fn: async ({ answer }) => {
    const F = {fldsoCO60ZxPxvHJX:'rol',fldQCARJdWKkLVKyh:'niveles',fldICY7JLFYDnPQle:'apple_teacher',fldFAPZVes5GPFpDY:'otra_certificacion',fld7Ej3d0bHJwkSyA:'dispositivo_docentes',fldJ0FxxDczQVbetv:'dispositivo_docentes_del_colegio',fldna9HOfj3pcLkOL:'dispositivo_estudiantes_del_colegio',fldb0b3CuHLWCWj3l:'dispositivo_estudiantes',fldi1G5pOY2PNGOGZ:'calidad_internet',fld5rT0gU2Draxp1C:'uso_apple_iwork',fldKzFUvTvOlk28Kc:'uso_google_workspace',fldj5hMKckzWGsQUK:'uso_microsoft_office',fldRCObWWyedqx5Rp:'plataformas',fldU3s3o0oBSKSh51:'herramienta_favorita',fld0Z8mHCiTIE8Ugs:'enunciado_uso',fldXxNI0BtMIXiUds:'perfil',fldyI2yT7VQOqm5WH:'opinion_tecnologia',fldKhZ3ZeXiWWBCXW:'etapa_vision',fldQNKtgWFyxMtRMw:'etapa_cultura',fld99nRVlcbwgXq5z:'etapa_capacidad',fldUMiCSrREveRgXv:'etapa_equipo',fldguhMSdGl61WbIz:'etapa_comunidad',fldXpyLgh7qZkhYLJ:'etapa_medicion',fld1jWklC7RTXvwJV:'adopcion_percibida',fldZjwZxRKSxEOdqs:'clasificacion',fldjZIyxsEDIfJu51:'fecha_recepcion',fldIadbRQar0vG8Nb:'resumen_comentario',fldF13lY5wksEqyvu:'acciones_sugeridas'};
    const rows = (answer.records || []).map((r) => {
      const c = r.cellValuesByFieldId || {}; const o = { id: r.id };
      for (const [fid, name] of Object.entries(F)) {
        let v = c[fid];
        if (Array.isArray(v)) v = v.map((x) => (x && x.name) || x).join(' | ');
        else if (v && typeof v === 'object' && 'state' in v) v = v.state === 'generated' ? (v.value ?? null) : null;
        else if (v && typeof v === 'object') v = v.name ?? null;
        o[name] = v ?? null;
      }
      return o;
    });
    return { rows };
  }
});

dash.calc('resumen', {
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const doc = respuestas.filter((r) => r.rol === 'Docente');
    const lid = respuestas.filter((r) => r.rol && r.rol !== 'Docente');
    const top = (rows, k) => { const m = {}; rows.forEach((r) => { if (r[k]) m[r[k]] = (m[r[k]] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null; };
    const net = doc.map((r) => r.calidad_internet).filter((v) => v != null).map(Number);
    const adop = lid.map((r) => r.adopcion_percibida).filter((v) => v != null).map(Number);
    const at = doc.filter((r) => r.apple_teacher);
    const atIni = at.filter((r) => r.apple_teacher !== 'No he comenzado.');
    const atFin = at.filter((r) => r.apple_teacher !== 'No he comenzado.' && r.apple_teacher !== 'Empecé pero no he terminado');
    const prov = doc.filter((r) => r.dispositivo_docentes_del_colegio);
    const provSi = prov.filter((r) => String(r.dispositivo_docentes_del_colegio).startsWith('Sí'));
    const excl = doc.filter((r) => ['uso_apple_iwork', 'uso_google_workspace', 'uso_microsoft_office'].some((k) => r[k] != null && Number(r[k]) > 1)).length;
    const fechas = respuestas.map((r) => r.fecha_recepcion).filter(Boolean).sort();
    const fmt = (s) => s ? new Date(s).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Mexico_City' }) : null;
    return [{
      respuestas: respuestas.length, docentes: doc.length, liderazgo: lid.length,
      internet_promedio: net.length ? Math.round(net.reduce((a, b) => a + b, 0) / net.length * 10) / 10 : null,
      adopcion_promedio_pct: adop.length ? Math.round(adop.reduce((a, b) => a + b, 0) / adop.length * 100) : null,
      apple_completado: atFin.length,
      apple_en_proceso: atIni.length - atFin.length,
      apple_no_comenzado: at.length - atIni.length,
      apple_iniciado_pct: at.length ? Math.round(atIni.length / at.length * 100) : null,
      prov_colegio_pct: prov.length ? Math.round(provSi.length / prov.length * 100) : null,
      perfil_top: top(doc, 'perfil'), enunciado_top: top(doc, 'enunciado_uso'),
      suite_excluidas: excl, fecha_inicio: fmt(fechas[0]), fecha_fin: fmt(fechas[fechas.length - 1])
    }];
  }
});

dash.calc('enunciado', {
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const orden = ['Rara vez uso herramientas tecnológicas.', 'Presento contenidos con herramientas tecnológicas.', 'Ofrezco opciones tecnológicas para tareas y proyectos.', 'Guío a los alumnos en el uso de herramientas tecnológicas.', 'Promuevo el uso tecnológico para actividades imposibles sin ellas.'];
    const rows = respuestas.filter((r) => r.rol === 'Docente' && r.enunciado_uso);
    const m = {}; rows.forEach((r) => { m[r.enunciado_uso] = (m[r.enunciado_uso] || 0) + 1; });
    const keys = [...orden.filter((k) => m[k]), ...Object.keys(m).filter((k) => !orden.includes(k))];
    return keys.map((k) => ({ enunciado: k, docentes: m[k], pct: Math.round(m[k] / rows.length * 100) }));
  }
});

dash.calc('perfil', {
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const orden = ['Vacacionista en casa', 'Turista', 'Aventurero'];
    const rows = respuestas.filter((r) => r.rol === 'Docente' && r.perfil);
    const m = {}; rows.forEach((r) => { m[r.perfil] = (m[r.perfil] || 0) + 1; });
    const keys = [...orden.filter((k) => m[k]), ...Object.keys(m).filter((k) => !orden.includes(k))];
    return keys.map((k) => ({ perfil: k, docentes: m[k], pct: Math.round(m[k] / rows.length * 100) }));
  }
});

dash.calc('dispositivos', {
  inputs: ['respuestas'],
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
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const doc = respuestas.filter((r) => r.rol === 'Docente');
    return [['Google Workspace', 'uso_google_workspace'], ['Microsoft Office', 'uso_microsoft_office'], ['Apple iWork', 'uso_apple_iwork']].map(([suite, k]) => {
      const v = doc.map((r) => r[k]).filter((x) => x != null && Number(x) <= 1).map(Number);
      return { suite, promedio_pct: v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 100) : 0, docentes: v.length };
    });
  }
});

dash.calc('plataformas', {
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const rows = respuestas.filter((r) => r.rol === 'Docente' && r.plataformas);
    const m = {}; rows.forEach((r) => String(r.plataformas).split(' | ').forEach((p) => { m[p] = (m[p] || 0) + 1; }));
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([plataforma, n]) => ({ plataforma, docentes: n, pct: Math.round(n / rows.length * 100) }));
  }
});

dash.calc('favoritas', {
  inputs: ['respuestas'],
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
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const orden = ['Preescolar', 'Primaria Baja', 'Primaria Alta', 'Secundaria', 'Bachillerato'];
    const m = {}; respuestas.filter((r) => r.rol === 'Docente' && r.niveles).forEach((r) => String(r.niveles).split(' | ').forEach((p) => { m[p] = (m[p] || 0) + 1; }));
    const keys = [...orden.filter((k) => m[k]), ...Object.keys(m).filter((k) => !orden.includes(k))];
    return keys.map((nivel) => ({ nivel, docentes: m[nivel] }));
  }
});

dash.calc('etapas', {
  inputs: ['respuestas'],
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
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const rows = respuestas.filter((r) => r.rol && r.rol !== 'Docente' && r.opinion_tecnologia);
    const m = {}; rows.forEach((r) => { m[r.opinion_tecnologia] = (m[r.opinion_tecnologia] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([opinion, n]) => ({ opinion, lideres: n, pct: Math.round(n / rows.length * 100) }));
  }
});

dash.calc('roles', {
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const m = {}; respuestas.forEach((r) => { const k = r.rol || 'Sin rol'; m[k] = (m[k] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([rol, personas]) => ({ rol, personas }));
  }
});

dash.calc('comentarios', {
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const vacio = /^(todo bien|sin comentarios|no hay (comentarios|sugerencias)|ninguna acci[oó]n)/i;
    return respuestas.filter((r) => r.resumen_comentario && !vacio.test(String(r.resumen_comentario).trim()))
      .map((r) => ({ id: r.id, rol: r.rol, clasificacion: r.clasificacion, resumen: r.resumen_comentario, acciones: vacio.test(String(r.acciones_sugeridas || '').trim()) ? null : r.acciones_sugeridas }));
  }
});

dash.calc('adopcion_rol', {
  inputs: ['respuestas'],
  fn: (respuestas) => {
    const m = {};
    respuestas.filter((r) => r.rol && r.rol !== 'Docente' && r.adopcion_percibida != null).forEach((r) => { (m[r.rol] ??= []).push(Number(r.adopcion_percibida)); });
    return Object.entries(m).map(([rol, v]) => ({ rol, minimo: Math.round(Math.min(...v) * 100), maximo: Math.round(Math.max(...v) * 100), promedio: Math.round(v.reduce((a, b) => a + b, 0) / v.length * 100), lideres: v.length }))
      .sort((a, b) => b.promedio - a.promedio);
  }
});
