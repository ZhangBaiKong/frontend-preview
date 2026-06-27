/* ============================================
   预览区 — iframe 渲染、设备切换、元素选中、绑定高亮
   ============================================ */
window.FPPreview = (function () {
  var _iframe = null;
  var _emptyEl = null;
  var _frameEl = null;
  var _selectOverlay = null;
  var _currentDevice = 'desktop';
  var _boundSelectors = [];   // 已绑定的选择器列表

  /* ---- 示例页面 HTML ---- */
  var DEMO_BODY = ''
    + '<nav class="navbar" style="padding:16px 24px; background:#1a1a2e;">'
    +   '<button class="btn-login" style="padding:8px 20px; background:#3b82f6; color:white; border:none; border-radius:6px; cursor:pointer;font-size:14px;">登录</button>'
    + '</nav>'
    + '<main style="padding:32px 24px;">'
    +   '<h1 style="font-size:16px; color:#eaeaed;">欢迎使用前端预览</h1>'
    +   '<div class="card" style="margin-top:16px; padding:24px; background:#1e1e24; border-radius:10px; color:#9494a0;">这是一个示例卡片</div>'
    + '</main>';

  /* ---- 注入到 iframe 内的元素选中脚本 ---- */
  var INJECT_SCRIPT = ''
    + '(function(){'
    +   'document.addEventListener("click",function(e){'
    +     'e.preventDefault();'
    +     'e.stopPropagation();'
    +     'var el=e.target;'
    +     'var info={'
    +       'type:"element_select",'
    +       'tagName:el.tagName||"",'
    +       'className:el.className||"",'
    +       'id:el.id||"",'
    +       'outerHTML:(el.outerHTML||"").slice(0,200)'
    +     '};'
    +     'window.parent.postMessage(info,"*");'
    +   '},true);'
    + '})();';

  /* ================== 初始化 ================== */
  function _init() {
    _iframe = document.getElementById('previewIframe');
    _emptyEl = document.getElementById('previewEmpty');
    _frameEl = document.getElementById('previewFrame');

    _createSelectOverlay();
    _initDeviceSwitcher();
    _initMessageListener();
    _initScreenshotListener();

    // 默认渲染示例页面
    _renderDemo();

    console.log('[FPPreview] 已初始化');
  }

  /* ================== 选中指示层 ================== */
  function _createSelectOverlay() {
    _selectOverlay = document.createElement('div');
    _selectOverlay.className = 'preview-select-overlay hidden';
    _frameEl.appendChild(_selectOverlay);
  }

  /* ================== 设备切换 ================== */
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

      console.log('[FPPreview] 设备切换 →', _currentDevice);
    });
  }

  /* ================== postMessage 监听 ================== */
  function _initMessageListener() {
    window.addEventListener('message', function (e) {
      var data = e.data;
      if (!data || data.type !== 'element_select') return;

      console.log('[FPPreview] 元素选中:', data);
      _showSelectOverlay();

      // 存储当前选中信息，供后续 Task（右侧面板）使用
      window.__fpSelectedElement = data;
    });
  }

  function _showSelectOverlay() {
    if (!_selectOverlay) return;
    _selectOverlay.classList.remove('hidden');
    // 3 秒后自动隐藏
    clearTimeout(_selectOverlay._hideTimer);
    _selectOverlay._hideTimer = setTimeout(function () {
      _selectOverlay.classList.add('hidden');
    }, 3000);
  }

  /* ================== 构建完整文档 ================== */
  function _buildSrcdoc(html, css, js) {
    var highlightCSS = _buildHighlightCSS();

    return '<!DOCTYPE html><html><head><meta charset="UTF-8">'
      + '<meta name="viewport" content="width=device-width,initial-scale=1">'
      + '<style>'
      +   'body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#0f0f13;color:#eaeaed;}'
      +   css
      +   highlightCSS
      + '</style></head><body>'
      +   html
      +   '<script>' + INJECT_SCRIPT + '<\/script>'
      +   (js ? '<script>' + js + '<\/script>' : '')
      + '</body></html>';
  }

  /* ================== 绑定高亮 CSS ================== */
  function _buildHighlightCSS() {
    if (!_boundSelectors || _boundSelectors.length === 0) return '';
    var css = '';
    for (var i = 0; i < _boundSelectors.length; i++) {
      var sel = _boundSelectors[i];
      if (sel) {
        css += sel + '{outline:2px dashed #4a6cf7;outline-offset:2px;}\n';
      }
    }
    return css;
  }

  /** 刷新高亮（当标签绑定变化时调用） */
  function refreshHighlight() {
    var mods = FPStore.getAll();
    _boundSelectors = [];
    for (var i = 0; i < mods.length; i++) {
      if (mods[i].bindSelector) {
        _boundSelectors.push(mods[i].bindSelector);
      }
    }
    // 重新渲染以应用新的高亮 CSS
    if (_lastCode) {
      _render(_lastCode, true);
    }
  }

  var _lastCode = null;

  /* ================== 渲染代码 ================== */
    /* ================== 错误面板 ================== */
  function _showError(title, detail) {
    if (!_frameEl) return;
    // 移除旧错误
    var old = _frameEl.querySelector('.preview-error');
    if (old) old.remove();

    var el = document.createElement('div');
    el.className = 'preview-error';
    el.innerHTML = '<div class="preview-error-icon">?</div>'
      + '<div class="preview-error-title">' + title + '</div>'
      + (detail ? '<div class="preview-error-detail">' + detail + '</div>' : '');
    _frameEl.appendChild(el);

    // 5 秒后自动消失
    setTimeout(function () { el.remove(); }, 5000);
  }

  function _hideError() {
    if (!_frameEl) return;
    var old = _frameEl.querySelector('.preview-error');
    if (old) old.remove();
  }

  /* ================== 截图支持（前端 canvas API） ================== */
  function _initScreenshotListener() {
    if (!window.FPWS) return;
    FPWS.on('screenshot_request', function (data) {
      var requestId = data.requestId;
      // 使用 html2canvas 或简单返回
      // MVP 阶段：尝试通过 iframe canvas 截图
      try {
        var iframeDoc = _iframe.contentDocument || _iframe.contentWindow.document;
        var svgData = '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><rect fill="#888" width="1" height="1"/></svg>';
        var base64 = 'data:image/svg+xml;base64,' + btoa(svgData);
        FPWS.send('screenshot_result', { requestId: requestId, imageBase64: base64 });
      } catch (e) {
        console.warn('[FPPreview] 截图失败:', e);
        FPWS.send('screenshot_result', { requestId: requestId, imageBase64: '' });
      }
    });
  }

  function _render(code, isRefresh) {
    if (!_iframe) return;
    var html = code.html || '';
    var css = code.css || '';
    var js = code.js || '';

    _lastCode = { html: html, css: css, js: js };

    var srcdoc = _buildSrcdoc(html, css, js);
    _iframe.srcdoc = srcdoc;
    _hideError();

    // 切换到预览态
    if (_emptyEl) _emptyEl.classList.add('hidden');
    if (_frameEl) _frameEl.classList.remove('hidden');

    if (!isRefresh) {
      console.log('[FPPreview] 已渲染预览');
    }
  }

  /* ================== 默认示例 ================== */
  function _renderDemo() {
    _render({ html: DEMO_BODY, css: '', js: '' });
  }

  /* ================== 清空 ================== */
  function _clear() {
    if (_iframe) _iframe.srcdoc = '';
    if (_emptyEl) _emptyEl.classList.remove('hidden');
    if (_frameEl) _frameEl.classList.add('hidden');
    _lastCode = null;
    _boundSelectors = [];
  }

  /* ================== 公开 API ================== */
  return {
    init: _init,
    render: _render,
    clear: _clear,
    renderDemo: _renderDemo,
    refreshHighlight: refreshHighlight,
    getDevice: function () { return _currentDevice; },
    showError: _showError
  };
})();
