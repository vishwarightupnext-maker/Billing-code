const db = require('../../db');
const path = require("path");
const fs = require("fs");
const { getLocalIP } = require("../utils/network");
exports.upsertCompanyProfile = async (req, res) => {
  const {
    company_name,
    slogan,
    phone,
    email,
    node_mail = "",
    node_password = "",
    gstNumber,
    address,
    state,
    country,
    bank_details
  } = req.body;

  // ---- FIX: Parse bank_details ----
  let parsedBankDetails = null;
  try {
    parsedBankDetails =
      typeof bank_details === "string" ? JSON.parse(bank_details) : bank_details;
  } catch (err) {
    parsedBankDetails = {};
  }

  const newLogo = req.logoFileName || null;

  try {
    const [existing] = await db.query("SELECT * FROM company_profiles LIMIT 1");

    if (existing.length > 0) {
      const oldLogo = existing[0].logo;

      // Delete old logo file
      if (newLogo && oldLogo) {
        const oldLogoPath = path.join(__dirname, "../../uploads", oldLogo);
        if (fs.existsSync(oldLogoPath)) fs.unlinkSync(oldLogoPath);
      }

      // Update row
      await db.query(
        `UPDATE company_profiles SET
          company_name=?, slogan=?, phone=?, email=?, node_mail=?, node_password=?,
          gstNumber=?, address=?, logo=?, state=?, country=?, bank_details=?, updated_at=NOW()
         WHERE id=?`,
        [
          company_name, slogan, phone, email, node_mail, node_password,
          gstNumber, address, newLogo || oldLogo, state, country,
          JSON.stringify(parsedBankDetails), existing[0].id
        ]
      );

      return res.json({ message: "Company profile updated successfully" });
    }

    // Insert new row
    await db.query(
      `INSERT INTO company_profiles (
        company_name, slogan, phone, email, node_mail, node_password,
        gstNumber, address, logo, state, country, bank_details
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        company_name, slogan, phone, email, node_mail, node_password,
        gstNumber, address, newLogo, state, country,
        JSON.stringify(parsedBankDetails)
      ]
    );

    res.json({ message: "Company profile created successfully" });

  } catch (err) {
    console.error("❌ Error saving company profile:", err);
    res.status(500).json({ message: "Failed to save company profile" });
  }
};

// exports.getCompanyProfile = async (req, res) => {
//   try {
//     const [rows] = await db.query("SELECT * FROM company_profiles LIMIT 1");
//     res.json(rows[0] || {});
//   } catch (err) {
//     console.error("❌ Error fetching company profile:", err);
//     res.status(500).json({ message: "Failed to fetch company profile" });
//   }
// };
exports.getCompanyProfile = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM company_profiles LIMIT 1");

    const port = process.env.PORT || 5005;

    // ✔ If BACKEND_URL is set, use that. Otherwise fallback to HTTP + Local IP.
    const backendUrl = process.env.BACKEND_URL
      ? process.env.BACKEND_URL
      : `http://${getLocalIP()}:${port}`;

    res.json({
      ...rows[0],
      backend_url: backendUrl
    });

  } catch (err) {
    console.error("❌ Error fetching company profile:", err);
    res.status(500).json({ message: "Failed to fetch company profile" });
  }
};
