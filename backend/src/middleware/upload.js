const multer = require("multer");
const path = require("path");
const sharp = require("sharp");
const fs = require("fs");

// Memory storage for multer
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  fileFilter(req, file, cb) {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed!"));
    }
    cb(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
});

// MIME to file extension map
const mimeToExtension = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/tiff": "tiff",
  "image/bmp": "bmp",
};

// ⭐ Image processing WITHOUT db_name
const processImage = async (req, res, next) => {
  try {
    if (!req.file) return next();

    const ext = mimeToExtension[req.file.mimetype];
    if (!ext) return res.status(400).json({ message: "Unsupported image format" });

    const filename = `logo_${Date.now()}.${ext}`;
    const outputDir = path.join(__dirname, "../../uploads/logo/");
    const outputPath = path.join(outputDir, filename);

    // Create directory if not exists
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // GIFs saved directly
    if (ext === "gif") {
      fs.writeFileSync(outputPath, req.file.buffer);
    } else {
      // Compress and resize using sharp
      const processedBuffer = await sharp(req.file.buffer)
        .resize({ width: 800, fit: "inside" })
        .toFormat(ext, { quality: 60 })
        .toBuffer();

      fs.writeFileSync(outputPath, processedBuffer);
    }

    // Store filename to save in DB
    req.logoFileName = `logo/${filename}`;
    next();
  } catch (err) {
    console.error("❌ Image Processing Error:", err.message);
    return res.status(500).json({ message: "Image processing failed" });
  }
};

module.exports = { upload, processImage };
