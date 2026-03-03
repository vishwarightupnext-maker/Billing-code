const express = require('express');
const router = express.Router();
const invoiceController = require('../controller/invoiceController');
const { decryptMiddleware, wrapEncryptedHandler } = require('../middleware/encryption');

// 🔐 Flag from environment
const isEncryptionEnabled = process.env.ENCRYPTION_ENABLED === 'true';

// 📦 Utility to apply encryption/decryption
const withEncryption = (handler) =>
  isEncryptionEnabled
    ? [decryptMiddleware, wrapEncryptedHandler(handler)]
    : [handler];

// ➕ Create invoice
router.post('/add', ...withEncryption(invoiceController.createInvoice));

// 📥 Get all invoices
router.get('/get', ...withEncryption(invoiceController.getAllInvoices));

// 🔍 Get invoice by ID
router.get('/:id', ...withEncryption(invoiceController.getInvoiceById));

// ✏️ Update invoice
router.put('/:id', ...withEncryption(invoiceController.updateInvoiceById));

// 🗑️ Delete invoice
router.delete('/:id', ...withEncryption(invoiceController.deleteInvoiceById));

// 🔢 Get next invoice number — no encryption needed
router.get('/next/invoice-number', invoiceController.getNextInvoiceNumber);

// 💳 Record payment
router.post('/payment/:id', ...withEncryption(invoiceController.addPaymentToInvoice));

// 📊 Invoice analytics
router.get('/', ...withEncryption(invoiceController.getInvoiceAnalytics));

module.exports = router;
