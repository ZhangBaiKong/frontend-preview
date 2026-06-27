/* ============================================
   预览区 — iframe 渲染、设备切换
   ============================================ */
window.FPPreview = (function () {
  var _iframe = null;
  var _currentDevice = 'desktop';

  function _init() {
    _iframe = document.getElementById('previewIframe');
    _initDeviceSwitcher();
    console.log('[FPPreview] 已初始化');
  }

  function _initDeviceSwitcher() {
    var switcher = document.getElementById('deviceSwitcher');
    if (!switcher) return;

    switcher.addEventListener('click', function (e) {
      var btn = e.target.closest('.device-btn');
      if (!btn) return;

      // 更新按钮状态
      switcher.querySelectorAll('.device-btn').forEach(function (b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');

      // 更新预览宽度
      var width = btn.dataset.width;
      var frame = document.getElementById('previewFrame');
      if (!frame) return;

      if (width === '100%') {
        frame.removeAttribute('data-device');
        _currentDevice = 'desktop';
      } else if (width === '768px') {
        frame.setAttribute('data-device', 'tablet');
        _currentDevice = 'tablet';
      } else {
        frame.setAttribute('data-device', 'mobile');
        _currentDevice = 'mobile';
      }
    });
  }

  /**
   * 渲染代码到 iframe
   * @param {object} code { html, css, js }
   */
  function _render(code) {
    if (!_iframe) return;
    var html = code.html || '';
    var css = code.css || '';
    var js = code.js || '';

    var srcdoc = '<!DOCTYPE html><html><head><meta charset="UTF-8">'
      + '<style>' + css + '</style></head><body>'
      + html
      + '<script>' + js + '<\/script>'
      + '</body></html>';

    _iframe.srcdoc = srcdoc;
    console.log('[FPPreview] 已渲染预览');
  }

  /** 清空预览 */
  function _clear() {
    if (_iframe) _iframe.srcdoc = '';
  }

  return {
    init: _init,
    render: _render,
    clear: _clear,
    getDevice: function () { return _currentDevice; }
  };
})();
