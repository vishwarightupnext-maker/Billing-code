const express = require('express');
const router = express.Router();
const productController = require('../controller/productController');
const {
  decryptMiddleware,
  wrapEncryptedHandler,
} = require('../middleware/encryption');

// ✅ Check env flag
const isEncryptionEnabled = process.env.ENCRYPTION_ENABLED === 'true';

// ✅ Utility to conditionally wrap handlers
const withEncryption = (handler) =>
  isEncryptionEnabled
    ? [decryptMiddleware, wrapEncryptedHandler(handler)]
    : [handler];

// CREATE product
router.post('/create', ...withEncryption(productController.createProduct));

// GET all products
router.get('/all', ...withEncryption(productController.getProducts));

// GET a single product by ID
router.get('/:productId', ...withEncryption(productController.getProductById));

// UPDATE product by ID
router.put('/:productId', ...withEncryption(productController.updateProductById));

// DELETE (soft) product
router.delete('/:productId', ...withEncryption(productController.deleteProductById));

module.exports = router;
