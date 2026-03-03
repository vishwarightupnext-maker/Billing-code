const db = require("../../db");
const bcrypt = require("../utils/password");
const jwt = require("../utils/jwt");
const { hashPassword } = require("../utils/password");
exports.register = async (req, res) => {
  const { name, email, password } = req.body;

  try {
    // Check if user exists
    const [userExists] = await db.query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (userExists.length > 0) {
      return res.status(400).json({ message: "Email already registered" });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Insert user
    const [result] = await db.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES (?, ?, ?)`,
      [name, email, hashedPassword]
    );

    const userId = result.insertId;

    // Generate JWT
    const token = jwt.generateToken({ id: userId });

    return res.status(200).json({
      message: "Registration successful",
      token,
      user: {
        id: userId,
        name,
        email,
        role: "employee",
      },
    });
  } catch (err) {
    console.error("Registration Error:", err);
    return res.status(500).json({ message: "Registration failed" });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [
      email,
    ]);
    const user = rows[0];

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.comparePassword(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Generate JWT
    const token = jwt.generateToken(user);

    res.json({
      message: "Login successful",
      token,
      db_name: user.db_name,
      user: {
        id: user.id,
        name: user.name,
        db_name: user.db_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Login failed" });
  }
};
