// (15/12/2026) La página puente de los vídeos de YouTube de la app de iPhone (por qué, en web/src/logica/youtube.js).
// Pone el reproductor de youtube-nocookie.com con el vídeo que le pasan (v, o list para una lista; start, end y autoplay) y
// pasa los mensajes: los de la app (la ventana que la contiene) al reproductor, y los del reproductor a la app. Solo texto,
// solo de esas dos ventanas y solo los que vienen de YouTube hacia la app. No guarda nada ni carga nada más.
(function () {
  'use strict';
  var YT = 'https://www.youtube-nocookie.com';
  var q = new URLSearchParams(location.search);
  var id = q.get('v') || '';
  var lista = q.get('list') || '';
  var hayId = /^[A-Za-z0-9_-]{11}$/.test(id);
  var hayLista = /^[A-Za-z0-9_-]{10,64}$/.test(lista);
  if (!hayId && !hayLista) {
    var aviso = document.createElement('p');
    aviso.textContent = 'Este vídeo no se puede abrir.';
    document.body.appendChild(aviso);
    return;
  }
  var p = new URLSearchParams({ enablejsapi: '1', playsinline: '1', rel: '0', modestbranding: '1', iv_load_policy: '3', origin: location.origin });
  var inicio = q.get('start'), fin = q.get('end');
  if (/^\d{1,6}$/.test(inicio || '')) p.set('start', inicio);
  if (/^\d{1,6}$/.test(fin || '')) p.set('end', fin);
  if (q.get('autoplay') === '1') p.set('autoplay', '1');
  if (hayLista) p.set('list', lista);
  var marco = document.createElement('iframe');
  marco.title = 'Vídeo de YouTube';
  marco.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  marco.allowFullscreen = true;
  marco.referrerPolicy = 'strict-origin-when-cross-origin';
  marco.src = YT + '/embed/' + (hayId ? id : 'videoseries') + '?' + p.toString();
  document.body.appendChild(marco);

  var padre = window.parent !== window ? window.parent : null;
  // (a quién se le contestan los mensajes: la app, si su origen es de web; la de iPhone es capacitor://localhost, que no
  // vale como destino, y entonces a la ventana que la contiene sea cual sea: lo que pasa es el estado del reproductor)
  var ancestro = location.ancestorOrigins && location.ancestorOrigins.length ? location.ancestorOrigins[0] : '';
  var destino = /^https?:\/\//.test(ancestro) ? ancestro : '*';
  window.addEventListener('message', function (e) {
    if (typeof e.data !== 'string' || e.data.length > 4000) return;
    if (e.source === marco.contentWindow && e.origin === YT) {
      if (padre) padre.postMessage(e.data, destino);
    } else if (padre && e.source === padre) {
      try { marco.contentWindow.postMessage(e.data, YT); } catch (err) { /* el reproductor aún no está */ }
    }
  });
})();
