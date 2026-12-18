// Dibujos del dashboard (barras, nubes, waffle, gauge, cascada, treemap, etc.).
(function () {
  const C = dash.colors;
  const A = '/ETP-Aspaen/assets/';

  // ---------- utilidades ----------
  function gate(el, d) {
    if (d.status === 'loading') { el.classList.add('dash-skeleton'); return false; }
    el.classList.remove('dash-skeleton');
    if (d.status !== 'ok') {
      const p = document.createElement('div'); p.className = 'lh-err'; p.textContent = 'No se pudo cargar este dato.';
      el.replaceChildren(p);
      return false;
    }
    return true;
  }
  function makeTip(el) {
    const tip = document.createElement('div'); tip.className = 'lh-tip'; tip.hidden = true;
    const show = (ev, title, lines) => {
      const b = document.createElement('b'); b.textContent = title;
      tip.replaceChildren(b, ...lines.map((l) => { const d = document.createElement('div'); d.textContent = l; return d; }));
      tip.hidden = false;
      const rc = el.getBoundingClientRect(); let x = ev.clientX - rc.left + 12;
      if (x + tip.offsetWidth > el.clientWidth) x = Math.max(0, ev.clientX - rc.left - tip.offsetWidth - 12);
      tip.style.left = x + 'px'; tip.style.top = (ev.clientY - rc.top + 12) + 'px';
    };
    const hide = () => { tip.hidden = true; };
    return { tip, show, hide, on(node, title, lines) { node.addEventListener('mousemove', (ev) => show(ev, title, lines)); node.addEventListener('mouseleave', hide); } };
  }
  function bars(el, items, max) {
    el.replaceChildren();
    const T = makeTip(el);
    items.forEach((it) => {
      const row = document.createElement('div'); row.className = 'lh-row';
      const lab = document.createElement('div'); lab.className = 'lh-row-label'; lab.textContent = it.label;
      const val = document.createElement('div'); val.className = 'lh-row-val'; val.textContent = it.valText;
      const tr = document.createElement('div'); tr.className = 'lh-track';
      it.segs.forEach((s) => { const b = document.createElement('div'); b.className = 'lh-bar'; b.style.width = (max ? s.v / max * 100 : 0) + '%'; b.style.background = s.color; tr.appendChild(b); });
      row.append(lab, val, tr);
      T.on(row, it.label, it.tipLines);
      el.appendChild(row);
    });
    el.appendChild(T.tip);
  }
  function simple(id, labelKey, valKey, opts = {}) {
    return (el) => {
      const d = dash.data(id); if (!gate(el, d)) return;
      const max = opts.max ?? d3.max(d.data, (r) => r[valKey]) ?? 0;
      bars(el, d.data.map((r) => ({
        label: String(r[labelKey]),
        segs: [{ v: r[valKey], color: C[0] }],
        valText: opts.valFmt ? opts.valFmt(r) : String(r[valKey]),
        tipLines: opts.tip ? opts.tip(r) : [String(r[valKey])]
      })), max);
    };
  }
  const text = (field, fmt) => (el) => {
    const d = dash.data('resumen'); if (!gate(el, d)) return;
    const v = d.data[0]?.[field]; el.textContent = v == null ? '—' : (fmt ? fmt(v) : String(v));
  };

  document.querySelectorAll('.lh-sw0').forEach((e) => { e.style.background = C[0]; });
  document.querySelectorAll('.lh-sw1').forEach((e) => { e.style.background = C[1]; });
  document.querySelectorAll('.lh-sw2').forEach((e) => { e.style.background = C[2]; });

  // ---------- textos ----------
  const SAMR = {'Presento contenidos con herramientas tecnológicas.': 'Sustitución', 'Ofrezco opciones tecnológicas para tareas y proyectos.': 'Aumento', 'Guío a los alumnos en el uso de herramientas tecnológicas.': 'Modificación', 'Promuevo el uso tecnológico para actividades imposibles sin ellas.': 'Redefinición'};
  // Encabezado: resultados de la aplicación posterior a la capacitación (diciembre);
  // si un colegio aún no tiene respuestas de diciembre, muestra los de la aplicación inicial.
  const negrita = (t) => { const b = document.createElement('b'); b.textContent = t; return b; };
  dash.draw('h_sub', (el) => {
    const d = dash.data('resumen'); if (!gate(el, d)) return;
    const r = d.data[0] || {};
    el.textContent = r.diciembre
      ? 'Education Technology Profile 6.0 · aplicación posterior a la capacitación' + (r.dic_fecha_inicio ? (r.dic_fecha_inicio === r.dic_fecha_fin ? ' del ' + r.dic_fecha_inicio : ' del ' + r.dic_fecha_inicio + ' al ' + r.dic_fecha_fin) : '')
      : 'Education Technology Profile 6.0 · aplicación inicial del ' + r.fecha_inicio + ' al ' + r.fecha_fin;
  });
  dash.draw('h_take', (el) => {
    const d = dash.data('resumen'); if (!gate(el, d)) return;
    const r = d.data[0] || {};
    const dic = !!r.diciembre;
    const perfil = dic ? r.dic_perfil_top : r.perfil_top, enun = dic ? r.dic_enunciado_top : r.enunciado_top, apple = dic ? r.dic_apple_completado : r.apple_completado;
    el.replaceChildren();
    if (dic) el.append('Después de la capacitación respondieron ', negrita(r.diciembre), r.diciembre === 1 ? ' docente.' : ' docentes.');
    else el.append('En la aplicación inicial respondieron ', negrita(r.respuestas), ' personas.');
    if (perfil) el.append(' Entre los docentes predomina el perfil ', negrita(perfil));
    if (enun) {
      el.append(perfil ? ', y el uso más común de la tecnología es «' : ' El uso más común de la tecnología es «', String(enun).replace(/\.$/, ''), '»');
      const nivel = SAMR[enun]; if (nivel) el.append(', que corresponde al nivel ', negrita(nivel), ' del modelo SAMR');
    }
    if (perfil || enun) el.append('.');
    el.append(' Docentes que ya completaron Apple Teacher: ', negrita(apple), '.');
    if (dic) el.append(' En la aplicación inicial habían respondido ', negrita(r.respuestas), ' personas.');
    else el.append(' Aún no hay respuestas de este colegio posteriores a la capacitación.');
  });
  dash.draw('k_resp', text('respuestas'));
  dash.draw('k_doc', text('docentes'));
  dash.draw('k_lid', text('liderazgo'));
  dash.draw('k_net', text('internet_promedio', (v) => d3.format('.1f')(v)));
  dash.draw('k_adop', text('adopcion_promedio_pct', (v) => v + '%'));
  dash.draw('k_apple', text('apple_iniciado_pct', (v) => v + '%'));
  dash.draw('k_apple_c', text('apple_completado'));
  dash.draw('k_apple_p', text('apple_en_proceso'));
  dash.draw('k_apple_n', text('apple_no_comenzado'));
  dash.draw('k_prov', text('prov_colegio_pct', (v) => v + '%'));
  dash.draw('n_excl', text('suite_excluidas'));

  // ---------- indicadores ----------
  dash.draw('barra_resp', (el) => {
    const d = dash.data('resumen'); if (!gate(el, d)) return;
    const r = d.data[0] || {};
    const groups = [['Docentes', r.docentes || 0, C[0]], ['Liderazgo', r.liderazgo || 0, C[1]]];
    const total = d3.sum(groups, (g) => g[1]) || 1;
    el.replaceChildren();
    const T = makeTip(el);
    const bar = document.createElement('div'); bar.className = 'lh-stackbar';
    groups.forEach(([name, n, color]) => {
      const s = document.createElement('div'); s.className = 'lh-stackseg'; s.style.width = (n / total * 100) + '%'; s.style.background = color;
      T.on(s, name, [n + ' de ' + total + ' respuestas (' + Math.round(n / total * 100) + '%)']);
      bar.appendChild(s);
    });
    el.append(bar, T.tip);
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Barra apilada: ' + groups.map((g) => g[0] + ' ' + g[1]).join(', '));
  });

  dash.draw('k_net_stars', (el) => {
    const d = dash.data('resumen'); if (!gate(el, d)) return;
    const v = d.data[0]?.internet_promedio;
    if (v == null) { el.textContent = '—'; return; }
    const base = document.createElement('span'); base.className = 'lh-stars-base'; base.textContent = '★★★★★';
    const fill = document.createElement('span'); fill.className = 'lh-stars-fill'; fill.textContent = '★★★★★';
    fill.style.color = C[0]; fill.style.width = Math.max(0, Math.min(1, v / 5)) * 100 + '%';
    el.replaceChildren(base, fill);
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', d3.format('.1f')(v) + ' de 5 estrellas');
  });

  dash.draw('gauge_apple', (el) => {
    const d = dash.data('resumen'); if (!gate(el, d)) return;
    const r = d.data[0] || {};
    el.replaceChildren();
    medidor(el, r.apple_completado || 0, r.apple_en_proceso || 0, r.apple_no_comenzado || 0);
  });
  function medidor(el, comp, proc, no) {
    const segs = [[comp, C[0]], [proc, C[1]]];
    const total = comp + proc + no || 1;
    const W = 220, H = 124, R = 100, w = 18;
    const svg = d3.select(el).append('svg').attr('viewBox', `${-W / 2} ${-R - 6} ${W} ${H}`).attr('width', '100%').attr('role', 'img')
      .attr('aria-label', 'Medidor: ' + Math.round((comp + proc) / total * 100) + '% de los docentes ya iniciaron Apple Teacher');
    const arc = d3.arc().innerRadius(R - w).outerRadius(R).cornerRadius(2);
    const a0 = -Math.PI / 2, a1 = Math.PI / 2, span = a1 - a0;
    svg.append('path').attr('d', arc({ startAngle: a0, endAngle: a1 })).style('fill', 'var(--cds-chart-grid)');
    let acc = a0;
    segs.forEach(([n, color]) => {
      if (!n) return;
      const end = acc + span * n / total;
      svg.append('path').attr('d', arc({ startAngle: acc, endAngle: Math.max(end, acc + 0.02) })).style('fill', color);
      acc = end;
    });
    [['0%', a0], ['100%', a1]].forEach(([t, a]) => svg.append('text').attr('x', Math.sin(a) * (R - w / 2)).attr('y', 16).attr('text-anchor', 'middle')
      .style('font-size', '11px').style('fill', 'var(--cds-text-secondary)').text(t));
  }

  // ---------- docentes ----------
  dash.draw('ch_enunciado', (el) => {
    const d = dash.data('enunciado'); if (!gate(el, d)) return;
    el.replaceChildren();
    const rows = d.data;
    const T = makeTip(el);
    const W = Math.max(260, el.clientWidth || 360), H = 272, m = { t: 24, r: 4, b: 72, l: 4 };
    const x = d3.scaleBand().domain(rows.map((r) => r.enunciado)).range([m.l, W - m.r]).padding(0.25);
    const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.docentes) || 1]).range([H - m.b, m.t]);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('role', 'img')
      .attr('aria-label', 'Barras verticales: ' + rows.map((r) => (SAMR[r.enunciado] || r.enunciado) + ' ' + r.docentes).join(', '));
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', H - m.b).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)');
    rows.forEach((r) => {
      const cx = x(r.enunciado) + x.bandwidth() / 2;
      svg.append('rect').attr('x', x(r.enunciado)).attr('width', x.bandwidth()).attr('y', y(r.docentes)).attr('height', Math.max(1, y(0) - y(r.docentes)))
        .attr('rx', 3).style('fill', SAMR[r.enunciado] ? C[0] : 'var(--cds-chart-muted)')
        .on('mousemove', (ev) => T.show(ev, (SAMR[r.enunciado] ? SAMR[r.enunciado] + ': ' : '') + r.enunciado.replace(/\.$/, ''), [r.docentes ? r.docentes + (r.docentes === 1 ? ' docente · ' : ' docentes · ') + r.pct + '% de quienes respondieron' : '0 respuestas · 0%']))
        .on('mouseleave', T.hide);
      svg.append('text').attr('x', cx).attr('y', y(r.docentes) - 6).attr('text-anchor', 'middle').style('font-size', '12px')
        .style('fill', 'var(--color-fg)').style('font-variant-numeric', 'tabular-nums').text(r.docentes ? r.docentes + ' · ' + r.pct + '%' : '0 respuestas · 0%');
      if (SAMR[r.enunciado]) svg.append('text').attr('x', cx).attr('y', H - m.b + 18).attr('text-anchor', 'middle').style('font-size', '12px')
        .style('font-weight', '500').style('fill', 'var(--color-fg)').text(SAMR[r.enunciado]);
    });
    const grupos = [['Mejora', ['Sustitución', 'Aumento']], ['Transformación', ['Modificación', 'Redefinición']]];
    const porNivel = {}; rows.forEach((r) => { if (SAMR[r.enunciado]) porNivel[SAMR[r.enunciado]] = r.enunciado; });
    grupos.forEach(([nombre, niveles]) => {
      const ks = niveles.map((n) => porNivel[n]).filter(Boolean); if (!ks.length) return;
      const x1 = d3.min(ks, (k) => x(k)) + 2, x2 = d3.max(ks, (k) => x(k) + x.bandwidth()) - 2, yb = H - m.b + 32, xm = (x1 + x2) / 2;
      svg.append('path').attr('d', `M${x1},${yb - 7}V${yb}H${x2}V${yb - 7}M${xm},${yb}V${yb + 5}`)
        .style('fill', 'none').style('stroke', 'var(--cds-chart-reference)').style('stroke-width', 1.5);
      svg.append('text').attr('x', xm).attr('y', yb + 21).attr('text-anchor', 'middle').style('font-size', '13px')
        .style('font-weight', '600').style('fill', dash.colors[0]).text(nombre);
    });
    el.appendChild(T.tip);
  });

  const ICONOS_PERFIL = { 'Vacacionista en casa': A + 'perfil-vacacionista.png', 'Turista': A + 'perfil-turista.png', 'Aventurero': A + 'perfil-aventurero.png' };
  const perfilBars = simple('perfil', 'perfil', 'docentes', { valFmt: (r) => r.docentes + ' · ' + r.pct + '%', tip: (r) => [r.docentes + ' docentes', r.pct + '% de quienes respondieron'] });
  dash.draw('ch_perfil', (el) => {
    perfilBars(el);
    const d = dash.data('perfil'); if (d.status !== 'ok') return;
    el.querySelectorAll('.lh-row').forEach((row, i) => {
      const src = ICONOS_PERFIL[d.data[i]?.perfil]; if (!src) return;
      const img = document.createElement('img'); img.src = src; img.alt = d.data[i].perfil; img.className = 'lh-ic';
      row.classList.add('lh-row-ic'); row.prepend(img);
    });
  });

  const ICONOS_SUITE = { 'Google Workspace': A + 'google.png', 'Microsoft Office': A + 'microsoft.png', 'Apple iWork': A + 'apple.png' };
  const suitesBars = simple('suites', 'suite', 'promedio_pct', { max: 100, valFmt: (r) => r.promedio_pct + '%', tip: (r) => ['Uso promedio: ' + r.promedio_pct + '%', 'Promedio de ' + r.docentes + ' docentes'] });
  dash.draw('ch_suites', (el) => {
    suitesBars(el);
    const d = dash.data('suites'); if (d.status !== 'ok') return;
    el.querySelectorAll('.lh-row').forEach((row, i) => {
      const src = ICONOS_SUITE[d.data[i]?.suite]; if (!src) return;
      const img = document.createElement('img'); img.src = src; img.alt = d.data[i].suite; img.className = 'lh-logo';
      row.classList.add('lh-row-logo'); row.prepend(img);
    });
  });

  const nube = (id, key, lines) => (el) => {
    const d = dash.data(id); if (!gate(el, d)) return;
    el.replaceChildren();
    const cloud = document.createElement('div'); cloud.className = 'lh-cloud';
    const T = makeTip(el);
    const rows = d.data.filter((r) => r[key]);
    const max = d3.max(rows, (r) => r.docentes) || 1;
    const size = d3.scaleSqrt().domain([1, max]).range([14, Math.max(24, Math.min(44, el.clientWidth / 11))]);
    const arranged = [];
    rows.forEach((r, i) => { if (i % 2) arranged.push(r); else arranged.unshift(r); });
    arranged.forEach((r) => {
      const w = document.createElement('span'); w.className = 'lh-word'; w.textContent = r[key];
      w.style.fontSize = size(r.docentes) + 'px';
      w.style.color = C[rows.indexOf(r) % C.length];
      w.style.fontWeight = r.docentes === max ? '700' : (r.docentes >= max / 3 ? '500' : '400');
      T.on(w, r[key], lines(r));
      cloud.appendChild(w);
    });
    el.append(cloud, T.tip);
    const avail = cloud.clientWidth - 8;
    cloud.querySelectorAll('.lh-word').forEach((w) => {
      const ww = w.getBoundingClientRect().width;
      if (avail > 0 && ww > avail) w.style.fontSize = Math.max(12, parseFloat(w.style.fontSize) * avail / ww) + 'px';
    });
  };
  dash.draw('ch_plat', nube('plataformas', 'plataforma', (r) => [r.docentes + ' docentes', r.pct + '% de quienes respondieron']));
  dash.draw('ch_fav', nube('favoritas', 'herramienta', (r) => [r.docentes + (r.docentes === 1 ? ' docente la menciona' : ' docentes la mencionan')]));

  dash.draw('ch_niv', (el) => {
    const d = dash.data('niveles'); if (!gate(el, d)) return;
    el.replaceChildren();
    const rows = d.data.filter((r) => r.docentes > 0);
    const total = d3.sum(rows, (r) => r.docentes) || 1;
    const T = makeTip(el);
    const W = Math.max(260, el.clientWidth || 360), H = 240, m = { t: 22, r: 8, b: 44, l: 34 };
    const steps = []; let acc = 0;
    rows.forEach((r) => { steps.push({ label: r.nivel, from: acc, to: acc + r.docentes, n: r.docentes, total: false }); acc += r.docentes; });
    steps.push({ label: 'Total', from: 0, to: acc, n: acc, total: true });
    const x = d3.scaleBand().domain(steps.map((s) => s.label)).range([m.l, W - m.r]).padding(0.25);
    const y = d3.scaleLinear().domain([0, acc || 1]).nice().range([H - m.b, m.t]);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('role', 'img')
      .attr('aria-label', 'Gráfica de cascada: ' + steps.map((s) => s.label + ' ' + s.n).join(', '));
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)))
      .call((g) => g.select('.domain').remove()).call((g) => g.selectAll('line').style('stroke', 'var(--cds-chart-grid)'))
      .call((g) => g.selectAll('text').style('fill', 'var(--cds-text-secondary)').style('font-size', '12px'));
    steps.forEach((s, i) => {
      const g = svg.append('g');
      g.append('rect').attr('x', x(s.label)).attr('width', x.bandwidth()).attr('y', y(s.to)).attr('height', Math.max(1, y(s.from) - y(s.to)))
        .attr('rx', 3).style('fill', s.total ? C[0] : C[1])
        .on('mousemove', (ev) => T.show(ev, s.label, s.total ? [s.n + ' menciones en total', 'Suma de todos los niveles'] : ['+' + s.n + ' docentes imparten aquí', Math.round(s.n / total * 100) + '% de las menciones · acumulado ' + s.to]))
        .on('mouseleave', T.hide);
      g.append('text').attr('x', x(s.label) + x.bandwidth() / 2).attr('y', y(s.to) - 5).attr('text-anchor', 'middle')
        .style('font-size', '12px').style('fill', 'var(--color-fg)').style('font-variant-numeric', 'tabular-nums').text(s.total ? s.n : '+' + s.n);
      if (i < steps.length - 1 && !s.total) {
        svg.append('line').attr('x1', x(s.label) + x.bandwidth()).attr('x2', x(steps[i + 1].label)).attr('y1', y(s.to)).attr('y2', y(s.to))
          .style('stroke', 'var(--cds-chart-reference)').style('stroke-dasharray', '3 3');
      }
    });
    steps.forEach((s) => {
      const t = svg.append('text').attr('x', x(s.label) + x.bandwidth() / 2).attr('y', H - m.b + 16).attr('text-anchor', 'middle')
        .style('font-size', '12px').style('fill', 'var(--cds-text-secondary)');
      s.label.split(' ').forEach((p, k) => t.append('tspan').attr('x', x(s.label) + x.bandwidth() / 2).attr('dy', k ? 13 : 0).text(p));
    });
    el.appendChild(T.tip);
  });

  const ICONOS_DISP = { 'Ninguno': A + 'ninguno.png', 'PC Windows': A + 'desktop.png', 'Mac': A + 'laptop.png', 'Chromebook': A + 'laptop.png', 'iPad': A + 'tablet.png' };
  dash.draw('ch_disp', (el) => {
    const d = dash.data('dispositivos'); if (!gate(el, d)) return;
    el.replaceChildren();
    const orden = ['Chromebook', 'PC Windows', 'iPad', 'Mac', 'Ninguno'];
    const idx = (v) => { const i = orden.indexOf(v); return i < 0 ? 99 : i; };
    const rows = [...d.data].sort((a, b) => idx(a.dispositivo) - idx(b.dispositivo));
    const color = (r, i) => r.dispositivo === 'Ninguno' ? 'var(--cds-chart-muted)' : C[i % C.length];
    const T = makeTip(el);
    const grids = document.createElement('div'); grids.className = 'lh-wgrids';
    [['docentes', 'Docentes', A + 'docentes.png'], ['estudiantes', 'Estudiantes', A + 'estudiantes.png']].forEach(([k, titulo, icon]) => {
      const total = d3.sum(rows, (r) => r[k]) || 1;
      const col = document.createElement('div');
      const h = document.createElement('div'); h.className = 'lh-row-label lh-wtitle';
      const hic = document.createElement('img'); hic.className = 'lh-wtitle-ic'; hic.alt = ''; hic.src = icon;
      const ht = document.createElement('span'); ht.textContent = titulo;
      h.append(hic, ht);
      const g = document.createElement('div'); g.className = 'lh-waffle lh-waffle-dev';
      g.setAttribute('role', 'img'); g.setAttribute('aria-label', titulo + ': ' + rows.map((r) => r.dispositivo + ' ' + r[k]).join(', '));
      rows.forEach((r, i) => {
        for (let n = 0; n < r[k]; n++) {
          const c = document.createElement('span'); c.className = 'lh-waffle-c'; c.style.background = color(r, i);
          T.on(c, r.dispositivo + ' · ' + titulo.toLowerCase(), [r[k] + ' de ' + total + ' (' + Math.round(r[k] / total * 100) + '%)']);
          g.appendChild(c);
        }
      });
      col.append(h, g); grids.appendChild(col);
    });
    const legend = document.createElement('div'); legend.className = 'lh-wlegend';
    const hd = document.createElement('div'); hd.className = 'lh-wleg-row lh-wleg-head';
    ['', '', 'Doc.', 'Est.'].forEach((t) => { const s = document.createElement('span'); s.textContent = t; hd.appendChild(s); });
    legend.appendChild(hd);
    rows.forEach((r, i) => {
      const row = document.createElement('div'); row.className = 'lh-wleg-row';
      const sw = document.createElement('i'); sw.className = 'lh-sw'; sw.style.background = color(r, i);
      const name = document.createElement('span'); name.className = 'lh-wleg-name';
      const src = ICONOS_DISP[r.dispositivo];
      if (src) { const im = document.createElement('img'); im.src = src; im.alt = ''; im.className = 'lh-wleg-ic'; name.appendChild(im); }
      name.appendChild(document.createTextNode(r.dispositivo));
      const a = document.createElement('span'); a.className = 'lh-row-val'; a.textContent = r.docentes;
      const b = document.createElement('span'); b.className = 'lh-row-val'; b.textContent = r.estudiantes;
      row.append(sw, name, a, b); legend.appendChild(row);
    });
    el.append(grids, legend, T.tip);
  });

  // ---------- liderazgo ----------
  const vacioMsg = (el, msg) => { el.classList.remove('dash-skeleton'); const p = document.createElement('div'); p.className = 'lh-empty'; p.textContent = msg; el.replaceChildren(p); };
  const SIN_LID = 'Aún no hay respuestas de liderazgo de este colegio.';
  dash.draw('ch_etapas', (el) => {
    const d = dash.data('etapas'); if (!gate(el, d)) return;
    if (!d3.sum(d.data, (r) => r.respuestas)) return vacioMsg(el, SIN_LID);
    const stages = ['Definir', 'Desarrollar', 'Crecer'];
    bars(el, d.data.map((r) => ({
      label: r.dimension,
      segs: stages.map((s, i) => ({ v: r[s], color: C[i] })),
      valText: r.respuestas + ' resp.',
      tipLines: stages.map((s) => s + ': ' + r[s] + (r.respuestas ? ' (' + Math.round(r[s] / r.respuestas * 100) + '%)' : ''))
    })), d3.max(d.data, (r) => r.respuestas) || 0);
  });

  const PERSONAS = [A + 'persona-navy.png', A + 'persona-teal.png', A + 'persona-sky.png', A + 'persona-petrol.png'];
  dash.draw('ch_roles', (el) => {
    const d = dash.data('roles'); if (!gate(el, d)) return;
    el.replaceChildren();
    const rows = d.data.filter((r) => r.personas > 0);
    const total = d3.sum(rows, (r) => r.personas) || 1;
    const T = makeTip(el);
    rows.forEach((r, i) => {
      const pct = Math.round(r.personas / total * 100);
      const row = document.createElement('div'); row.className = 'lh-picto';
      const head = document.createElement('div'); head.className = 'lh-picto-head';
      const lab = document.createElement('span'); lab.className = 'lh-row-label'; lab.textContent = r.rol;
      const val = document.createElement('span'); val.className = 'lh-row-val'; val.textContent = r.personas + ' · ' + pct + '%';
      head.append(lab, val);
      const icons = document.createElement('div'); icons.className = 'lh-picto-icons';
      icons.setAttribute('role', 'img'); icons.setAttribute('aria-label', r.personas + ' ' + r.rol);
      for (let k = 0; k < r.personas; k++) { const im = document.createElement('img'); im.src = PERSONAS[i % PERSONAS.length]; im.alt = ''; im.className = 'lh-picto-ic'; icons.appendChild(im); }
      T.on(row, r.rol, [r.personas + ' respuestas · ' + pct + '% del total']);
      row.append(head, icons);
      el.appendChild(row);
    });
    el.appendChild(T.tip);
  });

  dash.draw('ch_adop', (el) => {
    const d = dash.data('adopcion_rol'); if (!gate(el, d)) return;
    if (!d.data.length) return vacioMsg(el, SIN_LID);
    el.replaceChildren();
    const rows = d.data;
    const T = makeTip(el);
    const W = Math.max(260, el.clientWidth || 360), rowH = 66, m = { t: 8, r: 20, b: 26, l: 20 };
    const H = m.t + rows.length * rowH + m.b;
    const x = d3.scaleLinear().domain([0, 100]).range([m.l, W - m.r]);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('role', 'img')
      .attr('aria-label', 'Dumbbell: ' + rows.map((r) => r.rol + ' de ' + r.minimo + '% a ' + r.maximo + '%, promedio ' + r.promedio + '%').join('; '));
    svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues([0, 25, 50, 75, 100]).tickFormat((v) => v + '%').tickSize(-(H - m.b - m.t)))
      .call((g) => g.select('.domain').remove()).call((g) => g.selectAll('line').style('stroke', 'var(--cds-chart-grid)'))
      .call((g) => g.selectAll('text').style('fill', 'var(--cds-text-secondary)').style('font-size', '12px'));
    rows.forEach((r, i) => {
      const y0 = m.t + i * rowH, cy = y0 + 36;
      const g = svg.append('g').on('mousemove', (ev) => T.show(ev, r.rol, ['De ' + r.minimo + '% a ' + r.maximo + '% · promedio ' + r.promedio + '%', r.lideres + ' líderes'])).on('mouseleave', T.hide);
      g.append('rect').attr('x', 0).attr('y', y0).attr('width', W).attr('height', rowH).style('fill', 'transparent');
      g.append('text').attr('x', m.l).attr('y', y0 + 14).style('font-size', '13px').style('fill', 'var(--color-fg)').text(r.rol + ' (' + r.lideres + ')');
      g.append('line').attr('x1', x(r.minimo)).attr('x2', x(r.maximo)).attr('y1', cy).attr('y2', cy).style('stroke', 'var(--cds-chart-muted)').style('stroke-width', 4).style('stroke-linecap', 'round');
      g.append('circle').attr('cx', x(r.minimo)).attr('cy', cy).attr('r', 7).style('fill', C[1]);
      g.append('circle').attr('cx', x(r.maximo)).attr('cy', cy).attr('r', 7).style('fill', C[0]);
      g.append('line').attr('x1', x(r.promedio)).attr('x2', x(r.promedio)).attr('y1', cy - 9).attr('y2', cy + 9).style('stroke', 'var(--color-fg)').style('stroke-width', 2);
      const lbl = (v) => g.append('text').attr('x', x(v)).attr('y', cy + 22).attr('text-anchor', v >= 92 ? 'end' : (v <= 8 ? 'start' : 'middle'))
        .style('font-size', '11px').style('fill', 'var(--cds-text-secondary)').text(v + '%');
      lbl(r.minimo); if (r.maximo - r.minimo >= 8) lbl(r.maximo);
    });
    el.appendChild(T.tip);
  });

  dash.draw('ch_op', (el) => {
    const d = dash.data('opinion'); if (!gate(el, d)) return;
    if (!d.data.filter((r) => r.lideres > 0).length) return vacioMsg(el, SIN_LID);
    el.replaceChildren();
    const rows = d.data.filter((r) => r.lideres > 0);
    const W = el.clientWidth || 320, H = Math.max(240, Math.min(460, W * 0.6));
    const root = d3.hierarchy({ children: rows }).sum((r) => r.lideres || 0);
    d3.treemap().size([W, H]).paddingInner(3).round(true)(root);
    const box = document.createElement('div'); box.className = 'lh-tree'; box.style.height = H + 'px';
    box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'Treemap: ' + rows.map((r) => r.opinion + ' ' + r.lideres).join('; '));
    const darkText = [false, true, true, false];
    const leaves = root.leaves();
    const fitsOf = (lf) => (lf.x1 - lf.x0) > 150 && (lf.y1 - lf.y0) > 70;
    leaves.forEach((lf, i) => {
      const r = lf.data; const w = lf.x1 - lf.x0, h = lf.y1 - lf.y0;
      const t = document.createElement('div'); t.className = 'lh-tile';
      Object.assign(t.style, { left: lf.x0 + 'px', top: lf.y0 + 'px', width: w + 'px', height: h + 'px', background: C[i % C.length], color: darkText[i % 4] ? '#0B0D1F' : '#FFFFFF' });
      const fits = fitsOf(lf);
      const num = document.createElement('div'); num.className = 'lh-tile-num'; num.textContent = fits ? r.lideres + ' · ' + r.pct + '%' : String(i + 1);
      t.appendChild(num);
      if (fits) { const txt = document.createElement('div'); txt.className = 'lh-tile-txt'; txt.textContent = r.opinion; t.appendChild(txt); }
      box.appendChild(t);
    });
    el.appendChild(box);
    const small = leaves.filter((lf) => !fitsOf(lf));
    if (small.length) {
      const ul = document.createElement('ul'); ul.className = 'lh-samr';
      small.forEach((lf) => {
        const i = leaves.indexOf(lf);
        const li = document.createElement('li'); const sw = document.createElement('i'); sw.className = 'lh-sw'; sw.style.background = C[i % C.length];
        const b = document.createElement('b'); b.textContent = (i + 1) + '. ' + lf.data.lideres + ' líderes · ' + lf.data.pct + '%: ';
        li.append(sw, b, document.createTextNode(lf.data.opinion)); ul.appendChild(li);
      });
      el.appendChild(ul);
    }
  });

  // ---------- comentarios ----------
  const listaComentarios = (campo, fuente = 'comentarios') => (el) => {
    const d = dash.data(fuente); if (!gate(el, d)) return;
    el.replaceChildren();
    const rows = d.data.filter((r) => r[campo]);
    if (!rows.length) { const p = document.createElement('div'); p.className = 'lh-row-label'; p.textContent = 'No hay comentarios con contenido.'; el.appendChild(p); return; }
    el.classList.toggle('lh-scroll', rows.length > 6);
    rows.forEach((r) => {
      const item = document.createElement('div'); item.className = 'lh-com';
      const meta = document.createElement('div'); meta.className = 'lh-com-meta';
      const rol = document.createElement('span'); rol.className = 'lh-chip'; rol.textContent = r.rol || 'Sin rol';
      meta.appendChild(rol);
      if (ETP.general && r.colegio) { const cg = document.createElement('span'); cg.className = 'lh-chip lh-chip-col'; cg.textContent = r.colegio; meta.prepend(cg); }
      if (['Positivo', 'Neutral', 'Negativo'].includes(r.clasificacion)) { const c = document.createElement('span'); c.className = 'lh-chip lh-chip-' + ({ Positivo: 'pos', Neutral: 'neu', Negativo: 'neg' })[r.clasificacion]; c.textContent = r.clasificacion; meta.appendChild(c); }
      if (r.satisfaccion) { const c = document.createElement('span'); c.className = 'lh-chip lh-chip-' + (r.nivel >= 4 ? 'pos' : (r.nivel <= 2 ? 'neg' : 'neu')); c.textContent = r.satisfaccion; meta.appendChild(c); }
      const ul = document.createElement('ul'); ul.className = 'lh-com-list';
      String(r[campo]).split(/\n+/).map((s) => s.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean)
        .forEach((s) => { const li = document.createElement('li'); li.textContent = s; ul.appendChild(li); });
      item.append(meta, ul); el.appendChild(item);
    });
  };
  dash.draw('ch_resumen', listaComentarios('resumen'));
  dash.draw('ch_acciones', listaComentarios('acciones'));
  dash.draw('ch_met_com', listaComentarios('resumen', 'met_comentarios'));


  // ---------- antes y después ----------
  const pctFmt = (v) => v == null ? '—' : v + '%';
  dash.draw('ab_kpis', (el) => {
    const d = dash.data('antes_despues'); if (!gate(el, d)) return;
    const [a, b] = d.data;
    el.replaceChildren();
    const items = [
      ['Docentes que respondieron', a.docentes, b.docentes, (v) => v == null ? '—' : String(v), null],

      ['Apple Teacher completado', a.apple_completado_pct, b.apple_completado_pct, pctFmt, 'pts'],
      ['Calidad de internet (1–5)', a.internet, b.internet, (v) => v == null ? '—' : d3.format('.1f')(v), '']
    ];
    const mv = dash.data('movimientos').data[0];
    if (mv) {
      const card = document.createElement('div'); card.className = 'lh-card lh-ab-kpi';
      const l = document.createElement('div'); l.className = 'lh-kpi-label'; l.textContent = 'Subieron de nivel SAMR';
      const row = document.createElement('div'); row.className = 'lh-ab-row';
      const y = document.createElement('span'); y.className = 'lh-kpi-val lh-ab-b'; y.textContent = mv.emparejados ? mv.subieron : '—';
      const de = document.createElement('span'); de.className = 'lh-ab-a'; de.textContent = mv.emparejados ? 'de ' + mv.emparejados : '';
      row.append(y, de);
      const f = document.createElement('div'); f.className = 'lh-kpi-foot';
      f.textContent = mv.emparejados ? mv.igual + ' se mantuvieron · ' + mv.bajaron + ' bajaron (mismos docentes en ambas aplicaciones)' : 'Aún no hay docentes con respuesta en ambas aplicaciones';
      card.append(l, row, f); items.splice(1, 0, card);
    }
    items.forEach((it) => {
      if (it instanceof HTMLElement) { el.appendChild(it); return; }
      const [lab, va, vb, fmt, unidad] = it;
      const card = document.createElement('div'); card.className = 'lh-card lh-ab-kpi';
      const l = document.createElement('div'); l.className = 'lh-kpi-label'; l.textContent = lab;
      const row = document.createElement('div'); row.className = 'lh-ab-row';
      const x = document.createElement('span'); x.className = 'lh-ab-a'; x.textContent = fmt(va);
      const ar = document.createElement('span'); ar.className = 'lh-ab-arrow'; ar.textContent = '→';
      const y = document.createElement('span'); y.className = 'lh-kpi-val lh-ab-b'; y.textContent = fmt(vb);
      row.append(x, ar, y);
      const f = document.createElement('div'); f.className = 'lh-kpi-foot';
      if (unidad != null && va != null && vb != null) {
        const dlt = Math.round((vb - va) * 10) / 10;
        const s = document.createElement('span'); s.className = 'lh-ab-delta ' + (dlt > 0 ? 'up' : (dlt < 0 ? 'down' : ''));
        s.textContent = (dlt > 0 ? '+' : '') + (unidad === 'pts' ? Math.round(dlt) + ' pts' : d3.format('.1f')(dlt));
        f.append(s, ' respecto a la aplicación inicial');
      } else f.textContent = 'Inicial → diciembre';
      card.append(l, row, f); el.appendChild(card);
    });
  });
  const textoSobre = (col) => {
    if (!/^#[0-9a-f]{6}$/i.test(col)) return '#0B0D1F';
    const [r, g, b] = [1, 3, 5].map((k) => parseInt(col.slice(k, k + 2), 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.3 ? '#FFFFFF' : '#0B0D1F';
  };
  const barrasComparadas = (key, colores, nota) => (el) => {
    const d = dash.data('antes_despues'); if (!gate(el, d)) return;
    el.replaceChildren();
    if (!d.data[1][key].n) { const p = document.createElement('div'); p.className = 'lh-empty'; p.textContent = 'Aún no hay respuestas de diciembre de este colegio.'; el.appendChild(p); }
    const T = makeTip(el);
    const cats = d.data[0][key].partes.map((p) => p.nombre);
    const leg = document.createElement('div'); leg.className = 'lh-legend';
    cats.forEach((c, i) => { const s = document.createElement('span'); const sw = document.createElement('i'); sw.className = 'lh-sw'; sw.style.background = colores[i]; s.append(sw, c); leg.appendChild(s); });
    el.appendChild(leg);
    d.data.forEach((f) => {
      const dist = f[key];
      const row = document.createElement('div'); row.className = 'lh-ab-bar';
      const head = document.createElement('div'); head.className = 'lh-picto-head';
      const lab = document.createElement('span'); lab.className = 'lh-row-label'; lab.textContent = f.fase;
      const n = document.createElement('span'); n.className = 'lh-row-val'; n.textContent = dist.n + ' docentes';
      head.append(lab, n);
      const bar = document.createElement('div'); bar.className = 'lh-stackbar';
      if (!dist.n) bar.classList.add('lh-stackbar-empty');
      dist.partes.forEach((p, i) => {
        if (!p.n) return;
        const s = document.createElement('div'); s.className = 'lh-stackseg'; s.style.width = p.pct + '%'; s.style.background = colores[i];
        s.style.color = textoSobre(colores[i]);
        if (p.pct >= 8) s.textContent = p.pct + '%';
        T.on(s, f.fase + ' · ' + p.nombre, [p.n + ' de ' + dist.n + ' docentes (' + p.pct + '%)']);
        bar.appendChild(s);
      });
      row.append(head, bar); el.appendChild(row);
    });
    if (nota) { const p = document.createElement('p'); p.className = 'lh-note lh-ab-note'; p.textContent = nota; el.appendChild(p); }
    el.appendChild(T.tip);
  };

  dash.draw('ab_mov', (el) => {
    const d = dash.data('movimientos'); if (!gate(el, d)) return;
    const mv = d.data[0];
    el.replaceChildren();
    if (!mv.emparejados) { const p = document.createElement('div'); p.className = 'lh-empty'; p.textContent = 'Aún no hay docentes de este colegio con respuesta en ambas aplicaciones.'; el.appendChild(p); return; }
    const T = makeTip(el);
    const UP = '#0B8A5A', DOWN = '#C2410C';
    const colDe = (c) => c > 0 ? UP : (c < 0 ? DOWN : 'var(--cds-chart-muted)');
    // resumen
    const res = document.createElement('div'); res.className = 'lh-mov-sum';
    [['▲', mv.subieron, 'subieron', 'up'], ['=', mv.igual, 'se mantuvieron', 'eq'], ['▼', mv.bajaron, 'bajaron', 'down']].forEach(([ic, n, t, cls]) => {
      const s = document.createElement('span'); s.className = 'lh-mov-pill ' + cls; s.textContent = ic + ' ' + n + ' ' + t; res.appendChild(s);
    });
    el.appendChild(res);
    // flujo
    const W = Math.max(300, el.clientWidth || 600), padL = 108, padR = 108, rowH = 46, H = mv.niveles.length * rowH + 30;
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('role', 'img')
      .attr('aria-label', 'Movimientos SAMR: ' + mv.flujos.map((f) => f.desde + ' a ' + f.hacia + ' ' + f.docentes).join('; '));
    const y = (i) => 26 + i * rowH + rowH / 2;
    const x0 = padL, x1 = W - padR;
    const salen = mv.niveles.map((_, i) => d3.sum(mv.flujos.filter((f) => f.de === i), (f) => f.docentes));
    const llegan = mv.niveles.map((_, i) => d3.sum(mv.flujos.filter((f) => f.a === i), (f) => f.docentes));
    const maxN = Math.max(1, d3.max(salen), d3.max(llegan));
    const esc = (n) => n / maxN * (rowH - 10);
    svg.append('text').attr('x', x0).attr('y', 12).attr('text-anchor', 'end').style('font-size', '12px').style('font-weight', '600').style('fill', 'var(--cds-text-secondary)').text('Inicial');
    svg.append('text').attr('x', x1).attr('y', 12).style('font-size', '12px').style('font-weight', '600').style('fill', 'var(--cds-text-secondary)').text('Diciembre');
    const offS = mv.niveles.map((_, i) => y(i) - esc(salen[i]) / 2), offL = mv.niveles.map((_, i) => y(i) - esc(llegan[i]) / 2);
    [...mv.flujos].sort((p, q) => p.de - q.de || p.a - q.a).forEach((f) => {
      const h = esc(f.docentes);
      const ys = offS[f.de], yl = offL[f.a]; offS[f.de] += h; offL[f.a] += h;
      const xm = (x0 + x1) / 2;
      const path = `M${x0},${ys}C${xm},${ys} ${xm},${yl} ${x1},${yl}L${x1},${yl + h}C${xm},${yl + h} ${xm},${ys + h} ${x0},${ys + h}Z`;
      svg.append('path').attr('d', path).style('fill', colDe(f.cambio)).style('fill-opacity', f.cambio === 0 ? 0.45 : 0.55)
        .on('mousemove', (ev) => T.show(ev, f.desde + ' → ' + f.hacia, [f.docentes + (f.docentes === 1 ? ' docente' : ' docentes'), f.cambio > 0 ? 'Subió ' + f.cambio + (f.cambio === 1 ? ' nivel' : ' niveles') : (f.cambio < 0 ? 'Bajó ' + (-f.cambio) + (f.cambio === -1 ? ' nivel' : ' niveles') : 'Se mantuvo')]))
        .on('mouseleave', T.hide);
    });
    mv.niveles.forEach((n, i) => {
      svg.append('rect').attr('x', x0 - 6).attr('width', 6).attr('y', y(i) - Math.max(2, esc(salen[i])) / 2).attr('height', Math.max(2, esc(salen[i]))).attr('rx', 2).style('fill', i === 0 ? 'var(--cds-chart-muted)' : C[0]);
      svg.append('rect').attr('x', x1).attr('width', 6).attr('y', y(i) - Math.max(2, esc(llegan[i])) / 2).attr('height', Math.max(2, esc(llegan[i]))).attr('rx', 2).style('fill', i === 0 ? 'var(--cds-chart-muted)' : C[0]);
      svg.append('text').attr('x', x0 - 12).attr('y', y(i) + 4).attr('text-anchor', 'end').style('font-size', '12px').style('fill', 'var(--color-fg)').text(n + ' (' + salen[i] + ')');
      svg.append('text').attr('x', x1 + 12).attr('y', y(i) + 4).style('font-size', '12px').style('fill', 'var(--color-fg)').text(n + ' (' + llegan[i] + ')');
    });
    // lista de movimientos agrupada por dirección
    const cols = document.createElement('div'); cols.className = 'lh-mov-cols';
    [['Subieron', (f) => f.cambio > 0, UP, mv.subieron], ['Se mantuvieron', (f) => f.cambio === 0, 'var(--cds-chart-muted)', mv.igual], ['Bajaron', (f) => f.cambio < 0, DOWN, mv.bajaron]].forEach(([titulo, test, color, n]) => {
      const col = document.createElement('div'); col.className = 'lh-mov-col';
      const h4 = document.createElement('div'); h4.className = 'lh-mov-col-h'; h4.style.borderColor = color; h4.textContent = titulo + ' · ' + n;
      col.appendChild(h4);
      const fs = mv.flujos.filter(test);
      if (!fs.length) { const p = document.createElement('div'); p.className = 'lh-mov-row lh-mov-none'; p.textContent = 'Ningún docente'; col.appendChild(p); }
      fs.forEach((f) => {
        const r = document.createElement('div'); r.className = 'lh-mov-row';
        const t = document.createElement('span'); t.textContent = f.cambio === 0 ? f.desde : f.desde + ' → ' + f.hacia;
        const v = document.createElement('span'); v.className = 'lh-row-val'; v.textContent = f.docentes + (f.cambio ? ' · ' + (f.cambio > 0 ? '+' : '−') + Math.abs(f.cambio) : '');
        v.title = f.docentes + (f.docentes === 1 ? ' docente' : ' docentes') + (f.cambio ? ', ' + Math.abs(f.cambio) + (Math.abs(f.cambio) === 1 ? ' nivel' : ' niveles') : '');
        r.append(t, v); col.appendChild(r);
      });
      cols.appendChild(col);
    });
    el.appendChild(cols);
    const ley = document.createElement('p'); ley.className = 'lh-note lh-ab-note'; ley.textContent = 'En cada fila: número de docentes y, entre los que cambiaron, cuántos niveles subieron (+) o bajaron (−).'; el.appendChild(ley);
    if (mv.sin_par) { const p = document.createElement('p'); p.className = 'lh-note lh-ab-note'; p.textContent = mv.sin_par + (mv.sin_par === 1 ? ' docente de diciembre no tiene' : ' docentes de diciembre no tienen') + ' una respuesta inicial comparable (por ejemplo, en septiembre respondieron como liderazgo o no participaron), así que no se incluyen aquí.'; el.appendChild(p); }
    el.appendChild(T.tip);
  });
  dash.draw('ab_samr', barrasComparadas('samr', ['var(--cds-chart-muted)', C[2], C[3], C[1], C[0]], 'Modificación y Redefinición forman el grupo Transformación; Sustitución y Aumento, el grupo Mejora.'));
  const sinDic = (el, d, key) => { if (!d.data[1][key].n) { const p = document.createElement('div'); p.className = 'lh-empty'; p.textContent = 'Aún no hay respuestas de diciembre de este colegio.'; el.appendChild(p); } };
  const COL_FASE = ['var(--cds-chart-muted)', C[0]];

  // Perfil de estilo: un renglón por perfil con su ícono y una barra por aplicación.
  dash.draw('ab_perfil', (el) => {
    const d = dash.data('antes_despues'); if (!gate(el, d)) return;
    el.replaceChildren(); sinDic(el, d, 'perfil');
    const T = makeTip(el);
    const leg = document.createElement('div'); leg.className = 'lh-legend';
    d.data.forEach((f, i) => { const s = document.createElement('span'); const sw = document.createElement('i'); sw.className = 'lh-sw'; sw.style.background = COL_FASE[i]; s.append(sw, f.fase + ' · ' + f.perfil.n + ' docentes'); leg.appendChild(s); });
    el.appendChild(leg);
    d.data[0].perfil.partes.forEach((p0, k) => {
      const row = document.createElement('div'); row.className = 'lh-abp';
      const src = ICONOS_PERFIL[p0.nombre];
      if (src) { const img = document.createElement('img'); img.src = src; img.alt = ''; img.className = 'lh-ic'; row.appendChild(img); }
      const body = document.createElement('div'); body.className = 'lh-abp-body';
      const name = document.createElement('div'); name.className = 'lh-abp-name'; name.textContent = p0.nombre; body.appendChild(name);
      d.data.forEach((f, i) => {
        const p = f.perfil.partes[k];
        const r = document.createElement('div'); r.className = 'lh-abp-line';
        const lab = document.createElement('span'); lab.className = 'lh-row-label'; lab.textContent = i ? 'Diciembre' : 'Inicial';
        const tr = document.createElement('div'); tr.className = 'lh-track';
        const bar = document.createElement('div'); bar.className = 'lh-bar'; bar.style.width = p.pct + '%'; bar.style.background = COL_FASE[i]; tr.appendChild(bar);
        const val = document.createElement('span'); val.className = 'lh-row-val'; val.textContent = f.perfil.n ? p.n + ' · ' + p.pct + '%' : '—';
        r.append(lab, tr, val);
        T.on(r, f.fase + ' · ' + p0.nombre, [p.n + ' de ' + f.perfil.n + ' docentes (' + p.pct + '%)']);
        body.appendChild(r);
      });
      row.appendChild(body); el.appendChild(row);
    });
    el.appendChild(T.tip);
  });

  // Apple Teacher: un medidor por aplicación, como el de la sección inicial.
  dash.draw('ab_apple', (el) => {
    const d = dash.data('antes_despues'); if (!gate(el, d)) return;
    el.replaceChildren(); sinDic(el, d, 'apple');
    const leg = document.createElement('div'); leg.className = 'lh-legend';
    [['Completado', C[0]], ['En proceso', C[1]], ['No ha comenzado', 'var(--cds-chart-grid)']].forEach(([t, c]) => { const s = document.createElement('span'); const sw = document.createElement('i'); sw.className = 'lh-sw'; sw.style.background = c; s.append(sw, t); leg.appendChild(s); });
    el.appendChild(leg);
    const grid = document.createElement('div'); grid.className = 'lh-ab-gauges';
    d.data.forEach((f) => {
      const [comp, proc, no] = f.apple.partes.map((p) => p.n);
      const cell = document.createElement('div'); cell.className = 'lh-ab-gauge';
      const h = document.createElement('div'); h.className = 'lh-abp-name'; h.textContent = f.fase; cell.appendChild(h);
      const wrap = document.createElement('div'); wrap.className = 'lh-gauge-wrap';
      const g = document.createElement('div'); g.className = 'lh-gauge';
      const val = document.createElement('span'); val.className = 'lh-kpi-val lh-gauge-val';
      val.textContent = f.apple.n ? Math.round((comp + proc) / f.apple.n * 100) + '%' : '—';
      wrap.append(g, val); cell.appendChild(wrap);
      if (f.apple.n) medidor(g, comp, proc, no); else medidor(g, 0, 0, 1);
      const foot = document.createElement('div'); foot.className = 'lh-kpi-foot';
      if (f.apple.n) {
        const l1 = document.createElement('div'); l1.textContent = 'Iniciaron ' + (comp + proc) + ' de ' + f.apple.n + ' docentes';
        const l2 = document.createElement('div'); l2.textContent = 'Completado: ' + comp + ' · En proceso: ' + proc + ' · No ha comenzado: ' + no;
        foot.append(l1, l2);
      } else foot.textContent = 'Sin respuestas';
      cell.appendChild(foot); grid.appendChild(cell);
    });
    el.appendChild(grid);
  });

  // ---------- capacitación MET ----------
  const metText = (field, fmt) => (el) => {
    const d = dash.data('met_resumen'); if (!gate(el, d)) return;
    const v = d.data[0]?.[field]; el.textContent = v == null ? '—' : (fmt ? fmt(v) : String(v));
  };
  dash.draw('k_met', metText('promedio', (v) => d3.format('.1f')(v)));
  dash.draw('k_met_n', metText('respuestas'));
  dash.draw('k_met_pct', metText('satisfechos_pct', (v) => v + '%'));
  dash.draw('k_met_stars', (el) => {
    const d = dash.data('met_resumen'); if (!gate(el, d)) return;
    const v = d.data[0]?.promedio;
    if (v == null) { el.textContent = '—'; return; }
    const base = document.createElement('span'); base.className = 'lh-stars-base'; base.textContent = '★★★★★';
    const fill = document.createElement('span'); fill.className = 'lh-stars-fill'; fill.textContent = '★★★★★';
    fill.style.color = C[1]; fill.style.width = Math.max(0, Math.min(1, v / 5)) * 100 + '%';
    el.replaceChildren(base, fill);
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', d3.format('.1f')(v) + ' de 5 estrellas');
  });
  dash.draw('ch_met_sat', (el) => {
    const d = dash.data('met_satisfaccion'); if (!gate(el, d)) return;
    const rows = d.data;
    const total = rows[0]?.total || 0;
    if (!total) { el.replaceChildren(); const p = document.createElement('div'); p.className = 'lh-row-label'; p.textContent = 'Aún no hay respuestas sobre la capacitación.'; el.appendChild(p); return; }
    const col = (n) => n >= 4 ? C[n === 5 ? 0 : 1] : (n === 3 ? 'var(--cds-chart-muted)' : '#C2410C');
    bars(el, rows.map((r) => ({
      label: '★'.repeat(r.nivel) + '☆'.repeat(5 - r.nivel) + '  ' + r.etiqueta,
      segs: [{ v: r.personas, color: col(r.nivel) }],
      valText: r.personas + ' · ' + r.pct + '%',
      tipLines: [r.personas + ' de ' + total + ' personas (' + r.pct + '%)']
    })), d3.max(rows, (r) => r.personas) || 0);
  });
  dash.draw('ch_met_afirm', (el) => {
    const d = dash.data('met_afirmaciones'); if (!gate(el, d)) return;
    el.replaceChildren();
    if (!d.data.length) { const p = document.createElement('div'); p.className = 'lh-row-label'; p.textContent = 'Aún no hay respuestas sobre la capacitación.'; el.appendChild(p); return; }
    const rows = d.data;
    const totalMenciones = d3.sum(rows, (r) => r.personas) || 1;
    const T = makeTip(el);
    const wrap = document.createElement('div'); wrap.className = 'lh-pie lh-pie-stack';
    const size = Math.max(160, Math.min(240, (el.clientWidth || 300) * 0.6));
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `${-size / 2} ${-size / 2} ${size} ${size}`); svg.setAttribute('width', size); svg.setAttribute('height', size);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Gráfica de pastel: ' + rows.map((r) => r.afirmacion + ' ' + Math.round(r.personas / totalMenciones * 100) + '% de las menciones').join(', '));
    const arcs = d3.pie().sort(null).value((r) => r.personas)(rows);
    const arc = d3.arc().innerRadius(0).outerRadius(size / 2 - 2);
    const lab = d3.arc().innerRadius(size * 0.3).outerRadius(size * 0.3);
    const legend = document.createElement('div'); legend.className = 'lh-pie-legend';
    const darkText = [false, true, true, false, false];
    arcs.forEach((a, i) => {
      const r = a.data; const color = C[i % C.length];
      const share = Math.round(r.personas / totalMenciones * 100);
      const lines = [r.personas + ' personas la eligieron (' + r.pct + '% de quienes respondieron)', share + '% del total de menciones'];
      const p = document.createElementNS(ns, 'path'); p.setAttribute('d', arc(a));
      p.style.fill = color; p.style.stroke = 'var(--color-panel)'; p.style.strokeWidth = '2';
      T.on(p, r.afirmacion, lines); svg.appendChild(p);
      if (share >= 7) {
        const [x, y] = lab.centroid(a);
        const t = document.createElementNS(ns, 'text'); t.setAttribute('x', x); t.setAttribute('y', y + 4); t.setAttribute('text-anchor', 'middle');
        t.style.fontSize = '12px'; t.style.fontWeight = '600'; t.style.fill = darkText[i % 5] ? '#0B0D1F' : '#FFFFFF'; t.style.pointerEvents = 'none';
        t.textContent = share + '%'; svg.appendChild(t);
      }
      const item = document.createElement('div'); item.className = 'lh-pie-item';
      const sw = document.createElement('i'); sw.className = 'lh-sw'; sw.style.background = color;
      const name = document.createElement('span'); name.textContent = r.afirmacion;
      const val = document.createElement('span'); val.className = 'lh-row-val'; val.textContent = r.personas + ' · ' + r.pct + '%';
      item.append(sw, name, val); T.on(item, r.afirmacion, lines); legend.appendChild(item);
    });
    wrap.append(svg, legend);
    el.append(wrap, T.tip);
  });

  // ---------- comparativo por colegio ----------
  dash.draw('ch_cmp', (el) => {
    const d = dash.data('comparativo'); if (!gate(el, d)) return;
    el.replaceChildren();
    const cols = [
      ['respuestas', 'Respuestas', (r) => r.respuestas, (r) => r.docentes + ' docentes · ' + r.liderazgo + ' liderazgo', 'n'],
      ['transformacion_pct', 'Transformación (inicial)', (r) => r.transformacion_pct, null, 'pct'],
      ['transformacion_dic_pct', 'Transformación (dic.)', (r) => r.transformacion_dic_pct, (r) => r.diciembre + ' docentes en dic.', 'pct'],
      ['adopcion_pct', 'Adopción percibida', (r) => r.adopcion_pct, null, 'pct'],
      ['apple_pct', 'Apple Teacher iniciado (inicial)', (r) => r.apple_pct, null, 'gauge'],
      ['apple_dic_pct', 'Apple Teacher iniciado (dic.)', (r) => r.apple_dic_pct, null, 'gauge'],
      ['met', 'Satisfacción MET (1–5)', (r) => r.met, null, 'stars']
    ];
    let orden = { k: 'colegio', dir: 1 };
    const maxResp = d3.max(d.data, (r) => r.respuestas) || 1;
    const wrap = document.createElement('div'); wrap.className = 'lh-cmp-wrap';
    const table = document.createElement('table'); table.className = 'lh-cmp';
    const pintar = () => {
      const ciudadDe = (r) => { const s = ETP.slugPorNombre[r.colegio]; return s ? ETP.COLEGIOS[s].ciudad : 'Otro'; };
      const porValor = (a, b) => {
        const va = a[orden.k], vb = b[orden.k];
        if (orden.k === 'colegio') return String(va).localeCompare(String(vb), 'es') * orden.dir;
        return ((va ?? -1) - (vb ?? -1)) * orden.dir || String(a.colegio).localeCompare(String(b.colegio), 'es');
      };
      // Agrupa los colegios por ciudad (pares por localidad); el orden elegido se aplica dentro de cada ciudad.
      const grupos = d3.groups(d.data, ciudadDe).sort((a, b) => a[0].localeCompare(b[0], 'es')).map(([ciudad, rs]) => [ciudad, [...rs].sort(porValor)]);
      table.replaceChildren();
      const thead = document.createElement('thead'); const trh = document.createElement('tr');
      [['colegio', 'Colegio'], ...cols.map((c) => [c[0], c[1]])].forEach(([k, t]) => {
        const th = document.createElement('th'); th.scope = 'col';
        const b = document.createElement('button'); b.type = 'button'; b.textContent = t + (orden.k === k ? (orden.dir > 0 ? ' ▲' : ' ▼') : '');
        b.addEventListener('click', () => { orden = { k, dir: orden.k === k ? -orden.dir : (k === 'colegio' ? 1 : -1) }; pintar(); });
        th.appendChild(b); trh.appendChild(th);
      });
      thead.appendChild(trh); table.appendChild(thead);
      const tb = document.createElement('tbody');
      grupos.forEach(([ciudad, rows]) => {
      const gtr = document.createElement('tr'); gtr.className = 'lh-cmp-group';
      const gth = document.createElement('th'); gth.scope = 'colgroup'; gth.colSpan = cols.length + 1;
      gth.textContent = ciudad; const gn = document.createElement('span'); gn.textContent = ' · ' + rows.length + (rows.length === 1 ? ' colegio' : ' colegios'); gth.appendChild(gn);
      gtr.appendChild(gth); tb.appendChild(gtr);
      rows.forEach((r) => {
        const tr = document.createElement('tr');
        const th = document.createElement('th'); th.scope = 'row';
        const slug = ETP.slugPorNombre[r.colegio];
        if (slug) { const a = document.createElement('a'); a.href = '/ETP-Aspaen/' + slug; a.className = 'lh-cmp-name'; const im = document.createElement('img'); im.src = '/ETP-Aspaen/assets/logos/' + slug + '.png'; im.alt = ''; im.className = 'lh-cmp-logo'; const sp = document.createElement('span'); sp.textContent = r.colegio; a.append(im, sp); th.appendChild(a); }
        else th.textContent = r.colegio;
        tr.appendChild(th);
        cols.forEach(([k, , get, sub, tipo]) => {
          const td = document.createElement('td'); const v = get(r);
          const val = document.createElement('div'); val.className = 'lh-cmp-val';
          val.textContent = v == null ? '—' : (tipo === 'pct' || tipo === 'gauge' ? v + '%' : (tipo === 'cinco' || tipo === 'stars' ? d3.format('.1f')(v) : v));
          td.appendChild(val);
          if (v != null && tipo === 'n') {
            // waffle: un cuadro por respuesta (docentes y liderazgo)
            const w = document.createElement('div'); w.className = 'lh-cmp-waffle'; w.setAttribute('role', 'img');
            w.setAttribute('aria-label', r.docentes + ' docentes y ' + r.liderazgo + ' de liderazgo');
            for (let i = 0; i < r.respuestas; i++) { const c = document.createElement('i'); c.style.background = i < r.docentes ? C[2] : C[1]; w.appendChild(c); }
            td.appendChild(w);
          } else if (v != null && tipo === 'gauge') {
            const W = 64, R = 28, sw = 7;
            const svg = d3.select(td).append('svg').attr('class', 'lh-cmp-gauge').attr('viewBox', `${-W / 2} ${-R - 1} ${W} ${R + 3}`).attr('width', W).attr('role', 'img').attr('aria-label', 'Medidor: ' + v + '%');
            const arc = d3.arc().innerRadius(R - sw).outerRadius(R).cornerRadius(1.5);
            svg.append('path').attr('d', arc({ startAngle: -Math.PI / 2, endAngle: Math.PI / 2 })).style('fill', 'var(--cds-chart-grid)');
            if (v > 0) svg.append('path').attr('d', arc({ startAngle: -Math.PI / 2, endAngle: -Math.PI / 2 + Math.PI * Math.max(0.02, v / 100) })).style('fill', C[0]);
          } else if (v != null && tipo === 'stars') {
            const st = document.createElement('div'); st.className = 'lh-stars lh-cmp-stars';
            const base = document.createElement('span'); base.className = 'lh-stars-base'; base.textContent = '★★★★★';
            const fill = document.createElement('span'); fill.className = 'lh-stars-fill'; fill.textContent = '★★★★★';
            fill.style.color = C[1]; fill.style.width = Math.max(0, Math.min(1, v / 5)) * 100 + '%';
            st.append(base, fill); st.setAttribute('role', 'img'); st.setAttribute('aria-label', d3.format('.1f')(v) + ' de 5 estrellas');
            td.appendChild(st);
          } else if (v != null) {
            const tr2 = document.createElement('div'); tr2.className = 'lh-cmp-track';
            const bar = document.createElement('div'); bar.className = 'lh-cmp-bar';
            const f = tipo === 'pct' ? v / 100 : (tipo === 'cinco' ? v / 5 : v / maxResp);
            bar.style.width = Math.max(2, f * 100) + '%'; bar.style.background = tipo === 'n' ? C[2] : (tipo === 'cinco' ? C[1] : C[0]);
            tr2.appendChild(bar); td.appendChild(tr2);
          }
          if (sub) { const s = document.createElement('div'); s.className = 'lh-cmp-sub'; s.textContent = sub(r); td.appendChild(s); }
          tr.appendChild(td);
        });
        tb.appendChild(tr);
      });
      });
      table.appendChild(tb);
    };
    pintar();
    wrap.appendChild(table); el.appendChild(wrap);
  });
})();
