const db = require("../../db");
const { generateBarcode } = require("../controller/barcodeController");
// ✅ Create Product
exports.createProduct = async (req, res) => {
  try {
    const {
      product_name,
      category_id,
      inventory_item_id,
      kilo,
      grams,
      mfg_date,
      mrp,
      saleMrp,
      exp_date,
      unit,
    } = req.body;

    if (
      !product_name ||
      !category_id ||
      !inventory_item_id ||
      !unit ||
      mrp == null ||
      saleMrp == null
    ) {
      return res
        .status(400)
        .json({ message: "All required fields must be filled." });
    }

    const kiloValue = kilo ? parseInt(kilo) : 0;
    const gramsValue = grams ? Math.min(parseInt(grams), 999) : 0;

    const query = `
      INSERT INTO products 
      (product_name, category_id, inventory_item_id, kilo, grams, mrp, saleMrp, exp_date, mfg_date, unit) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await db.query(query, [
      product_name,
      category_id,
      inventory_item_id,
      kiloValue,
      gramsValue,
      mrp,
      saleMrp,
      exp_date || null,
      mfg_date || null,
      unit,
    ]);
    const productId = result.insertId;

    // ✅ Immediately generate barcode for the newly created product
    // Note: we simulate a req.params object for generateBarcode
    const fakeReq = { params: { productId } };
    const fakeRes = {
      status: (code) => ({ json: (obj) => obj }), // dummy, we don't send response here
    };
    await generateBarcode(fakeReq, fakeRes);

    res
      .status(201)
      .json({ message: "Product created", productId: result.insertId });
  } catch (error) {
    console.error("❌ Create Product Error:", error);
    res.status(500).json({ error: error.message });
  }
};

// ✅ Get All Products (ignore soft-deleted)
exports.getProducts = async (req, res) => {
  try {
    const query = `
      SELECT 
        p.id,
        COALESCE(i.item_name, p.product_name) AS product_name,
        COALESCE(i.category_id, p.category_id) AS category_id,
        p.inventory_item_id,
        p.kilo,
        p.grams,
        p.exp_date,
        p.mfg_date,
        p.mrp,
        p.saleMrp,
        p.barcode_id,
        p.barcode_path,
        p.barcode_status,
        p.unit,
        i.item_code,
        i.width_inches,
        i.height_inches,
        i.stock_quantity AS inventory_quantity,
        COALESCE(ci.category_name, c.category_name) AS category_name,
        COALESCE(ci.CGST, c.CGST) AS CGST,
        COALESCE(ci.SGST, c.SGST) AS SGST
      FROM products p
      LEFT JOIN inventory i ON p.inventory_item_id = i.id AND i.is_deleted = 0
      LEFT JOIN categories c ON p.category_id = c.id AND c.is_deleted = 0
      LEFT JOIN categories ci ON i.category_id = ci.id AND ci.is_deleted = 0
      WHERE p.is_deleted = 0
      ORDER BY p.id DESC
    `;

    const [products] = await db.query(query);

    res.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("❌ Fetch Products Error:", error);
    res.status(500).json({ error: error.message });
  }
};

// ✅ Get Product By ID (auto replace product_name from inventory)
exports.getProductById = async (req, res) => {
  try {
    const { productId } = req.params;

    const query = `
      SELECT 
        p.id,
        COALESCE(i.item_name, p.product_name) AS product_name,
        p.category_id,
        p.inventory_item_id,
        p.kilo,
        p.grams,
        p.exp_date,
        p.mfg_date,
        p.mrp,
        p.saleMrp,
        p.barcode_id,
        p.barcode_path,
        p.barcode_status,
        p.unit,
        c.category_name,
        c.SGST,
        c.CGST
      FROM products p
      LEFT JOIN inventory i ON p.inventory_item_id = i.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `;

    const [rows] = await db.query(query, [productId]);

    if (rows.length === 0)
      return res.status(404).json({ message: "Product not found" });

    res.json(rows[0]);
  } catch (error) {
    console.error("❌ Get Product Error:", error);
    res.status(500).json({ error: error.message });
  }
};

// ✅ Get Product by Inventory Item ID
exports.getProductByInventoryId = async (req, res) => {
  try {
    const { inventoryItemId } = req.params;

    const query = `
      SELECT 
        p.id,
        COALESCE(i.item_name, p.product_name) AS product_name,
        p.category_id,
        p.inventory_item_id,
        p.mrp,
        p.saleMrp,
        p.unit,
        c.category_name,
        c.SGST,
        c.CGST
      FROM products p
      LEFT JOIN inventory i ON p.inventory_item_id = i.id AND i.is_deleted = 0
      LEFT JOIN categories c ON p.category_id = c.id AND c.is_deleted = 0
      WHERE p.inventory_item_id = ? AND p.is_deleted = 0
      LIMIT 1
    `;

    const [rows] = await db.query(query, [inventoryItemId]);
    if (rows.length === 0) {
      return res
        .status(404)
        .json({ message: "Product not found for given inventory_item_id" });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.error("❌ Error fetching product by inventory_item_id:", error);
    res.status(500).json({ error: "Failed to fetch product" });
  }
};

// ✅ Update Product By ID
exports.updateProductById = async (req, res) => {
  try {
    const { productId } = req.params;
    let {
      product_name,
      category_id,
      inventory_item_id,
      kilo,
      grams,
      mfg_date,
      mrp,
      saleMrp,
      exp_date,
      unit,
    } = req.body;

    const [existingRows] = await db.query(
      "SELECT * FROM products WHERE id = ?",
      [productId]
    );
    if (existingRows.length === 0)
      return res.status(404).json({ message: "Product not found" });

    const existing = existingRows[0];

    const fields = [];
    const values = [];

    const add = (field, val) => {
      if (val !== undefined) {
        fields.push(`${field} = ?`);
        values.push(val);
      }
    };

    add("product_name", product_name);
    add("category_id", category_id);
    add("inventory_item_id", inventory_item_id);
    add("kilo", Number(kilo) || 0);
    add("grams", Number(grams) || 0);
    add("mrp", parseFloat(mrp) || 0);
    add("saleMrp", parseFloat(saleMrp) || 0);
    add("mfg_date", mfg_date || null);
    add("exp_date", exp_date || null);
    add("unit", unit);

    if (existing.barcode_status === "barcode updated") {
      add("barcode_status", "barcode not updated");
    }

    const finalQuery = `UPDATE products SET ${fields.join(", ")} WHERE id = ?`;
    values.push(productId);

    await db.query(finalQuery, values);

    // ✅ Only regenerate barcode if MRP or Sale MRP changed
    const mrpChanged = parseFloat(existing.mrp || 0) !== parseFloat(mrp || 0);
    const saleMrpChanged =
      parseFloat(existing.saleMrp || 0) !== parseFloat(saleMrp || 0);

    if (mrpChanged || saleMrpChanged) {
      const fakeReq = { params: { productId } };
      const fakeRes = {
        status: (code) => ({ json: (obj) => obj }),
      };
      await generateBarcode(fakeReq, fakeRes);
    }

    res.json({ message: "Product updated successfully" });
  } catch (error) {
    console.error("❌ Update Product Error:", error);
    res.status(500).json({ error: error.message });
  }
};

// ✅ Delete Product By ID
exports.deleteProductById = async (req, res) => {
  try {
    const { productId } = req.params;

    const [result] = await db.query(
      "UPDATE products SET is_deleted = 1 WHERE id = ?",
      [productId]
    );

    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Product not found" });

    res.json({ message: "Product soft-deleted successfully" });
  } catch (error) {
    console.error("❌ Delete Product Error:", error);
    res.status(500).json({ error: error.message });
  }
};
