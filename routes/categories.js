const express = require('express');
const db = require('../db/database');

const router = express.Router();

// Get all categories
router.get('/', (req, res) => {
  db.all('SELECT * FROM categories ORDER BY name', (err, rows) => {
    if (err) return res.status(500).json({ error: 'Server error.' });
    res.json(rows);
  });
});

// Get single category with product count
router.get('/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM categories WHERE id = ?', [id], (err, row) => {
    if (err) return res.status(500).json({ error: 'Server error.' });
    if (!row) return res.status(404).json({ error: 'Category not found.' });

    db.get('SELECT COUNT(*) as count FROM products WHERE category_id = ?', [id], (err, countRow) => {
      if (err) return res.status(500).json({ error: 'Server error.' });
      res.json({ ...row, product_count: countRow.count });
    });
  });
});

module.exports = router;

