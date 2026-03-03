const express = require("express");
const router = express.Router();
const companyProfileController = require("../controller/companyProfileController");
const { upload, processImage } = require("../middleware/upload");

// Encryption is optional; disable if db_name is not used
// const { decryptMiddleware, wrapEncryptedHandler } = require("../middleware/encryption");
// const isEncryptionEnabled = process.env.ENCRYPTION_ENABLED === "true";
// const withEncryption = (handler) =>
//   isEncryptionEnabled
//     ? [decryptMiddleware, wrapEncryptedHandler(handler)]
//     : [handler];

// Create / Update Company Profile
router.post(
  "/add",
  upload.single("logo"),
  processImage,
  companyProfileController.upsertCompanyProfile
);

// Get Company Profile
router.get("/get", companyProfileController.getCompanyProfile);

module.exports = router;
