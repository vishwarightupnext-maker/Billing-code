const db = require('../../db');

// ✅ Create Category
exports.createCategory = async (req, res) => {
  const { category_name, CGST, SGST } = req.body;

  try {
    const [result] = await db.query(
      'INSERT INTO categories (category_name, CGST, SGST) VALUES (?, ?, ?)',
      [category_name, CGST, SGST]
    );
    res.status(201).json({ message: 'Category created', id: result.insertId });
  } catch (err) {
    console.error('Create Category Error:', err);
    res.status(500).json({ message: 'Failed to create category' });
  }
};

// ✅ Get All Categories
exports.getAllCategories = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM categories WHERE is_deleted = 0 ORDER BY id DESC'
    );
    res.json(rows);
  } catch (err) {
    console.error('Get Categories Error:', err);
    res.status(500).json({ message: 'Failed to fetch categories' });
  }
};

// ✅ Update Category
exports.updateCategoryById = async (req, res) => {
  const { id } = req.params;
  const { category_name, CGST, SGST } = req.body;

  try {
    const [result] = await db.query(
      'UPDATE categories SET category_name = ?, CGST = ?, SGST = ? WHERE id = ?',
      [category_name, CGST, SGST, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.json({ message: 'Category updated successfully' });
  } catch (err) {
    console.error('Update Category Error:', err);
    res.status(500).json({ message: 'Failed to update category' });
  }
};

// ✅ Soft Delete Category
exports.deleteCategoryById = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await db.query(
      'UPDATE categories SET is_deleted = 1 WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Category not found' });
    }

    res.json({ message: 'Category soft-deleted successfully' });
  } catch (err) {
    console.error('Delete Category Error:', err);
    res.status(500).json({ message: 'Failed to soft-delete category' });
  }
};

