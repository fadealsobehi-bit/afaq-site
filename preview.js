(function(){
  // رابط Webhook من Make: الطلبات من فورمات الموقع بتوصل هون. لازم ينحط قبل ما الفورم يشتغل.
  var LEAD_WEBHOOK = 'https://script.google.com/macros/s/AKfycbxiaLSZF1kfaM3iuZDkou0YvXsvcoaLLK22Y8MLtBVdZQbzHMHljWfIxFnTascZ7iM_/exec';
  var f = window.fetch.bind(window);
  window.fetch = function(u, o) {
    o = o || {}; var url = typeof u === 'string' ? u : (u && u.url) || ''; url = url.replace(location.origin, '');
    if (url.indexOf('/api/') === 0) {
      if ((o.method || 'GET').toUpperCase() !== 'GET' && url.split('?')[0] === '/api/leads') {
        if (!LEAD_WEBHOOK) return Promise.resolve(new Response(JSON.stringify({ error: 'الفورم لسا ما اشتغل. راسلنا على واتساب لو سمحت.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }));
        var raw = {}; try { raw = JSON.parse(o.body || '{}'); } catch (e) {}
        // كل الفورمات بتبعت نفس الأعمدة بالشيت، وأي حقل ثاني ما بينبعت
        var d = {}; ['name','whatsapp','email','age','interest','message','source','utm','website'].forEach(function(k){ if (raw[k] != null && raw[k] !== '') d[k] = String(raw[k]).slice(0, 500); });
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
        if (!LEAD_WEBHOOK) return Promise.resolve(new Response('{"items":[]}', { headers: { 'Content-Type': 'application/json' } }));
        return f(LEAD_WEBHOOK + '?tab=' + tab).then(function(r){ return r.text(); }).then(function(t){ var j; try { j = JSON.parse(t); } catch (e) { j = { items: [] }; } return new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } }); }, function(){ return new Response('{"items":[]}', { headers: { 'Content-Type': 'application/json' } }); });
      }
      if ((o.method || 'GET').toUpperCase() !== 'GET') return Promise.resolve(new Response(JSON.stringify({ error: 'هالخدمة مو متاحة على الموقع. راسلنا على واتساب لو سمحت.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }));
      return f(url.split('?')[0].replace(/\/$/, '') + '.json');
    }
    return f(u, o);
  };
})();