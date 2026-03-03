const express = require("express");
const router = express.Router();
const whatsappController = require("../controller/WhatsappPdfSendController");
const {
  decryptMiddleware,
  wrapEncryptedHandler,
} = require("../middleware/encryption");

const isEncryptionEnabled = process.env.ENCRYPTION_ENABLED === "true";

const withEncryption = (handler) =>
  isEncryptionEnabled
    ? [decryptMiddleware, wrapEncryptedHandler(handler)]
    : [handler];

// ✅ Upload without dbName
router.post(
  "/upload",
  whatsappController.upload,
  ...withEncryption(whatsappController.saveMessageAndSendPDF)
);

module.exports = router;
