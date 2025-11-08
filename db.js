// db.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Define the path to your database
const dbPath = path.resolve(__dirname, 'placementdb');

// Create connection
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to database:', err.message);
  } else {
    console.log('Connected to placementdb database.');
  }
});

module.exports = db;
