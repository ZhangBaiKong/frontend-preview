/* ============================================
   预览区 — iframe 渲染、设备切换、空状态
   ============================================ */
window.FPPreview = (function () {
  var _iframe = null;
  var _emptyEl = null;
  var _frameEl = null;
  var _currentDevice = 'desktop';

  function _init() {
    _iframe = document.getElementById('previewIframe');
    _emptyEl = document.getElementById('previewEmpty');
    _frameEl = document.getElementById('previewFrame');
    _initDeviceSwitcher();
    console.log('[FPPreview] 已初始化');
  }

  function _initDeviceSwitcher() {
    var switcher = document.getElementById('deviceSwitcher');
    if (!switcher) return;

    switcher.addEventListener('click', function (e) {
      var btn = e.target.closest('.device-btn');
      if (!btn) return;

      switcher.querySelectorAll('.device-btn').forEach(function (b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');

      var width = btn.dataset.width;
      if (!_frameEl) return;

      if (width === '100%') {
        _frameEl.removeAttribute('data-device');
        _currentDevice = 'desktop';
      } else if (width === '768px') {
        _frameEl.setAttribute('data-device', 'tablet');
        _currentDevice = 'tablet';
      } else {
        _frameEl.setAttribute('data-device', 'mobile');
        _currentDevice = 'mobile';
      }
    });
  }

  /**
   * 渲染代码到 iframe，同时切换到预览态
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

    // 切换到预览态
    if (_emptyEl) _emptyEl.classList.add('hidden');
    if (_frameEl) _frameEl.classList.remove('hidden');

    console.log('[FPPreview] 已渲染预览');
  }

  /** 清空预览，回到空状态 */
  function _clear() {
    if (_iframe) _iframe.srcdoc = '';
    if (_emptyEl) _emptyEl.classList.remove('hidden');
    if (_frameEl) _frameEl.classList.add('hidden');
  }

  return {
    init: _init,
    render: _render,
    clear: _clear,
    getDevice: function () { return _currentDevice; }
  };
})();
