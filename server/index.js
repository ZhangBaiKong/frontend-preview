/* ============================================
   Express + WebSocket + MCP 入口
   端口 3000
   ============================================ */
const http = require('http');
const express = require('express');
const { WebSocketServer } = require('ws');
const path = require('path');
const MCPServer = require('./mcp/server');
const previewStore = require('./sandbox/preview');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = process.env.PORT || 3000;

/* ================== 静态文件 & 中间件 ================== */

app.use(express.static(path.join(__dirname, '..', 'web')));
app.use(express.json());

/* ================== 健康检查 ================== */

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '0.1.0', wsClients: clients.size });
});

/* ================== WebSocket 客户端管理 ================== */

const clients = new Set();

/** 广播消息到所有已连接的 Web 前端 */
function broadcast(type, payload) {
  const msg = JSON.stringify({ type, payload });
  for (const client of clients) {
    if (client.readyState === 1) { // WebSocket.OPEN
      client.send(msg);
    }
  }
}

/** 发送消息到单个 WS 客户端 */
function _sendTo(ws, type, payload) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify({ type, payload }));
  }
}

/* ================== 截图回调管理 ================== */

const _screenshotCallbacks = {};

function registerScreenshotCallback(requestId, cb) {
  _screenshotCallbacks[requestId] = cb;
}

function unregisterScreenshotCallback(requestId) {
  delete _screenshotCallbacks[requestId];
}

/* ================== 共享状态 ================== */

const sharedState = {
  broadcast,
  getUserEdits: () => previewStore.getUserEdits(),
  registerScreenshotCallback,
  unregisterScreenshotCallback
};

/* ================== MCP Server 初始化 ================== */

const mcp = new MCPServer(sharedState);

// HTTP POST 传输
mcp.registerRoutes(app);

// stdio 传输（当通过 --stdio 启动时）
if (process.argv.includes('--stdio')) {
  mcp.startStdio();
  // stdio 模式不启动 HTTP 服务
  // 但仍允许 WS 连接用于测试
}

/* ================== WebSocket 连接处理 ================== */

wss.on('connection', (ws) => {
  clients.add(ws);
  console.log(`[WS] 客户端已连接 (共 ${clients.size})`);

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data);
      _handleWSMessage(ws, msg);
    } catch (err) {
      console.warn('[WS] 消息解析失败:', err.message);
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
    console.log(`[WS] 客户端断开 (剩余 ${clients.size})`);
  });

  ws.on('error', (err) => {
    console.warn('[WS] 错误:', err.message);
  });
});

function _handleWSMessage(ws, msg) {
  const { type, payload, requestId } = msg;
  console.log('[WS] 收到消息:', type);

  switch (type) {

    /* ---- 全部发送 ---- */
    case 'batch_modifications': {
      const mods = payload.modifications || [];
      console.log(`[WS] 全部发送：收到 ${mods.length} 个修改`);

      // 暂存用户编辑供 MCP get_user_edits 使用
      previewStore.setUserEdits(mods);

      // 模拟 1.5s AI 处理延迟
      setTimeout(() => {
        const ids = mods.map(m => m.id);
        _sendTo(ws, 'batch_applied', { ids });
        console.log(`[WS] 全部发送：已返回 ${ids.length} 个确认`);
      }, 1500);
      break;
    }

    /* ---- 顺序发送 ---- */
    case 'sequential_modification': {
      const mod = payload.modification;
      const hasMore = payload.hasMore;
      console.log(`[WS] 顺序发送：处理 "${mod.label}"，还有后续: ${hasMore}`);

      // 追加到用户编辑列表
      const edits = previewStore.getUserEdits();
      const idx = edits.findIndex(e => e.id === mod.id);
      if (idx === -1) edits.push(mod);
      else edits[idx] = mod;
      previewStore.setUserEdits(edits);

      // 模拟 1.5s AI 处理延迟
      setTimeout(() => {
        _sendTo(ws, 'single_applied', { id: mod.id, nextAvailable: hasMore });
        console.log(`[WS] 顺序发送：已确认 "${mod.label}"`);
      }, 1500);
      break;
    }

    /* ---- 兼容旧协议 ---- */
    case 'user_edits': {
      previewStore.setUserEdits(payload.modifications || []);
      broadcast('edit_received', { count: (payload.modifications || []).length });
      console.log(`[WS] 收到 ${(payload.modifications || []).length} 个修改`);
      break;
    }

    /* ---- 前端返回截图 ---- */
    case 'screenshot_result': {
      const cb = _screenshotCallbacks[requestId || payload.requestId];
      if (cb) {
        cb(payload.imageBase64 || '');
        delete _screenshotCallbacks[requestId || payload.requestId];
      }
      break;
    }

    default:
      console.log('[WS] 未处理的消息类型:', type);
  }
}

/* ================== 启动服务 ================== */

// 不在 --stdio 模式下才打印 HTTP 启动信息
if (!process.argv.includes('--stdio')) {
  server.listen(PORT, () => {
    console.log(`[Server] 前端预览服务已启动`);
    console.log(`[Server] 前端页面: http://localhost:${PORT}`);
    console.log(`[Server] WebSocket: ws://localhost:${PORT}`);
    console.log(`[Server] MCP (HTTP): http://localhost:${PORT}/mcp`);
  });
} else {
  // stdio 模式仍监听端口用于 WS 连接
  server.listen(PORT, () => {
    console.error(`[Server] MCP stdio 模式 + WS 端口 ${PORT}`);
  });
}

/* ================== 导出 ================== */

module.exports = { broadcast, clients, mcp, sharedState };