/* ============================================
   添加标签弹窗
   ============================================ */
window.FPModal = (function () {
  var _overlay = null;
  var _form = null;
  var _inputLabel = null;
  var _textareaDetail = null;
  var _bindDisplay = null;      // 绑定区域显示容器
  var _bindPlaceholder = null;  // 绑定占位提示
  var _bindChip = null;         // 绑定 chip
  var _currentBind = '';        // 当前绑定的选择器

  /* ================== 初始化 ================== */
  function init() {
    _createDOM();
    _bindEvents();
    console.log('[FPModal] 已初始化');
  }

  /* ================== 创建 DOM ================== */
  function _createDOM() {
    _overlay = document.createElement('div');
    _overlay.className = 'modal-overlay';
    _overlay.innerHTML = ''
      + '<div class="modal-card">'
      +   '<div class="modal-header">'
      +     '<span class="modal-title">添加修改</span>'
      +     '<button class="modal-close" data-action="close">&times;</button>'
      +   '</div>'
      +   '<div class="modal-body">'
      +     '<div class="form-group">'
      +       '<label class="form-label">绑定元素 <span class="form-optional">可选</span></label>'
      +       '<div class="bind-area" id="bindArea">'
      +         '<div class="bind-placeholder" id="bindPlaceholder">'
      +           '<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1v12M1 7h12" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>'
      +           '<span>在预览区点击元素来绑定</span>'
      +         '</div>'
      +         '<div class="bind-chip hidden" id="bindChip">'
      +           '<span class="bind-chip-icon">&#9678;</span>'
      +           '<span class="bind-chip-text" id="bindChipText"></span>'
      +           '<button class="bind-chip-remove" data-action="clearBind" title="移除绑定">&times;</button>'
      +         '</div>'
      +       '</div>'
      +     '</div>'
      +     '<div class="form-group">'
      +       '<label class="form-label" for="modLabel">修改描述 <span class="form-required">*</span></label>'
      +       '<input type="text" class="form-input" id="modLabel" placeholder="描述你要做的修改…" autocomplete="off">'
      +     '</div>'
      +     '<div class="form-group">'
      +       '<label class="form-label" for="modDetail">详细说明 <span class="form-optional">可选</span></label>'
      +       '<textarea class="form-textarea" id="modDetail" rows="3" placeholder="补充更多细节…"></textarea>'
      +     '</div>'
      +   '</div>'
      +   '<div class="modal-footer">'
      +     '<button class="btn" data-action="close">取消</button>'
      +     '<button class="btn btn-primary" data-action="confirm">确认添加</button>'
      +   '</div>'
      + '</div>';

    document.body.appendChild(_overlay);

    // 缓存引用
    _form = _overlay.querySelector('.modal-card');
    _inputLabel = _overlay.querySelector('#modLabel');
    _textareaDetail = _overlay.querySelector('#modDetail');
    _bindDisplay = _overlay.querySelector('#bindArea');
    _bindPlaceholder = _overlay.querySelector('#bindPlaceholder');
    _bindChip = _overlay.querySelector('#bindChip');
  }

  /* ================== 绑定事件 ================== */
  function _bindEvents() {
    // 点击遮罩层关闭
    _overlay.addEventListener('click', function (e) {
      if (e.target === _overlay) close();
    });

    // 按钮委托
    _overlay.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn) return;
      var action = btn.dataset.action;

      if (action === 'close') {
        close();
      } else if (action === 'confirm') {
        _handleConfirm();
      } else if (action === 'clearBind') {
        _clearBind();
      }
    });

    // 绑定区域点击 → 模拟选中
    _bindDisplay.addEventListener('click', function (e) {
      if (e.target.closest('[data-action]')) return;
      if (_currentBind) return; // 已有绑定，不重复
      _simulateBind();
    });

    // ESC 关闭
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && _overlay.classList.contains('active')) {
        close();
      }
    });
  }

  /* ================== 模拟绑定 ================== */
  function _simulateBind() {
    // 模拟：生成一个随机选择器
    var selectors = ['.btn-login', '.card', 'h1', '.nav-item', '.hero', '.footer', 'input[type=text]'];
    var sel = selectors[Math.floor(Math.random() * selectors.length)];
    _setBind(sel);
  }

  function _setBind(selector) {
    _currentBind = selector;
    _bindPlaceholder.classList.add('hidden');
    _bindChip.classList.remove('hidden');
    _overlay.querySelector('#bindChipText').textContent = selector;
  }

  function _clearBind() {
    _currentBind = '';
    _bindPlaceholder.classList.remove('hidden');
    _bindChip.classList.add('hidden');
    _overlay.querySelector('#bindChipText').textContent = '';
  }

  /* ================== 确认添加 ================== */
  function _handleConfirm() {
    var label = _inputLabel.value.trim();
    if (!label) {
      _inputLabel.classList.add('form-input--error');
      _inputLabel.focus();
      setTimeout(function () { _inputLabel.classList.remove('form-input--error'); }, 1500);
      return;
    }

    var detail = _textareaDetail.value.trim();

    FPStore.addMod({
      label: label,
      detail: detail,
      bindSelector: _currentBind,
      status: FPStore.STATUS.PENDING
    });

    close();
  }

  /* ================== 打开 / 关闭 ================== */
  function open() {
    _reset();
    _overlay.classList.add('active');
    setTimeout(function () { _inputLabel.focus(); }, 300);
  }

  function close() {
    _overlay.classList.remove('active');
  }

  function _reset() {
    _inputLabel.value = '';
    _textareaDetail.value = '';
    _clearBind();
    _inputLabel.classList.remove('form-input--error');
  }

  return {
    init: init,
    open: open,
    close: close
  };
})();
