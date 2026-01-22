const WebSocket = require('ws');

class WebSocketServerModule {
  constructor(options = {}) {
    this.port = options.port || 7788;
    this.server = null;
    this.clients = new Set();
    this.messageHandlers = {};
    this.onConnectionChange = null;
  }

  isRunning() {
    return this.server != null;
  }

  start() {
    if (this.server) {
      return;
    }
    console.log(`Starting WebSocket server on port ${this.port}...`);
    try {
      this.server = new WebSocket.Server({ port: this.port });

      this.server.on('connection', (ws) => {
        console.log('Client connected');
        this.clients.add(ws);
        if (this.onConnectionChange) this.onConnectionChange(this.clients.size);

        ws.on('message', (message) => {
          this.handleMessage(ws, message);
        });

        ws.on('close', () => {
          console.log('Client disconnected');
          this.clients.delete(ws);
          if (this.onConnectionChange) this.onConnectionChange(this.clients.size);
        });

        ws.on('error', (error) => {
          console.error('WebSocket client error:', error);
        });
      });

      this.server.on('error', (error) => {
        if (error.code === 'EADDRINUSE') {
          console.error(`Port ${this.port} is already in use.`);
        } else {
          console.error('WebSocket server error:', error);
        }
      });

      console.log(`WebSocket server started on port ${this.port}`);
    } catch (error) {
      console.error('Failed to start WebSocket server:', error);
    }
  }

  handleMessage(ws, messageData) {
    try {
      const message = JSON.parse(messageData);
      console.log('Received message:', message.type);
      
      if (this.messageHandlers[message.type]) {
        this.messageHandlers[message.type](message.data, ws);
      } else {
        console.warn('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Error parsing message:', error);
    }
  }

  registerHandler(type, handler) {
    this.messageHandlers[type] = handler;
  }

  setConnectionChangeCallback(callback) {
    this.onConnectionChange = callback;
  }

  sendToAll(type, data) {
    const message = JSON.stringify({ type, data });
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  stop(callback) {
    if (!this.server) {
      if (typeof callback === 'function') callback();
      return;
    }
    console.log('Stopping WebSocket server...');
    this.clients.forEach((client) => client.terminate());
    const srv = this.server;
    srv.close(() => {
      this.server = null;
      this.clients.clear();
      if (this.onConnectionChange) this.onConnectionChange(0);
      console.log('WebSocket server stopped');
      if (typeof callback === 'function') callback();
    });
  }
}

module.exports = WebSocketServerModule;
