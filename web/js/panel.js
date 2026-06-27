/* ============================================
   右侧面板 — Tab 切换、代码编辑、属性面板、编辑面板
   ============================================ */
window.FPPanel = (function () {

  var _currentCode = { html: '', css: '', js: '' };
  var _editHistory = [];  // 编辑面板历史

  /* ================== 初始化 ================== */
  function _init() {
    _initTabs();
    _initCodePane();
    _initEditPane();
    _initPropsPane();
    console.log('[FPPanel] 已初始化');
  }

  /* ================== Tab 切换 ================== */
  function _initTabs() {
    var tabContainer = document.querySelector('.panel-tabs');
    var content = document.getElementById('panelContent');
    if (!tabContainer || !content) return;

    tabContainer.addEventListener('click', function (e) {
      var btn = e.target.closest('.panel-tab');
      if (!btn) return;
      var tabName = btn.dataset.tab;

      tabContainer.querySelectorAll('.panel-tab').forEach(function (t) {
        t.classList.remove('active');
      });
      btn.classList.add('active');

      content.querySelectorAll('.panel-pane').forEach(function (p) {
        p.classList.toggle('active', p.dataset.pane === tabName);
      });
    });
  }

  /* ================== 代码面板 ================== */
  function _initCodePane() {
    var pane = document.querySelector('[data-pane="code"]');
    if (!pane) return;

    pane.innerHTML = ''
      + '<div class="code-editor">'
      +   '<div class="code-editor-toolbar">'
      +     '<span class="code-editor-label">代码编辑器</span>'
      +     '<button class="btn btn-primary btn-sm" id="btnApplyCode">应用 (Ctrl+Enter)</button>'
      +   '</div>'
      +   '<div class="code-editor-wrap">'
      +     '<div class="code-line-numbers" id="codeLineNumbers"></div>'
      +     '<textarea class="code-textarea" id="codeTextarea" spellcheck="false" placeholder="等待 AI 生成代码…"></textarea>'
      +   '</div>'
      + '</div>';

    // 应用按钮
    var btnApply = document.getElementById('btnApplyCode');
    if (btnApply) {
      btnApply.addEventListener('click', _applyCode);
    }

    // Ctrl+Enter
    var textarea = document.getElementById('codeTextarea');
    if (textarea) {
      textarea.addEventListener('keydown', function (e) {
        if (e.ctrlKey && e.key === 'Enter') {
          e.preventDefault();
          _applyCode();
        }
      });
      // 同步行号
      textarea.addEventListener('scroll', _syncLineNumbers);
      textarea.addEventListener('input', _updateLineNumbers);
    }
  }

  function _updateLineNumbers() {
    var textarea = document.getElementById('codeTextarea');
    var lineNumEl = document.getElementById('codeLineNumbers');
    if (!textarea || !lineNumEl) return;

    var lines = textarea.value.split('\n');
    var html = '';
    for (var i = 1; i <= lines.length; i++) {
      html += '<span class="ln">' + i + '</span>';
    }
    lineNumEl.innerHTML = html;
  }

  function _syncLineNumbers() {
    var textarea = document.getElementById('codeTextarea');
    var lineNumEl = document.getElementById('codeLineNumbers');
    if (!textarea || !lineNumEl) return;
    lineNumEl.scrollTop = textarea.scrollTop;
  }

  /**
   * 高亮指定行号（accent 左边框 + 半透明背景）
   * @param {number} lineNo 1-based 行号，传 0 或不传则清除
   */
  function highlightLine(lineNo) {
    var lineNumEl = document.getElementById('codeLineNumbers');
    if (!lineNumEl) return;
    lineNumEl.querySelectorAll('.ln').forEach(function (el) {
      el.classList.remove('highlighted');
    });
    if (lineNo > 0) {
      var target = lineNumEl.querySelector('.ln:nth-child(' + lineNo + ')');
      if (target) {
        target.classList.add('highlighted');
        // 滚动到可视区域
        target.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function _applyCode() {
    var textarea = document.getElementById('codeTextarea');
    if (!textarea) return;
    var val = textarea.value.trim();
    if (!val) return;

    // 尝试按 <!-- CSS --> 和 <!-- JS --> 标记拆分
    var htmlPart = val, cssPart = '', jsPart = '';
    var cssMatch = val.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
    var jsMatch = val.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
    if (cssMatch) {
      cssPart = cssMatch[1];
      htmlPart = val.replace(cssMatch[0], '');
    }
    if (jsMatch) {
      jsPart = jsMatch[1];
      htmlPart = htmlPart.replace(jsMatch[0], '');
    }

    _currentCode = { html: htmlPart.trim(), css: cssPart, js: jsPart };
    FPPreview.render(_currentCode);
    console.log('[FPPanel] 代码已应用');
  }

  /**
   * 更新代码面板内容
   * @param {object} code { html, css, js }
   */
  function setCodeContent(code) {
    _currentCode = {
      html: code.html || '',
      css: code.css || '',
      js: code.js || ''
    };
    var textarea = document.getElementById('codeTextarea');
    if (!textarea) return;

    var full = '';
    if (_currentCode.css) full += '<style>\n' + _currentCode.css + '\n</style>\n\n';
    full += _currentCode.html;
    if (_currentCode.js) full += '\n\n<script>\n' + _currentCode.js + '\n<\/script>';

    textarea.value = full;
    _updateLineNumbers();
  }

  /* ================== 编辑面板 ================== */
  function _initEditPane() {
    var pane = document.querySelector('[data-pane="edit"]');
    if (!pane) return;

    pane.innerHTML = ''
      + '<div class="edit-panel">'
      +   '<div class="edit-input-area">'
      +     '<textarea class="edit-textarea" id="editTextarea" rows="3" placeholder="输入自然语言修改指令，如：把按钮颜色改为蓝色"></textarea>'
      +     '<button class="btn btn-primary" id="btnEditSend">发送指令</button>'
      +   '</div>'
      +   '<div class="edit-history">'
      +     '<div class="edit-history-title">历史指令</div>'
      +     '<div class="edit-history-list" id="editHistoryList">'
      +       '<div class="edit-history-empty">暂无历史指令</div>'
      +     '</div>'
      +   '</div>'
      + '</div>';

    var btnSend = document.getElementById('btnEditSend');
    if (btnSend) {
      btnSend.addEventListener('click', _handleEditSend);
    }

    var textarea = document.getElementById('editTextarea');
    if (textarea) {
      textarea.addEventListener('keydown', function (e) {
        if (e.ctrlKey && e.key === 'Enter') {
          e.preventDefault();
          _handleEditSend();
        }
      });
    }
  }

  function _handleEditSend() {
    var textarea = document.getElementById('editTextarea');
    if (!textarea) return;
    var text = textarea.value.trim();
    if (!text) return;

    // 加入修改线
    FPStore.addMod({
      label: text,
      status: FPStore.STATUS.PENDING
    });

    // 记录历史
    _editHistory.unshift({ text: text, time: new Date() });
    _renderEditHistory();

    textarea.value = '';
    console.log('[FPPanel] 指令已发送:', text);
  }

  function _renderEditHistory() {
    var list = document.getElementById('editHistoryList');
    if (!list) return;

    if (_editHistory.length === 0) {
      list.innerHTML = '<div class="edit-history-empty">暂无历史指令</div>';
      return;
    }

    var html = '';
    for (var i = 0; i < _editHistory.length; i++) {
      var item = _editHistory[i];
      var timeStr = item.time.getHours().toString().padStart(2, '0') + ':'
        + item.time.getMinutes().toString().padStart(2, '0');
      html += '<div class="edit-history-item">'
        + '<span class="edit-history-time">' + timeStr + '</span>'
        + '<span class="edit-history-text">' + _escapeHtml(item.text) + '</span>'
        + '</div>';
    }
    list.innerHTML = html;
  }

  /* ================== 属性面板 ================== */
  var _selectedEl = null;       // 选中的 iframe 内元素引用
  var _selectedInfo = null;     // 选中元素的基本信息

  function _initPropsPane() {
    // 监听 iframe 内元素选中事件
    window.addEventListener('message', function (e) {
      var data = e.data;
      if (!data || data.type !== 'element_select') return;
      _handleElementSelect(data);
    });
  }

  function _handleElementSelect(info) {
    _selectedInfo = info;
    _renderPropsPanel(info);
    // 切换到属性 tab
    _switchToTab('attr');
    // 在代码面板中高亮匹配的行
    _highlightElementLine(info);
  }

  /**
   * 根据选中元素信息，在代码编辑器中查找并高亮对应行
   */
  function _highlightElementLine(info) {
    var textarea = document.getElementById('codeTextarea');
    if (!textarea) return;
    var code = textarea.value;
    var lines = code.split('\n');
    // 尝试用 outerHTML 片段匹配代码行
    var needle = (info.outerHTML || '').slice(0, 80).trim();
    if (!needle) { highlightLine(0); return; }
    // 取 needle 第一个标签名或关键属性作为搜索词
    var keyword = info.tagName || '';
    if (info.className) keyword = info.className.split(/\s+/)[0];
    if (info.id) keyword = info.id;
    if (!keyword) { highlightLine(0); return; }
    // 从后往前查找，优先匹配最近的行
    var found = 0;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].indexOf(keyword) !== -1) {
        found = i + 1; // 1-based
        break;
      }
    }
    highlightLine(found);
  }

  function _switchToTab(tabName) {
    var tabContainer = document.querySelector('.panel-tabs');
    var content = document.getElementById('panelContent');
    if (!tabContainer || !content) return;

    tabContainer.querySelectorAll('.panel-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === tabName);
    });
    content.querySelectorAll('.panel-pane').forEach(function (p) {
      p.classList.toggle('active', p.dataset.pane === tabName);
    });
  }

  function _renderPropsPanel(info) {
    var pane = document.querySelector('[data-pane="attr"]');
    if (!pane) return;

    // 尝试从 iframe 获取 computedStyle
    var iframe = document.getElementById('previewIframe');
    var styles = {};
    var textContent = '';

    if (iframe && iframe.contentDocument) {
      var selector = _buildSelector(info);
      var el = null;
      try {
        el = iframe.contentDocument.querySelector(selector);
      } catch (e) { /* invalid selector */ }

      if (el) {
        _selectedEl = el;
        var cs = iframe.contentWindow.getComputedStyle(el);
        styles = {
          'font-size':      cs.fontSize || '',
          'font-weight':    cs.fontWeight || '',
          'color':          cs.color || '',
          'line-height':    cs.lineHeight || '',
          'text-align':     cs.textAlign || '',
          'width':          cs.width || '',
          'height':         cs.height || '',
          'padding':        cs.padding || '',
          'margin':         cs.margin || '',
          'border-radius':  cs.borderRadius || '',
          'background-color': cs.backgroundColor || '',
          'opacity':        cs.opacity || ''
        };
        textContent = (el.textContent || '').trim().slice(0, 200);
      }
    }

    pane.innerHTML = ''
      + '<div class="props-panel">'
      // 元素信息头部
      + '<div class="props-header">'
      +   '<span class="props-tag">' + _escapeHtml(info.tagName || '?') + '</span>'
      +   (info.className ? '<span class="props-class">' + _escapeHtml(info.className) + '</span>' : '')
      +   (info.id ? '<span class="props-id">#' + _escapeHtml(info.id) + '</span>' : '')
      + '</div>'
      // 内容
      + _propsGroup('内容', [
          { label: 'text', value: textContent, type: 'readonly' }
        ])
      // 排版
      + _propsGroup('排版', [
          { label: 'font-size',     value: styles['font-size'],     type: 'text',   prop: 'font-size' },
          { label: 'font-weight',   value: styles['font-weight'],   type: 'text',   prop: 'font-weight' },
          { label: 'color',         value: styles['color'],         type: 'text',   prop: 'color' },
          { label: 'line-height',   value: styles['line-height'],   type: 'text',   prop: 'line-height' },
          { label: 'text-align',    value: styles['text-align'],    type: 'text',   prop: 'text-align' }
        ])
      // 尺寸
      + _propsGroup('尺寸', [
          { label: 'width',   value: styles['width'],   type: 'text', prop: 'width' },
          { label: 'height',  value: styles['height'],  type: 'text', prop: 'height' }
        ])
      // 间距
      + _propsGroup('间距', [
          { label: 'padding', value: styles['padding'], type: 'readonly' },
          { label: 'margin',  value: styles['margin'],  type: 'readonly' }
        ])
      // 边框
      + _propsGroup('边框', [
          { label: 'border-radius', value: styles['border-radius'], type: 'text', prop: 'border-radius' }
        ])
      // 背景
      + _propsGroup('背景', [
          { label: 'background-color', value: _rgbToHex(styles['background-color']), type: 'color', prop: 'background-color' }
        ])
      // 效果
      + _propsGroup('效果', [
          { label: 'opacity', value: styles['opacity'], type: 'range', prop: 'opacity', min: '0', max: '1', step: '0.05' }
        ])
      + '</div>';

    // 绑定属性修改事件
    _bindPropEvents();
  }

  function _propsGroup(title, items) {
    var html = '<div class="props-group">'
      + '<div class="props-group-title">' + title + '</div>';
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      html += '<div class="props-row">'
        + '<label class="props-label">' + it.label + '</label>';

      if (it.type === 'readonly') {
        html += '<span class="props-value-readonly">' + _escapeHtml(it.value || '—') + '</span>';
      } else if (it.type === 'text') {
        html += '<input type="text" class="props-input" data-prop="' + it.prop + '" value="' + _escapeHtml(it.value || '') + '">';
      } else if (it.type === 'color') {
        html += '<div class="props-color-wrap">'
          + '<input type="color" class="props-color" data-prop="' + it.prop + '" value="' + (it.value || '#000000') + '">'
          + '<span class="props-color-hex">' + _escapeHtml(it.value || '') + '</span>'
          + '</div>';
      } else if (it.type === 'range') {
        html += '<div class="props-range-wrap">'
          + '<input type="range" class="props-range" data-prop="' + it.prop + '" min="' + (it.min||'0') + '" max="' + (it.max||'1') + '" step="' + (it.step||'0.01') + '" value="' + (it.value||'1') + '">'
          + '<span class="props-range-val">' + (it.value||'1') + '</span>'
          + '</div>';
      }

      html += '</div>';
    }
    html += '</div>';
    return html;
  }

  function _bindPropEvents() {
    var pane = document.querySelector('[data-pane="attr"]');
    if (!pane) return;

    // text input 变化
    pane.addEventListener('change', function (e) {
      var input = e.target;
      var prop = input.dataset.prop;
      if (!prop || !_selectedEl) return;

      if (input.classList.contains('props-input')) {
        _applyProp(prop, input.value);
      } else if (input.classList.contains('props-color')) {
        _applyProp(prop, input.value);
        // 同步 hex 显示
        var hex = input.closest('.props-color-wrap').querySelector('.props-color-hex');
        if (hex) hex.textContent = input.value;
      } else if (input.classList.contains('props-range')) {
        _applyProp(prop, input.value);
        var val = input.closest('.props-range-wrap').querySelector('.props-range-val');
        if (val) val.textContent = input.value;
      }
    });

    // range 滑块实时更新
    pane.addEventListener('input', function (e) {
      var input = e.target;
      if (!input.classList.contains('props-range')) return;
      var val = input.closest('.props-range-wrap').querySelector('.props-range-val');
      if (val) val.textContent = input.value;
    });
  }

  function _applyProp(prop, value) {
    if (!_selectedEl) return;

    // 直接修改 iframe 内元素的 style
    _selectedEl.style.setProperty(prop, value);

    // 在修改线中自动生成标签
    FPStore.addMod({
      label: '设置 ' + prop + ' 为 ' + value,
      status: FPStore.STATUS.PENDING
    });

    console.log('[FPPanel] 属性已修改:', prop, '=', value);
  }

  /* ================== 工具函数 ================== */
  function _buildSelector(info) {
    if (info.id) return '#' + info.id;
    if (info.className) {
      // 取第一个 class
      var cls = info.className.split(/\s+/)[0];
      if (cls) return info.tagName.toLowerCase() + '.' + cls;
    }
    return info.tagName ? info.tagName.toLowerCase() : '*';
  }

  function _rgbToHex(rgb) {
    if (!rgb || rgb === 'transparent' || rgb === 'rgba(0, 0, 0, 0)') return '#000000';
    var match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!match) return rgb;
    var r = parseInt(match[1]), g = parseInt(match[2]), b = parseInt(match[3]);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function _escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ================== 公开 API ================== */
  return {
    init: _init,
    setCodeContent: setCodeContent,
    highlightLine: highlightLine
  };
})();
