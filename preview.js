(function(){
  // رابط Webhook من Make: الطلبات من فورمات الموقع بتوصل هون. لازم ينحط قبل ما الفورم يشتغل.
  var LEAD_WEBHOOK = 'https://script.google.com/macros/s/AKfycbxiaLSZF1kfaM3iuZDkou0YvXsvcoaLLK22Y8MLtBVdZQbzHMHljWfIxFnTascZ7iM_/exec';
  var f = window.fetch.bind(window);
  var afaqDataP = null;
  function afaqData() {
    if (!afaqDataP) afaqDataP = f('/data/stories.json').then(function(r){ return r.ok ? r.json() : {}; }).catch(function(){ return {}; });
    return afaqDataP;
  }
  function afaqKey(t) { return String(t || '').trim().toLowerCase(); }
  function afaqMerge(tab, rows, data) {
    var base = (tab === 'pages' ? data.pages : data.stories) || [], idx = {}, used = {}, out = [];
    var key = tab === 'pages' ? function(o){ return afaqKey(o.story) + '|' + String(o.page || '').trim(); } : function(o){ return afaqKey(o.title); };
    var hidden = {};
    rows.forEach(function(r){ var k = key(r); if (!k || k === '|') return; idx[k] = r; if (tab !== 'pages' && String(r.show || '').trim() === 'لا') hidden[k] = 1; });
    base.forEach(function(b){
      var k = key(b), r = idx[k], o = {};
      if (hidden[k]) return;
      Object.keys(b).forEach(function(x){ o[x] = b[x]; });
      if (r) { used[k] = 1; Object.keys(r).forEach(function(x){ if (x !== 'title' && x !== 'story' && x !== 'page' && String(r[x] || '').trim()) o[x] = r[x]; }); }
      out.push(o);
    });
    rows.forEach(function(r){ var k = key(r); if (k && k !== '|' && !used[k] && !hidden[k] && String(r.show || '').trim() !== 'لا') out.push(r); });
    return out;
  }
  window.fetch = function(u, o) {
    o = o || {}; var url = typeof u === 'string' ? u : (u && u.url) || ''; url = url.replace(location.origin, '');
    if (url.indexOf('/api/') === 0) {
      if ((o.method || 'GET').toUpperCase() !== 'GET' && url.split('?')[0] === '/api/leads') {
        if (!LEAD_WEBHOOK) return Promise.resolve(new Response(JSON.stringify({ error: 'الفورم لسا ما اشتغل. راسلنا على واتساب لو سمحت.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }));
        var raw = {}; try { raw = JSON.parse(o.body || '{}'); } catch (e) {}
        // كل الفورمات بتبعت نفس الأعمدة بالشيت، وأي حقل ثاني ما بينبعت
        var d = {}; ['name','whatsapp','email','age','goal','interest','message','source','utm','website'].forEach(function(k){ if (raw[k] != null && raw[k] !== '') d[k] = String(raw[k]).slice(0, 500); });
        d.page = location.pathname; d.sent_at = new Date().toISOString();
        var b = new URLSearchParams(); Object.keys(d).forEach(function(k){ if (d[k] != null) b.append(k, String(d[k])); });
        return f(LEAD_WEBHOOK, { method: 'POST', mode: 'no-cors', body: b }).then(function(){ return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }); }, function(){ return new Response(JSON.stringify({ error: 'تعذّر الإرسال. جرّب مرة ثانية أو راسلنا على واتساب.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }); });
      }
      // القصص والكتيبات: بتنقرأ من تبويبات Stories و Booklets بنفس الشيت
      if (url.split('?')[0] === '/api/tr') {
        var w = decodeURIComponent((url.match(/[?&]w=([^&]*)/) || [])[1] || '').slice(0, 300);
        if (!LEAD_WEBHOOK || !w) return Promise.resolve(new Response('{"ar":""}', { headers: { 'Content-Type': 'application/json' } }));
        return f(LEAD_WEBHOOK + '?tr=' + encodeURIComponent(w)).then(function(r){ return r.text(); }).then(function(t){ var j; try { j = JSON.parse(t); } catch (e) { j = { ar: '' }; } return new Response(JSON.stringify({ ar: String(j.ar || '') }), { headers: { 'Content-Type': 'application/json' } }); }, function(){ return new Response('{"ar":""}', { headers: { 'Content-Type': 'application/json' } }); });
      }
      if (url.split('?')[0] === '/api/library') {
        var tab = ({ booklets: 'booklets', pages: 'pages' })[(url.match(/[?&]tab=(\w+)/) || [])[1]] || 'stories';
        var sheet = LEAD_WEBHOOK ? f(LEAD_WEBHOOK + '?tab=' + tab).then(function(r){ return r.text(); }).then(function(t){ try { return JSON.parse(t).items || []; } catch (e) { return []; } }, function(){ return []; }) : Promise.resolve([]);
        var send = function(items){ return new Response(JSON.stringify({ items: items }), { headers: { 'Content-Type': 'application/json' } }); };
        var shown = function(o){ return String(o.show || '').trim() !== 'لا'; };
        if (tab === 'booklets') return sheet.then(function(rows){ return send(rows.filter(shown)); });
        // نصوص القصص من ملف الموقع data/stories.json، والصور (وأي قصة زيادة أو تعديل) من الشيت.
        // الشيت ممكن يتأخر كتير عالموبايل: بعد ٤ ثواني منكمّل بنصوص الملف لحالها، لتفتح القصة وما تضل الصفحة فاضية.
        var sheetOrWait = Promise.race([sheet, new Promise(function(r){ setTimeout(function(){ r([]); }, 4000); })]);
        return Promise.all([sheetOrWait, afaqData()]).then(function(v){ return send(afaqMerge(tab, v[0], v[1])); });
      }
      if ((o.method || 'GET').toUpperCase() !== 'GET') return Promise.resolve(new Response(JSON.stringify({ error: 'هالخدمة مو متاحة على الموقع. راسلنا على واتساب لو سمحت.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }));
      return f(url.split('?')[0].replace(/\/$/, '') + '.json');
    }
    return f(u, o);
  };
})();