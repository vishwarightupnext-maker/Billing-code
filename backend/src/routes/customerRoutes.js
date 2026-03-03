const express = require('express');
const router = express.Router();
const customerController = require('../controller/customerController');
const { decryptMiddleware, wrapEncryptedHandler } = require('../middleware/encryption');

const isEncryptionEnabled = process.env.ENCRYPTION_ENABLED === 'true';

const withEncryption = (handler) =>
  isEncryptionEnabled
    ? [decryptMiddleware, wrapEncryptedHandler(handler)]
    : [handler];

// ➕ Create a new customer
router.post('/add', ...withEncryption(customerController.createCustomer));

// 📥 Get all customers
router.get('/get', ...withEncryption(customerController.getAllCustomers));

// ✏️ Update customer by ID
router.put('/:customerId', ...withEncryption(customerController.updateCustomer));

// 🗑️ Delete customer by ID
router.delete('/:customerId', ...withEncryption(customerController.deleteCustomer));

module.exports = router;
