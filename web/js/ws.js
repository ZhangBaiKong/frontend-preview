/* ============================================
   WebSocket 客户端 — 连接 MCP Server
   自动重连（3s 间隔，最多 5 次）、连接状态指示
   ============================================ */
window.FPWS = (function () {
  var _ws = null;
  var _handlers = {};
  var _reconnectTimer = null;
  var _reconnectDelay = 3000;
  var _reconnectAttempts = 0;
  var _maxReconnects = 5;
  var _intentionalClose = false;

  function _connect() {
    // file:// 协议下不连接 WS
    if (!location.host) {
      console.warn('[FPWS] file:// 模式，跳过 WebSocket 连接');
      _updateStatus('offline');
      return;
    }

    var protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    var url = protocol + '//' + location.host;

    try {
      _ws = new WebSocket(url);
    } catch (e) {
      console.warn('[FPWS] WebSocket 创建失败:', e);
      _scheduleReconnect();
      return;
    }

    _updateStatus('connecting');

    _ws.onopen = function () {
      console.log('[FPWS] 已连接');
      _reconnectAttempts = 0;
      _updateStatus('connected');
      _emit('open');
    };

    _ws.onmessage = function (evt) {
      try {
        var msg = JSON.parse(evt.data);
        _emit(msg.type, msg.payload);
      } catch (e) {
        console.warn('[FPWS] 消息解析失败:', evt.data);
      }
    };

    _ws.onclose = function () {
      console.log('[FPWS] 连接关闭');
      _updateStatus('disconnected');
      _emit('close');
      if (!_intentionalClose) {
        _scheduleReconnect();
      }
    };

    _ws.onerror = function (err) {
      console.warn('[FPWS] 连接错误');
      _emit('error', err);
    };
  }

  function _scheduleReconnect() {
    if (_reconnectTimer) return;
    if (_reconnectAttempts >= _maxReconnects) {
      console.warn('[FPWS] 已达最大重连次数 (' + _maxReconnects + ')，停止重连');
      _updateStatus('failed');
      _emit('reconnect_failed');
      return;
    }

    _reconnectAttempts++;
    _updateStatus('reconnecting');
    console.log('[FPWS] ' + _reconnectDelay / 1000 + 's 后重连 (第 ' + _reconnectAttempts + ' 次)');

    _reconnectTimer = setTimeout(function () {
      _reconnectTimer = null;
      _connect();
    }, _reconnectDelay);
  }

  function _updateStatus(status) {
    var el = document.getElementById('wsStatus');
    if (!el) return;

    // 清除所有状态类
    el.classList.remove('connected', 'reconnecting', 'disconnected', 'failed');

    switch (status) {
      case 'connected':
        el.classList.add('connected');
        el.title = 'WebSocket 已连接';
        break;
      case 'connecting':
      case 'reconnecting':
        el.classList.add('reconnecting');
        el.title = 'WebSocket 重连中...';
        break;
      case 'disconnected':
        el.classList.add('disconnected');
        el.title = 'WebSocket 未连接';
        break;
      case 'failed':
        el.classList.add('failed');
        el.title = '无法连接到服务器，请确保 MCP Server 已启动';
        break;
      case 'offline':
        el.title = 'file:// 模式，WebSocket 不可用';
        break;
    }

    // 全局连接失败提示
    _updateConnectionBanner(status);
  }

  /* ---- 连接失败全屏提示 ---- */
  var _banner = null;

  function _updateConnectionBanner(status) {
    if (status === 'failed') {
      if (!_banner) {
        _banner = document.createElement('div');
        _banner.className = 'ws-banner';
        _banner.innerHTML = '<div class="ws-banner-icon">?</div>'
          + '<div class="ws-banner-text">无法连接到服务器</div>'
          + '<div class="ws-banner-hint">请确保 MCP Server 已启动 (<code>npm start</code>)</div>'
          + '<button class="ws-banner-btn" id="wsBannerRetry">重新连接</button>';
        document.body.appendChild(_banner);
        document.getElementById('wsBannerRetry').addEventListener('click', function () {
          _reconnectAttempts = 0;
          _removeBanner();
          _connect();
        });
        // 淡入
        requestAnimationFrame(function () { _banner.classList.add('visible'); });
      }
    } else {
      _removeBanner();
    }
  }

  function _removeBanner() {
    if (_banner) {
      _banner.remove();
      _banner = null;
    }
  }

  function _emit(type, data) {
    var list = _handlers[type];
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      try { list[i](data); } catch (e) { console.error('[FPWS] handler error:', e); }
    }
  }

  return {
    /** 启动连接 */
    connect: function () { _intentionalClose = false; _connect(); },

    /** 发送消息 */
    send: function (type, payload) {
      if (!_ws || _ws.readyState !== WebSocket.OPEN) {
        console.warn('[FPWS] 未连接，无法发送');
        return false;
      }
      _ws.send(JSON.stringify({ type: type, payload: payload }));
      return true;
    },

    /** 监听消息类型 */
    on: function (type, fn) {
      if (!_handlers[type]) _handlers[type] = [];
      _handlers[type].push(fn);
    },

    /** 移除监听 */
    off: function (type, fn) {
      if (!_handlers[type]) return;
      _handlers[type] = _handlers[type].filter(function (f) { return f !== fn; });
    },

    /** 获取连接状态 */
    isConnected: function () {
      return _ws && _ws.readyState === WebSocket.OPEN;
    },

    /** 手动重置重连 */
    resetReconnect: function () {
      _reconnectAttempts = 0;
      _intentionalClose = false;
      _removeBanner();
      if (_reconnectTimer) { clearTimeout(_reconnectTimer); _reconnectTimer = null; }
    }
  };
})();