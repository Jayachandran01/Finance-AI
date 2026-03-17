require("dotenv").config();
const bcrypt = require("bcryptjs");
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function createDummyUser() {
  try {
    const email = "jayatvm751@gmail.com";
    const plainPassword = "pass@123";
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    // Using alias 'name' so user profile doesn't crash on name lookup sometimes
    const name = "Demo User";

    const existingUser = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (existingUser.rows.length > 0) {
      console.log("⚠ Dummy user already exists.");
      process.exit(0);
    }

    const result = await pool.query(
      `INSERT INTO users (name, email, password, role, created_at)
       VALUES ($1, $2, $3, $4, NOW()) RETURNING id`,
      [name, email, hashedPassword, "user"]
    );

    const newUserId = result.rows[0].id;

    // Create financial profile as authController.js does
    await pool.query(
      `INSERT INTO financial_profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING`,
      [newUserId]
    );

    console.log("✅ Dummy user created successfully.");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error creating dummy user:", err);
    process.exit(1);
  }
}

createDummyUser();
