(function(){
  var f = window.fetch.bind(window);
  window.fetch = function(u, o) {
    o = o || {}; var url = typeof u === 'string' ? u : (u && u.url) || ''; url = url.replace(location.origin, '');
    if (url.indexOf('/api/') === 0) {
      if ((o.method || 'GET').toUpperCase() !== 'GET') return Promise.resolve(new Response(JSON.stringify({ error: 'هذه نسخة معاينة للمراجعة: الإرسال والدفع وتسجيل الدخول معطّلة.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }));
      return f(url.split('?')[0].replace(/\/$/, '') + '.json');
    }
    return f(u, o);
  };
})();