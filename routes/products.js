const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/database');
const { authMiddleware, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get all products (with optional category filter)
router.get('/', (req, res) => {
  const { category, search } = req.query;
  let sql = `
    SELECT p.*, c.name as category_name, u.name as seller_name
    FROM products p 
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN users u ON p.user_id = u.id
    WHERE 1=1
  `;
  const params = [];

  if (category) {
    sql += ' AND p.category_id = ?';
    params.push(category);
  }
  if (search) {
    sql += ' AND (p.name LIKE ? OR p.price LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  sql += ' ORDER BY p.created_at DESC';

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Server error.' });
    res.json(rows);
  });
});

// Get single product
router.get('/:id', (req, res) => {
  const { id } = req.params;
  db.get(
    `SELECT p.*, c.name as category_name, u.name as seller_name
     FROM products p 
     LEFT JOIN categories c ON p.category_id = c.id 
     LEFT JOIN users u ON p.user_id = u.id
     WHERE p.id = ?`,
    [id],
    (err, row) => {
      if (err) return res.status(500).json({ error: 'Server error.' });
      if (!row) return res.status(404).json({ error: 'Product not found.' });
      res.json(row);
    }
  );
});

// Create product (seller only)
router.post('/', authMiddleware, requireRole('seller'), (req, res) => {
  const { name, price, image, category_id } = req.body;
  const user_id = req.user.id;

  if (!name || !price || !image) {
    return res.status(400).json({ error: 'Name, price, and image are required.' });
  }

  const id = uuidv4();
  db.run(
    'INSERT INTO products (id, name, price, image, category_id, user_id) VALUES (?, ?, ?, ?, ?, ?)',
    [id, name, parseFloat(price), image, category_id || null, user_id],
    function (err) {
      if (err) return res.status(500).json({ error: 'Server error.' });
      res.status(201).json({ message: 'Product created.', id });
    }
  );
});

// Update product (seller only - can only edit own products)
router.put('/:id', authMiddleware, requireRole('seller'), (req, res) => {
  const { id } = req.params;
  const sellerId = req.user.id;
  const { name, price, image, category_id } = req.body;

  db.get('SELECT * FROM products WHERE id = ?', [id], (err, product) => {
    if (err) return res.status(500).json({ error: 'Server error.' });
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    if (product.user_id !== sellerId) {
      return res.status(403).json({ error: 'You can only edit your own products.' });
    }

    const updates = [];
    const params = [];

    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (price !== undefined) { updates.push('price = ?'); params.push(parseFloat(price)); }
    if (image !== undefined) { updates.push('image = ?'); params.push(image); }
    if (category_id !== undefined) { updates.push('category_id = ?'); params.push(category_id); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update.' });
    }

    params.push(id);
    db.run(
      `UPDATE products SET ${updates.join(', ')} WHERE id = ?`,
      params,
      function (err) {
        if (err) return res.status(500).json({ error: 'Server error.' });
        res.json({ message: 'Product updated.' });
      }
    );
  });
});

// Delete product (seller only - can only delete own products)
router.delete('/:id', authMiddleware, requireRole('seller'), (req, res) => {
  const { id } = req.params;
  const sellerId = req.user.id;

  db.get('SELECT * FROM products WHERE id = ?', [id], (err, product) => {
    if (err) return res.status(500).json({ error: 'Server error.' });
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    if (product.user_id !== sellerId) {
      return res.status(403).json({ error: 'You can only delete your own products.' });
    }

    db.run('DELETE FROM products WHERE id = ?', [id], function (err) {
      if (err) return res.status(500).json({ error: 'Server error.' });
      res.json({ message: 'Product deleted.' });
    });
  });
});

module.exports = router;
