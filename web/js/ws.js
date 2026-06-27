/* ============================================
   WebSocket 客户端 — 连接 MCP Server
   ============================================ */
window.FPWS = (function () {
  var _ws = null;
  var _handlers = {};
  var _reconnectTimer = null;
  var _reconnectDelay = 2000;

  function _connect() {
    var protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    var url = protocol + '//' + location.host;

    try {
      _ws = new WebSocket(url);
    } catch (e) {
      console.warn('[FPWS] WebSocket 创建失败:', e);
      _scheduleReconnect();
      return;
    }

    _ws.onopen = function () {
      console.log('[FPWS] 已连接');
      _updateStatus(true);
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
      _updateStatus(false);
      _emit('close');
      _scheduleReconnect();
    };

    _ws.onerror = function (err) {
      console.warn('[FPWS] 连接错误');
      _emit('error', err);
    };
  }

  function _scheduleReconnect() {
    if (_reconnectTimer) return;
    _reconnectTimer = setTimeout(function () {
      _reconnectTimer = null;
      _connect();
    }, _reconnectDelay);
  }

  function _updateStatus(connected) {
    var el = document.getElementById('wsStatus');
    if (!el) return;
    el.classList.toggle('connected', connected);
    el.title = connected ? 'WebSocket 已连接' : 'WebSocket 未连接';
  }

  function _emit(type, data) {
    var list = _handlers[type];
    if (!list) return;
    list.forEach(function (fn) { fn(data); });
  }

  return {
    /** 启动连接 */
    connect: function () { _connect(); },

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
    }
  };
})();
