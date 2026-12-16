/**
 * 경량 QR 렌더러 래퍼 (온라인 시 qrcode-generator 벡터 SVG, 오프라인/폴백 시 QR 이미지 또는 안내 표시)
 */
(function () {
  'use strict';

  function loadCdnOnce(cb) {
    if (typeof window.qrcode === 'function') {
      cb(true);
      return;
    }
    var s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
    s.onload = function () { cb(typeof window.qrcode === 'function'); };
    s.onerror = function () { cb(false); };
    document.head.appendChild(s);
  }

  window.QRHelper = {
    render: function (container, text, sizePx) {
      if (!container) return;
      var sz = sizePx || 220;
      container.innerHTML = '<div style="width:' + sz + 'px;height:' + sz + 'px;display:flex;align-items:center;justify-content:center;color:#64748b;font-size:13px;">QR 생성 중...</div>';

      loadCdnOnce(function (ok) {
        if (ok && typeof window.qrcode === 'function') {
          try {
            var qr = window.qrcode(0, 'M');
            qr.addData(text);
            qr.make();
            container.innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
            var svg = container.querySelector('svg');
            if (svg) {
              svg.style.width = sz + 'px';
              svg.style.height = sz + 'px';
              svg.style.display = 'block';
            }
            return;
          } catch (e) {}
        }

        // 2차 폴백: 공개 QR 이미지 API
        var img = document.createElement('img');
        img.width = sz;
        img.height = sz;
        img.alt = 'QR Code';
        img.src = 'https://api.qrserver.com/v1/create-qr-code/?size=' + sz + 'x' + sz + '&data=' + encodeURIComponent(text);
        img.onerror = function () {
          container.innerHTML = '';
          var wrap = document.createElement('div');
          wrap.style.width = sz + 'px';
          wrap.style.padding = '18px';
          wrap.style.fontSize = '12px';
          wrap.style.color = '#475569';
          wrap.appendChild(document.createTextNode('오프라인 환경입니다.'));
          wrap.appendChild(document.createElement('br'));
          wrap.appendChild(document.createTextNode('인터넷 연결 시 QR코드가 자동 생성됩니다.'));
          wrap.appendChild(document.createElement('br'));
          wrap.appendChild(document.createElement('br'));
          var code = document.createElement('code');
          code.style.wordBreak = 'break-all';
          code.textContent = String(text || '');
          wrap.appendChild(code);
          container.appendChild(wrap);
        };
        container.innerHTML = '';
        container.appendChild(img);
      });
    }
  };
})();
