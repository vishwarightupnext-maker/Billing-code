const express = require("express");
const http = require("http");
const cors = require("cors");
const path = require("path");
const os = require("os");
require("dotenv").config();

const WebSocketManager = require("./src/webSocket/webSocket");

// Routes
const authRoutes = require("./src/routes/authRoutes");
const profileroutes = require("./src/routes/companyProfileRoutes");
const categoryRoutes = require("./src/routes/categoryRoutes");
const productRoutes = require("./src/routes/productRoutes");
const invoiceRoutes = require("./src/routes/invoiceRoutes");
const customerRoutes = require("./src/routes/customerRoutes");
const inventoryRoutes = require("./src/routes/inventoryRoutes");
const whatsappRoutes = require("./src/routes/whatsappRoutes");
const subscriptionRazerpayTenantRoutes = require("./src/routes/subscriptionRazerpayTenantRoutes");
const barcodeGeratorRoutes = require("./src/routes/barcodeGeratorRoutes");
const receiptRoutes = require("./src/routes/receiptRoutes");

const app = express();
const server = http.createServer(app); // HTTP + WS combined

// -------------------------------
//  MIDDLEWARES
// -------------------------------
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// -------------------------------
//  ROUTES
// -------------------------------
app.use("/auth", authRoutes);
app.use("/profile", profileroutes);
app.use("/categories", categoryRoutes);
app.use("/products", productRoutes);
app.use("/customers", customerRoutes);
app.use("/invoices", invoiceRoutes);
app.use("/inventory", inventoryRoutes);
app.use("/whatsapp", whatsappRoutes);
app.use("/subscription", subscriptionRazerpayTenantRoutes);
app.use("/barcode", barcodeGeratorRoutes);
app.use("/receipt", receiptRoutes);
// -------------------------------
//  STATIC UPLOADS
// -------------------------------
const baseUploadDir = path.join(
  process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"),
  "RightupNext Billing Software",
  "uploads"
);

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// -------------------------------
//  TEST ROUTE
// -------------------------------
app.get("/", (req, res) => {
  res.send("Server is running...");
});

// -------------------------------
//  GET LOCAL IP
// -------------------------------
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address; // 192.168.x.x
      }
    }
  }
  return "localhost";
}

// -------------------------------
//  START WEBSOCKET
// -------------------------------
WebSocketManager.start(server);

// -------------------------------
//  START SERVER
// -------------------------------
const port = process.env.PORT || 5005;

// server.listen(port, "0.0.0.0", () => {
//   const localIP = getLocalIP();

//   console.log("🚀 Server running");
//   console.log(`🌐 Local:    http://localhost:${port}`);
//   console.log(`📡 Network:  http://${localIP}:${port}`); // ✔ FIXED
// });
server.listen(port, () => {
  console.log("🚀 Server running");
  console.log(`🌐 Local: http://localhost:${port}`);
});
// pkg server.js --targets node18-win-x64 --output dist/billing-backend.exe --assets ".env"
