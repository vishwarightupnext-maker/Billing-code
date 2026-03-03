const WebSocket = require("ws");

class WebSocketManager {
  constructor() {
    this.clients = new Set();
    this.lastScannedProduct = null;
  }

  start(server) {
    this.wss = new WebSocket.Server({ server });

    this.wss.on("connection", (ws) => {
      console.log("🔗 WebSocket connected");

      this.clients.add(ws);

      ws.on("close", () => {
        console.log("❌ WebSocket disconnected");
        this.clients.delete(ws);
      });

      // Send last product to new connection
      if (this.lastScannedProduct) {
        ws.send(
          JSON.stringify({
            event: "scanned_product",
            product: this.lastScannedProduct,
          })
        );
      }
    });

    console.log("📡 WebSocket server running without dbName/deviceId");
  }

  sendScannedProduct(product) {
    this.lastScannedProduct = product;

    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(
          JSON.stringify({
            event: "scanned_product",
            product,
          })
        );
      }
    });
  }
  // ✅ RESET EVENT (NEW)
  resetScannedProduct() {
    this.lastScannedProduct = null;

    this.broadcast({
      event: "reset_scanned_product",
    });
  }
  // 🔁 COMMON BROADCAST
  broadcast(payload) {
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(payload));
      }
    });
  }
}

module.exports = new WebSocketManager();
