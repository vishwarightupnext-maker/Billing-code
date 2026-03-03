const express = require("express");
const router = express.Router();
const barcodeController = require("../controller/barcodeController");
const checkSubscriptionExpiry = require("../middleware/checkSubscriptionExpiry");
const { decryptMiddleware, wrapEncryptedHandler } = require('../middleware/encryption');

const isEncryptionEnabled = process.env.ENCRYPTION_ENABLED === 'true';

// Utility to wrap encryption
const withEncryption = (handler) =>
  isEncryptionEnabled
    ? [decryptMiddleware, wrapEncryptedHandler(handler)]
    : [handler];

// Apply subscription check globally
// router.use(checkSubscriptionExpiry);

// Routes
router.get(
  "/create-barcode/:productId",
  ...withEncryption(barcodeController.generateBarcode)
);

// router.get(
//   "/image-barcode/:productId",
//   ...withEncryption(barcodeController.getProductBarcodeImage)
// );

router.post(
  "/post-scan-product",
  barcodeController.scanProductByBarcode
);

router.post(
  "/reset-scanned-product",
  ...withEncryption(barcodeController.resetScannedProduct)
);

// router.put(
//   "/update-barcodes",
//   ...withEncryption(barcodeController.updateAllBarcodeIds)
// );

module.exports = router;
