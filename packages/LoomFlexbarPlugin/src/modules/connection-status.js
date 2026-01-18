class ConnectionStatus {
  constructor() {
    this.connectionCount = 0;
    this.onStatusChange = null;
  }

  updateConnectionCount(count) {
    const wasConnected = this.isConnected();
    this.connectionCount = count;
    const isConnected = this.isConnected();

    console.log(`Connection count updated: ${this.connectionCount}`);

    if (wasConnected !== isConnected) {
      console.log(`Connection status changed: ${isConnected ? 'Connected' : 'Disconnected'}`);
      if (this.onStatusChange) {
        this.onStatusChange(isConnected);
      }
    }
  }

  isConnected() {
    return this.connectionCount > 0;
  }

  setStatusChangeCallback(callback) {
    this.onStatusChange = callback;
  }
}

module.exports = ConnectionStatus;
