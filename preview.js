(function(){
  // رابط Webhook من Make: الطلبات من فورمات الموقع بتوصل هون. لازم ينحط قبل ما الفورم يشتغل.
  var LEAD_WEBHOOK = 'https://script.google.com/macros/s/AKfycbxiaLSZF1kfaM3iuZDkou0YvXsvcoaLLK22Y8MLtBVdZQbzHMHljWfIxFnTascZ7iM_/exec';
  var f = window.fetch.bind(window);
  window.fetch = function(u, o) {
    o = o || {}; var url = typeof u === 'string' ? u : (u && u.url) || ''; url = url.replace(location.origin, '');
    if (url.indexOf('/api/') === 0) {
      if ((o.method || 'GET').toUpperCase() !== 'GET' && url.split('?')[0] === '/api/leads') {
        if (!LEAD_WEBHOOK) return Promise.resolve(new Response(JSON.stringify({ error: 'الفورم لسا ما اشتغل. راسلنا على واتساب لو سمحت.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }));
        var d = {}; try { d = JSON.parse(o.body || '{}'); } catch (e) {}
        d.page = location.pathname; d.sent_at = new Date().toISOString();
        var b = new URLSearchParams(); Object.keys(d).forEach(function(k){ if (d[k] != null) b.append(k, String(d[k])); });
        return f(LEAD_WEBHOOK, { method: 'POST', mode: 'no-cors', body: b }).then(function(){ return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }); }, function(){ return new Response(JSON.stringify({ error: 'تعذّر الإرسال. جرّب مرة ثانية أو راسلنا على واتساب.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }); });
      }
      if ((o.method || 'GET').toUpperCase() !== 'GET') return Promise.resolve(new Response(JSON.stringify({ error: 'هذه نسخة معاينة للمراجعة: الإرسال والدفع وتسجيل الدخول معطّلة.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }));
      return f(url.split('?')[0].replace(/\/$/, '') + '.json');
    }
    return f(u, o);
  };
})();