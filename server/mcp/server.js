/* ============================================
   MCP 协议实现（initialize / tools/list / tools/call）
   ============================================ */

const { toolDefinitions, handleToolCall } = require('./tools');

/**
 * 简易 MCP Server（基于 HTTP POST）
 * MVP 阶段不引入完整 SDK，手动实现核心协议
 */
class MCPServer {
  constructor(broadcastFn) {
    this.broadcast = broadcastFn;
    this._userEdits = [];
  }

  /**
   * 注册 Express 路由
   */
  registerRoutes(app) {
    // MCP 协议入口
    app.post('/mcp', (req, res) => {
      const message = req.body;
      this._handleMessage(message, res);
    });

    // MCP SSE 通知端点（预留）
    app.get('/mcp/events', (req, res) => {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      });
      res.write('data: {"type":"connected"}\n\n');
    });
  }

  _handleMessage(message, res) {
    const { method, params, id } = message;

    switch (method) {
      case 'initialize':
        return this._respond(res, id, {
          protocolVersion: '2024-11-05',
          capabilities: {
            tools: { listChanged: false }
          },
          serverInfo: {
            name: 'frontend-preview',
            version: '0.1.0'
          }
        });

      case 'tools/list':
        return this._respond(res, id, {
          tools: toolDefinitions
        });

      case 'tools/call': {
        const { name, arguments: args } = params;
        try {
          const result = handleToolCall(name, args || {}, this.broadcast);
          return this._respond(res, id, {
            content: [{ type: 'text', text: JSON.stringify(result) }]
          });
        } catch (err) {
          return this._respond(res, id, {
            content: [{ type: 'text', text: JSON.stringify({ error: err.message }) }],
            isError: true
          });
        }
      }

      case 'notifications/initialized':
        // 客户端初始化完成通知，无需响应
        return;

      default:
        return this._respond(res, id, {
          error: { code: -32601, message: '未知方法: ' + method }
        });
    }
  }

  _respond(res, id, result) {
    res.json({ jsonrpc: '2.0', id, result });
  }

  /** 设置用户编辑数据（由 WebSocket 模块调用） */
  setUserEdits(edits) {
    this._userEdits = edits;
  }
}

module.exports = MCPServer;
