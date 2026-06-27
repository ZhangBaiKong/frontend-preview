/* ============================================
   Express + WebSocket 入口，端口 3000
   ============================================ */
const http = require('http');
const express = require('express');
const { WebSocketServer } = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = process.env.PORT || 3000;

// 静态文件：前端 Web 应用
app.use(express.static(path.join(__dirname, '..', 'web')));

// JSON body 解析
app.use(express.json());

// 简单健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '0.1.0' });
});

// WebSocket 连接处理
const clients = new Set();

wss.on('connection', (ws) => {
  clients.add(ws);
  console.log(`[WS] 客户端已连接 (共 ${clients.size})`);

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data);
      console.log('[WS] 收到消息:', msg.type);

      switch (msg.type) {
        case 'batch_modifications':
          _handleBatchModifications(ws, msg.payload);
          break;

        case 'sequential_modification':
          _handleSequentialModification(ws, msg.payload);
          break;

        case 'user_edits':
          // 兼容旧协议
          broadcast('edit_received', { count: msg.payload.modifications.length });
          console.log(`[WS] 收到 ${msg.payload.modifications.length} 个修改，模式: ${msg.payload.mode}`);
          break;

        default:
          console.log('[WS] 未处理的消息类型:', msg.type);
      }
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

/**
 * 处理全部发送：模拟 AI 处理延迟后批量返回
 */
function _handleBatchModifications(ws, payload) {
  const mods = payload.modifications || [];
  console.log(`[WS] 全部发送：收到 ${mods.length} 个修改`);

  // 模拟 1.5 秒 AI 处理延迟
  setTimeout(() => {
    const ids = mods.map(m => m.id);
    _sendTo(ws, 'batch_applied', { ids: ids });
    console.log(`[WS] 全部发送：已返回 ${ids.length} 个确认`);
  }, 1500);
}

/**
 * 处理顺序发送：模拟 AI 处理后返回单条确认
 */
function _handleSequentialModification(ws, payload) {
  const mod = payload.modification;
  const hasMore = payload.hasMore;
  console.log(`[WS] 顺序发送：处理 "${mod.label}"，还有后续: ${hasMore}`);

  // 模拟 1.5 秒 AI 处理延迟
  setTimeout(() => {
    _sendTo(ws, 'single_applied', { id: mod.id, nextAvailable: hasMore });
    console.log(`[WS] 顺序发送：已确认 "${mod.label}"`);
  }, 1500);
}

function _sendTo(ws, type, payload) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify({ type, payload }));
  }
}

function broadcast(type, payload) {
  const msg = JSON.stringify({ type, payload });
  for (const client of clients) {
    if (client.readyState === 1) { // WebSocket.OPEN
      client.send(msg);
    }
  }
}

// 导出 broadcast 供 MCP 模块使用
module.exports = { broadcast, clients };

// 启动服务
server.listen(PORT, () => {
  console.log(`[Server] 前端预览服务已启动`);
  console.log(`[Server] 前端页面: http://localhost:${PORT}`);
  console.log(`[Server] WebSocket: ws://localhost:${PORT}`);
});