(function(){
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  /* ---------- architecture map (section-number free, multi-page aware) ---------- */
  const LINKS = {
    volumes:    { label: 'Volumes and file paths',          href: 'storage.html#volumes' },
    managed:    { label: 'Managed and external volumes',    href: 'storage.html#managed-external' },
    creds:      { label: 'The credential chain',            href: 'storage.html#credentials' },
    arrival:    { label: 'How files arrive',                href: 'files-into-tables.html#arrival' },
    filetype:   { label: 'Files as rows: the FILE type',    href: 'files-into-tables.html#file-type' },
    autoloader: { label: 'Incremental discovery',           href: 'files-into-tables.html#auto-loader' },
    lifecycle:  { label: 'File lifecycle and retention',    href: 'files-into-tables.html#lifecycle' },
    registry:   { label: 'The file registry',               href: 'files-into-tables.html#file-registry' },
    choose:     { label: 'Choosing an extraction approach', href: 'extraction.html#choosing' },
    practice:   { label: 'Approaches in practice',          href: 'extraction.html#practice' },
    scale:      { label: 'Running parsers at scale',        href: 'extraction.html#scale' },
    scenario:   { label: 'Scenario and design',             href: 'architecture.html#scenario' },
    workflow:   { label: 'Registry and parse workflow',     href: 'architecture.html#workflow' },
    access:     { label: 'Access and operations',           href: 'architecture.html#access' }
  };

  const ORDER = ['p1', 'p2', 'p3', 'p4'];
  const COLS = [
    { h: 'Source', c: '' },
    { h: 'Storage', c: '' },
    { h: 'Discovery', c: '' },
    { h: 'Bronze', c: 'zb' },
    { h: 'Silver', c: 'zs' },
    { h: 'Gold', c: 'zg' }
  ];
  const NODES = [
    { col: 0, part: 'p2', t: 'Producer systems', p: 'push or pull', sx: ['arrival'], d: 'Push: producers write files to the drop zone in S3 with their own IAM role. Pull: a Databricks job or connector fetches files and writes them to a managed volume.' },
    { col: 1, part: 'p1', t: 'External volume', p: 'invoice_file_drop', sx: ['volumes', 'managed', 'lifecycle'], d: 'Drop zone registered over s3://acme-file-drop/invoice/. Producers write here; a lifecycle rule expires files after 30 days.' },
    { col: 1, part: 'p2', t: 'Managed volume', p: 'invoice_filespace', sx: ['managed', 'filetype'], d: 'FileSpace holding the managed copies behind the registry FILE MANAGED column.' },
    { col: 2, part: 'p2', t: 'Auto Loader', p: 'cloudFiles.format = "file"', sx: ['autoloader', 'registry'], d: 'Finds new files through file events and registers each one once.' },
    { col: 2, part: 'p2', t: 'Checkpoints', p: 'one per stream', sx: ['autoloader', 'workflow'], d: 'Stream A: files registered. Stream B: registry rows parsed. Stream C: parsed rows merged into silver.' },
    { col: 3, part: 'p2', t: 'invoice_file_registry', p: 'file registry, FILE MANAGED', sx: ['filetype', 'registry', 'workflow'], d: 'One appended row per received file: path, size, arrival time and a FILE reference.' },
    { col: 3, part: 'p3', t: 'invoice_document_raw', p: 'parsed, fixed schema', sx: ['choose', 'practice', 'scale', 'workflow'], d: 'Fields as printed in a fixed schema, line items, parse_status, parser_version, file_uri.' },
    { col: 4, part: 'p4', t: 'invoice, invoice_line_item', p: 'typed, upserted', sx: ['scenario', 'workflow'], d: 'Dates, amounts and currency typed; latest version per supplier and invoice number through MERGE.' },
    { col: 5, part: 'p4', t: 'fact_supplier_invoice', p: 'gold.accounts_payable', sx: ['scenario'], d: 'Invoice facts joined to dim_supplier, purchase orders and cost centers for BI.' }
  ];
  const BANDS = [
    { part: 'p1', col: '1 / 6', row: 3, t: 'Credential chain', x: 'IAM role \u2192 storage credential \u2192 external location \u2192 external volume', sx: ['creds'], d: 'IAM role in AWS, storage credential and external location in the metastore, volume in a schema. Unity Catalog vends short-lived, path-scoped credentials to the compute.' },
    { part: 'p4', col: '7 / 12', row: 3, t: 'Access', x: 'READ VOLUME for the job or pipeline identity and authorized readers; ABAC masks on tagged parsed columns', sx: ['access'], d: 'Grant READ VOLUME on the drop zone and FileSpace to the run-as identity and to people authorized to see original files. Mask tagged columns with an ABAC policy.' },
    { part: 'p2', col: '5 / 12', row: 4, t: 'Orchestration', x: 'Lakeflow Job or Lakeflow pipeline; file arrival trigger or cron schedule; availableNow', sx: ['autoloader', 'access'], d: 'A file arrival trigger or a cron schedule both work, for push and for pull. Tasks run with availableNow, or the pipeline runs in triggered mode.' }
  ];

  function state(part, f) {
    if (f === 'none' || f === 'all') return '';
    const a = ORDER.indexOf(part), b = ORDER.indexOf(f);
    return a === b ? 'hl' : (a < b ? 'done' : 'later');
  }

  const sxl = keys => keys.map(k => {
    const item = LINKS[k];
    return item ? '<a href="' + item.href + '">' + item.label + '</a>' : '';
  }).join('');

  const HINT = '<span class="sub">Click any component to inspect its role and jump to where it is covered.</span>';

  function renderMap(el) {
    const f = el.dataset.focus;
    let h = '';
    COLS.forEach((c, i) => {
      h += '<div class="colh ' + c.c + '" style="grid-column:' + (i * 2 + 1) + ';grid-row:1">' + c.h + '</div>';
    });
    COLS.forEach((c, i) => {
      h += '<div class="stack" style="grid-column:' + (i * 2 + 1) + ';grid-row:2">';
      NODES.forEach((n, k) => {
        if (n.col === i) h += '<div class="mn z ' + state(n.part, f) + '" data-i="' + k + '"><b>' + n.t + '</b><div class="p">' + n.p + '</div></div>';
      });
      h += '</div>';
      if (i < COLS.length - 1) h += '<div class="arr" style="grid-column:' + (i * 2 + 2) + ';grid-row:2;--dl:' + (i * 0.45) + 's"><i></i></div>';
    });
    BANDS.forEach((b, k) => {
      h += '<div class="band z ' + state(b.part, f) + '" data-b="' + k + '" style="grid-column:' + b.col + ';grid-row:' + b.row + '"><b>' + b.t + '</b>' + b.x + '</div>';
    });
    el.innerHTML = h;
    const info = document.createElement('div');
    info.className = 'mapinfo';
    info.innerHTML = HINT;
    el.after(info);

    el.addEventListener('click', e => {
      const n = e.target.closest('[data-i],[data-b]');
      if (!n) return;
      const o = n.hasAttribute('data-i') ? NODES[+n.dataset.i] : BANDS[+n.dataset.b];
      const was = n.classList.contains('sel');
      el.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
      if (was) { info.innerHTML = HINT; return; }
      n.classList.add('sel');
      info.innerHTML = '<b>' + o.t + '</b>' + (o.p ? '<span class="p">' + o.p + '</span>' : '') + '<div>' + o.d + '</div><div class="sx">Covered in: ' + sxl(o.sx) + '</div>';
    });
  }
  $$('.map').forEach(renderMap);

  /* ---------- Auto Loader simulator ---------- */
  const simEl = $('#sim');
  if (simEl) {
    const S = { fmt: 'file', mode: 'list', allow: false, files: [], ck: {}, rows: [], lists: 0, seen: 0, batch: -1, n: 0, fresh: new Set() };
    const pad = n => String(n).padStart(3, '0');
    const msg = t => { $('#simMsg').innerHTML = t; };

    function addFiles() {
      for (let j = 0; j < 2; j++) {
        S.n++;
        S.files.push(S.fmt === 'csv'
          ? { name: 'reading_' + pad(S.n) + '.csv', size: (18 + S.n * 3) + ' KB', v: 1 }
          : { name: 'inv_' + pad(S.n) + '.pdf', size: (140 + S.n * 37) * 1024, v: 1 });
      }
      msg('Two files written to the volume path. Nothing is read until a micro-batch runs.');
      render();
    }

    function overwrite() {
      if (!S.files.length) { msg('Add files first.'); return; }
      const f = S.files[0];
      f.v++;
      f.size = S.fmt === 'csv' ? (parseInt(f.size, 10) + 4) + ' KB' : f.size + 2048;
      msg(f.name + ' re-uploaded under the same name (version ' + f.v + ').');
      render();
    }

    function runBatch() {
      const changed = S.files.filter(f => (f.name in S.ck) && S.ck[f.name].v < f.v);
      const pending = S.files.filter(f => !(f.name in S.ck) || (S.allow && S.ck[f.name].v < f.v));
      let note;
      if (S.mode === 'list') {
        S.lists++; S.seen += S.files.length;
        note = 'Listed the folder: examined ' + S.files.length + ' object(s), ' + pending.length + ' to process.';
      } else {
        S.seen += pending.length + (S.allow ? 0 : changed.length);
        note = 'Read ' + (pending.length + (S.allow ? 0 : changed.length)) + ' event(s) from the file events service. No folder listing.';
      }
      if (!S.allow && changed.length) note += ' Skipped ' + changed.length + ' re-uploaded file(s): the path is already in the checkpoint. Set cloudFiles.allowOverwrites = true to process them again.';
      if (!pending.length) { msg(note + ' Nothing to commit; the batch is empty.'); render(); return; }
      S.batch++; S.fresh = new Set();
      pending.forEach(f => {
        const again = f.name in S.ck;
        S.ck[f.name] = { b: S.batch, v: f.v };
        const tag = again ? ' (v' + f.v + ')' : '';
        if (S.fmt === 'csv') {
          for (let r = 1; r <= 3; r++) S.rows.push({ a: f.name + tag, b: 'device-' + (40 + S.n * 7 + r), c: (1.2 + r * 0.73 + S.batch * 0.31).toFixed(2), k: f.name });
        } else {
          S.rows.push({ a: '/Volumes/.../invoice_file_drop/' + f.name + tag, b: f.size, c: '{uri, size, content_type, checksum}', k: f.name });
        }
        S.fresh.add(f.name);
      });
      msg(note + ' Committed ' + pending.length + ' file(s) to the checkpoint and the table in batch ' + S.batch + '.' + (S.allow && changed.length ? ' Re-processed files add new rows; downstream logic must handle the duplicate.' : ''));
      render(true);
    }

    function restart() {
      msg('Stream restarted. Progress was read from the checkpoint: ' + Object.keys(S.ck).length + ' file(s) already committed and will not be read again.');
      render();
    }

    function reset() {
      Object.assign(S, { files: [], ck: {}, rows: [], lists: 0, seen: 0, batch: -1, n: 0, fresh: new Set() });
      msg('Empty folder and a new checkpoint. Add files to start.');
      render();
    }

    function render(flash) {
      $('#kvFmt').textContent = S.fmt;
      $('#kvMode').textContent = S.mode === 'list' ? 'directory listing' : 'useManagedFileEvents';
      $('#kvList').textContent = S.lists;
      $('#kvSeen').textContent = S.seen;
      $('#kvBatch').textContent = S.batch < 0 ? '\u2013' : S.batch;
      $('#simFiles').innerHTML = S.files.length ? S.files.map(f => {
        const c = f.name in S.ck, chg = c && S.ck[f.name].v < f.v;
        return '<li class="' + (chg ? 'chg' : (c ? '' : 'new')) + '"><span>' + f.name + (f.v > 1 ? ' v' + f.v : '') + '</span><span class="st">' + (chg ? 'changed' : (c ? 'committed' : 'new')) + '</span></li>';
      }).join('') : '<li class="empty">No files yet.</li>';

      const ck = Object.entries(S.ck);
      $('#simCk').innerHTML = ck.length ? ck.map(([n, o]) => '<li class="' + (flash && S.fresh.has(n) ? 'flash' : '') + '"><span>' + n + '</span><span class="st">batch ' + o.b + '</span></li>').join('') : '<li class="empty">Empty.</li>';

      const hd = S.fmt === 'csv' ? ['source_file', 'device_id', 'reading_value'] : ['path', 'size', 'file'];
      const rows = S.rows.slice(-8);
      $('#simTbl').innerHTML = '<tr>' + hd.map(x => '<th>' + x + '</th>').join('') + '</tr>' + (rows.length ? rows.map(r => '<tr class="' + (flash && S.fresh.has(r.k) ? 'flash' : '') + '"><td>' + r.a + '</td><td>' + r.b + '</td><td>' + r.c + '</td></tr>').join('') : '<tr><td colspan="3" class="empty">No rows.</td></tr>');
      $('#simCount').textContent = '(' + S.rows.length + ' row' + (S.rows.length === 1 ? '' : 's') + (S.fmt === 'csv' ? ', 3 records per file' : ', one row per file') + (S.rows.length > 8 ? ', last 8 shown' : '') + ')';
    }

    $$('#sim .seg').forEach(g => g.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      if (g.dataset.g === 'fmt') { S.fmt = b.dataset.v; reset(); msg('Format changed, so the stream starts over with a new checkpoint.'); }
      else if (g.dataset.g === 'ow') { S.allow = b.dataset.v === 'on'; msg(S.allow ? 'allowOverwrites = true: a file re-uploaded under the same name is processed again.' : 'allowOverwrites = false (default): a path already in the checkpoint is not processed again.'); render(); }
      else { S.mode = b.dataset.v; msg(S.mode === 'list' ? 'Directory listing: each batch lists the whole folder.' : 'File events: each batch reads only new-file events. Enabled on the external location.'); render(); }
    }));

    $('#simAdd').onclick = addFiles;
    $('#simOver').onclick = overwrite;
    $('#simRun').onclick = runBatch;
    $('#simRestart').onclick = restart;
    $('#simReset').onclick = reset;
    reset(); addFiles();
    msg('Two files are waiting in the volume path. Run a micro-batch to ingest them.');
  }

  /* ---------- journey stepper ---------- */
  const journey = $('#journey');
  if (journey) {
    const stops = $$('#jstops div'), tok = $('#tok');
    let js = 0, jt = null;
    function jstep() {
      stops.forEach((s, i) => s.classList.toggle('on', i === js));
      tok.style.left = (js / (stops.length - 1) * 100) + '%';
      js = (js + 1) % stops.length;
    }
    new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { if (!jt) { jstep(); jt = setInterval(jstep, 1400); } }
      else { clearInterval(jt); jt = null; }
    }), { threshold: 0.3 }).observe(journey);
    stops.forEach((s, i) => s.addEventListener('mouseenter', () => { clearInterval(jt); jt = null; js = i; jstep(); }));
    $('#jstops').addEventListener('mouseleave', () => { if (!jt) jt = setInterval(jstep, 1400); });
  }
})();
