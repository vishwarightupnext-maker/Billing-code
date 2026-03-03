// receiptRoutes.js
const express = require("express");
const router = express.Router();
const { printReceiptController } = require("../controller/receiptController");

// POST /receipt/print
router.post("/print", printReceiptController);

module.exports = router;
