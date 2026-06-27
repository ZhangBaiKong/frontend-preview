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

      // 处理用户编辑消息
      if (msg.type === 'user_edits') {
        // 广播给所有连接的客户端（用于多端同步）
        broadcast('edit_received', { count: msg.payload.modifications.length });

        // 这里后续会对接 MCP Agent 处理逻辑
        console.log(`[WS] 收到 ${msg.payload.modifications.length} 个修改，模式: ${msg.payload.mode}`);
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
