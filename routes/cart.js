const express = require('express');
const db = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get cart items for logged-in user
router.get('/', authMiddleware, (req, res) => {
  const user_id = req.user.id;
  db.all(
    `SELECT ci.id, ci.quantity, p.id as product_id, p.name, p.price, p.image, c.name as category_name
     FROM cart_items ci
     JOIN products p ON ci.product_id = p.id
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE ci.user_id = ?`,
    [user_id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: 'Server error.' });
      res.json(rows);
    }
  );
});

// Add item to cart
router.post('/add', authMiddleware, (req, res) => {
  const user_id = req.user.id;
  const { product_id, quantity = 1 } = req.body;

  if (!product_id) {
    return res.status(400).json({ error: 'Product ID is required.' });
  }

  // Check if product exists
  db.get('SELECT id FROM products WHERE id = ?', [product_id], (err, product) => {
    if (err) return res.status(500).json({ error: 'Server error.' });
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    // Check if already in cart
    db.get(
      'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
      [user_id, product_id],
      (err, item) => {
        if (err) return res.status(500).json({ error: 'Server error.' });

        if (item) {
          // Update quantity
          const newQty = item.quantity + parseInt(quantity);
          db.run(
            'UPDATE cart_items SET quantity = ? WHERE id = ?',
            [newQty, item.id],
            function (err) {
              if (err) return res.status(500).json({ error: 'Server error.' });
              res.json({ message: 'Cart updated.', quantity: newQty });
            }
          );
        } else {
          // Insert new
          db.run(
            'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
            [user_id, product_id, parseInt(quantity)],
            function (err) {
              if (err) return res.status(500).json({ error: 'Server error.' });
              res.status(201).json({ message: 'Added to cart.', id: this.lastID });
            }
          );
        }
      }
    );
  });
});

// Update quantity
router.post('/update', authMiddleware, (req, res) => {
  const user_id = req.user.id;
  const { product_id, quantity } = req.body;

  if (!product_id || quantity === undefined) {
    return res.status(400).json({ error: 'Product ID and quantity are required.' });
  }

  const qty = parseInt(quantity);
  if (qty <= 0) {
    // Remove item if quantity is 0 or less
    db.run(
      'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?',
      [user_id, product_id],
      function (err) {
        if (err) return res.status(500).json({ error: 'Server error.' });
        res.json({ message: 'Item removed from cart.' });
      }
    );
  } else {
    db.run(
      'UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?',
      [qty, user_id, product_id],
      function (err) {
        if (err) return res.status(500).json({ error: 'Server error.' });
        res.json({ message: 'Quantity updated.', quantity: qty });
      }
    );
  }
});

// Remove item from cart
router.post('/remove', authMiddleware, (req, res) => {
  const user_id = req.user.id;
  const { product_id } = req.body;

  if (!product_id) {
    return res.status(400).json({ error: 'Product ID is required.' });
  }

  db.run(
    'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?',
    [user_id, product_id],
    function (err) {
      if (err) return res.status(500).json({ error: 'Server error.' });
      res.json({ message: 'Item removed from cart.' });
    }
  );
});

// Clear cart
router.post('/clear', authMiddleware, (req, res) => {
  const user_id = req.user.id;
  db.run('DELETE FROM cart_items WHERE user_id = ?', [user_id], function (err) {
    if (err) return res.status(500).json({ error: 'Server error.' });
    res.json({ message: 'Cart cleared.' });
  });
});

module.exports = router;

