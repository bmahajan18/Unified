const db = require('./database');

const defaultCategories = [
  { name: 'Electronics', description: 'Gadgets and electronic devices' },
  { name: 'Clothing', description: 'Apparel and fashion wear' },
  { name: 'Home & Living', description: 'Home decor and utilities' },
  { name: 'Sports & Outdoors', description: 'Sports equipment and outdoor gear' },
  { name: 'Books & Media', description: 'Books, movies, and music' },
  { name: 'Toys & Games', description: 'Toys, games, and hobbies' }
];

function seedCategories() {
  const stmt = db.prepare('INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)');
  defaultCategories.forEach(cat => {
    stmt.run(cat.name, cat.description);
  });
  stmt.finalize();
  console.log('Default categories seeded.');
}

db.serialize(() => {
  seedCategories();
  
  // Close the database connection after seeding
  setTimeout(() => {
    db.close((err) => {
      if (err) {
        console.error(err.message);
      } else {
        console.log('Database initialized successfully.');
        process.exit(0);
      }
    });
  }, 500);
});

