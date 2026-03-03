const fs = require("fs");
const path = require("path");
const bwipjs = require("bwip-js");
const { createCanvas, loadImage } = require("canvas");
// const getUserDbConnection = require("../../getUserDbConnection");
const db = require("../../db.js");
const WebSocketManager = require("../../src/webSocket/webSocket.js");
exports.generateBarcode = async (req, res) => {
  try {
    const { productId } = req.params;

    // 🔹 Configuration: Set to true to show only Sale MRP, false to show both prices
    const MRP_TYPE = true;

    // 📌 Fetch product details
    const [rows] = await db.query(
      `SELECT p.*, i.item_code 
       FROM products p
       JOIN inventory i ON p.inventory_item_id = i.id
       WHERE p.id = ?`,
      [productId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    const product = rows[0];
    const item_code = `${productId} - ${product.item_code}`;

    // ✅ Handle missing values based on MRP_TYPE
    let productPrice = null;
    let productSalePrice = null;

    if (MRP_TYPE) {
      // Show only Sale MRP
      productSalePrice = product.saleMrp
        ? parseFloat(product.saleMrp).toFixed(2)
        : null;
    } else {
      // Show both prices
      productPrice = product.mrp ? parseFloat(product.mrp).toFixed(2) : null;
      productSalePrice = product.saleMrp
        ? parseFloat(product.saleMrp).toFixed(2)
        : null;
    }

    // ✅ Check if dates are valid
    const hasMfgDate =
      product.mfg_date &&
      product.mfg_date !== "N/A" &&
      product.mfg_date !== "" &&
      product.mfg_date !== null;
    const hasExpDate =
      product.exp_date &&
      product.exp_date !== "N/A" &&
      product.exp_date !== "" &&
      product.exp_date !== null;

    const barcodeId = `${item_code}`;

    // 📌 Barcode folder setup
    const barcodeDir = path.join(__dirname, "../../uploads/barcodes");
    if (!fs.existsSync(barcodeDir)) {
      fs.mkdirSync(barcodeDir, { recursive: true });
    }

    const barcodeFileName = `barcode_${barcodeId}.png`;
    const barcodeFilePath = path.join(barcodeDir, barcodeFileName);
    const scale = item_code.length > 12 ? 2 : 3;

    // 📌 Generate barcode buffer
    const barcodeBuffer = await bwipjs.toBuffer({
      bcid: "code128",
      text: barcodeId,
      scale: 3, // adjust for width
      height: 60, // reduce height
      includetext: true, // draws number automatically
      textxalign: "center",
      backgroundcolor: "FFFFFF",
    });

    // ✅ Calculate dynamic canvas height based on content
    let currentY = 30;
    const canvasWidth = 600;
    const brandHeight = 100;
    const productNameHeight = 60;
    const priceHeight = productPrice || productSalePrice ? 90 : 0;
    const dateHeight = hasMfgDate || hasExpDate ? 80 : 0;
    const barcodeHeight = 220;
    const footerHeight = 60;

    const canvasHeight =
      currentY +
      brandHeight +
      productNameHeight +
      priceHeight +
      dateHeight +
      barcodeHeight +
      footerHeight;

    const canvas = createCanvas(canvasWidth, canvasHeight, "png");
    const ctx = canvas.getContext("2d");

    // ✅ Set rendering quality
    ctx.quality = "best";
    ctx.patternQuality = "best";
    ctx.textRendering = "geometricPrecision";
    ctx.imageSmoothingEnabled = true;

    // 🎨 White Background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // 🎨 Black border
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 4;
    ctx.strokeRect(15, 15, canvasWidth - 30, canvasHeight - 30);

    // 🎨 Brand header section with black background
    ctx.fillStyle = "#000000";
    ctx.fillRect(30, 30, canvasWidth - 60, brandHeight);

    // ✨ Brand name
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 48px Arial";
    ctx.textAlign = "center";
    ctx.fillText("SKYLINE", canvasWidth / 2, 90);

    currentY = 30 + brandHeight + 20;

    // 📦 Product name
    ctx.fillStyle = "#000000";
    ctx.font = "bold 40px Arial";
    ctx.fillText(
      product.product_name.toUpperCase(),
      canvasWidth / 2,
      currentY + 30
    );

    currentY += productNameHeight;

    // 💰 Price section (only if prices exist)
    if (productPrice || productSalePrice) {
      const boxWidth = 240;
      const boxHeight = 70;
      const boxSpacing = 20;

      if (productPrice && productSalePrice) {
        // Both prices exist
        const leftBoxX = (canvasWidth - boxWidth * 2 - boxSpacing) / 2;
        const rightBoxX = leftBoxX + boxWidth + boxSpacing;

        // MRP Box
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 3;
        ctx.strokeRect(leftBoxX, currentY, boxWidth, boxHeight);

        ctx.fillStyle = "#000000";
        ctx.font = "bold 20px Arial";
        ctx.fillText("MRP", leftBoxX + boxWidth / 2, currentY + 30);
        ctx.font = "bold 32px Arial";
        ctx.fillText(
          `₹${productPrice}`,
          leftBoxX + boxWidth / 2,
          currentY + 60
        );

        // Sale Price Box
        ctx.strokeRect(rightBoxX, currentY, boxWidth, boxHeight);

        ctx.font = "bold 20px Arial";
        ctx.fillText("SALE PRICE", rightBoxX + boxWidth / 2, currentY + 30);
        ctx.font = "bold 32px Arial";
        ctx.fillText(
          `₹${productSalePrice}`,
          rightBoxX + boxWidth / 2,
          currentY + 60
        );
      } else {
        // Only one price exists
        const singleBoxX = (canvasWidth - boxWidth) / 2;
        const priceLabel = productPrice ? "MRP" : "SALE PRICE";
        const priceValue = productPrice || productSalePrice;

        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 3;
        ctx.strokeRect(singleBoxX, currentY, boxWidth, boxHeight);

        ctx.fillStyle = "#000000";
        ctx.font = "bold 20px Arial";
        ctx.fillText(priceLabel, singleBoxX + boxWidth / 2, currentY + 30);
        ctx.font = "bold 32px Arial";
        ctx.fillText(
          `₹${priceValue}`,
          singleBoxX + boxWidth / 2,
          currentY + 60
        );
      }

      currentY += priceHeight;
    }

    // 📅 Date section (only if dates exist)
    if (hasMfgDate || hasExpDate) {
      const formatDate = (date) => {
        const d = new Date(date);
        return `${d.getDate().toString().padStart(2, "0")}-${(d.getMonth() + 1)
          .toString()
          .padStart(2, "0")}-${d.getFullYear()}`;
      };

      const boxWidth = 240;
      const boxHeight = 60;
      const boxSpacing = 20;

      if (hasMfgDate && hasExpDate) {
        // Both dates exist
        const leftBoxX = (canvasWidth - boxWidth * 2 - boxSpacing) / 2;
        const rightBoxX = leftBoxX + boxWidth + boxSpacing;

        // MFG Date
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 3;
        ctx.strokeRect(leftBoxX, currentY, boxWidth, boxHeight);

        ctx.fillStyle = "#000000";
        ctx.font = "bold 18px Arial";
        ctx.fillText("MFG DATE", leftBoxX + boxWidth / 2, currentY + 25);
        ctx.font = "bold 24px Arial";
        ctx.fillText(
          formatDate(product.mfg_date),
          leftBoxX + boxWidth / 2,
          currentY + 50
        );

        // EXP Date
        ctx.strokeRect(rightBoxX, currentY, boxWidth, boxHeight);

        ctx.font = "bold 18px Arial";
        ctx.fillText("EXP DATE", rightBoxX + boxWidth / 2, currentY + 25);
        ctx.font = "bold 24px Arial";
        ctx.fillText(
          formatDate(product.exp_date),
          rightBoxX + boxWidth / 2,
          currentY + 50
        );
      } else {
        // Only one date exists
        const singleBoxX = (canvasWidth - boxWidth) / 2;
        const dateLabel = hasMfgDate ? "MFG DATE" : "EXP DATE";
        const dateValue = hasMfgDate
          ? formatDate(product.mfg_date)
          : formatDate(product.exp_date);

        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 3;
        ctx.strokeRect(singleBoxX, currentY, boxWidth, boxHeight);

        ctx.fillStyle = "#000000";
        ctx.font = "bold 18px Arial";
        ctx.fillText(dateLabel, singleBoxX + boxWidth / 2, currentY + 25);
        ctx.font = "bold 24px Arial";
        ctx.fillText(dateValue, singleBoxX + boxWidth / 2, currentY + 50);
      }

      currentY += dateHeight;
    }

    // 🎨 Barcode section with decorative frame
    const barcodeContainerHeight = 200;

    // Barcode container background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(50, currentY, canvasWidth - 100, barcodeContainerHeight);

    // Decorative corners
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 4;
    const cornerSize = 20;

    // Top-left corner
    ctx.beginPath();
    ctx.moveTo(50, currentY + cornerSize);
    ctx.lineTo(50, currentY);
    ctx.lineTo(50 + cornerSize, currentY);
    ctx.stroke();

    // Top-right corner
    ctx.beginPath();
    ctx.moveTo(canvasWidth - 50 - cornerSize, currentY);
    ctx.lineTo(canvasWidth - 50, currentY);
    ctx.lineTo(canvasWidth - 50, currentY + cornerSize);
    ctx.stroke();

    // Bottom-left corner
    ctx.beginPath();
    ctx.moveTo(50, currentY + barcodeContainerHeight - cornerSize);
    ctx.lineTo(50, currentY + barcodeContainerHeight);
    ctx.lineTo(50 + cornerSize, currentY + barcodeContainerHeight);
    ctx.stroke();

    // Bottom-right corner
    ctx.beginPath();
    ctx.moveTo(
      canvasWidth - 50 - cornerSize,
      currentY + barcodeContainerHeight
    );
    ctx.lineTo(canvasWidth - 50, currentY + barcodeContainerHeight);
    ctx.lineTo(
      canvasWidth - 50,
      currentY + barcodeContainerHeight - cornerSize
    );
    ctx.stroke();

    // ✅ Load & Draw barcode image
    const barcodeImg = await loadImage(barcodeBuffer);
    const barcodeImgWidth = 480;
    const barcodeImgHeight = 120;
    const barcodeX = (canvasWidth - barcodeImgWidth) / 2;
    const barcodeY = currentY + 30;

    ctx.drawImage(
      barcodeImg,
      barcodeX,
      barcodeY,
      barcodeImgWidth,
      barcodeImgHeight
    );

    // ✅ Barcode ID below barcode
    ctx.fillStyle = "#000000";
    ctx.font = "bold 28px 'Courier New', monospace";
    ctx.fillText(barcodeId, canvasWidth / 2, barcodeY + barcodeImgHeight + 40);

    currentY += barcodeContainerHeight + 10;

    // 📌 Footer line
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(80, currentY);
    ctx.lineTo(canvasWidth - 80, currentY);
    ctx.stroke();

    ctx.fillStyle = "#000000";
    ctx.font = "italic 18px Arial";
    ctx.fillText("Quality Assured Product", canvasWidth / 2, currentY + 30);

    // ✅ Save barcode image
    const out = fs.createWriteStream(barcodeFilePath);
    const stream = canvas.createPNGStream();
    stream.pipe(out);

    out.on("finish", async () => {
      await db.query(
        "UPDATE products SET barcode_id = ?, barcode_path = ?, barcode_status = 'barcode updated' WHERE id = ?",
        [barcodeId, barcodeFileName, productId]
      );

      const barcodeURL = `http://localhost:5001/barcodes/${barcodeFileName}`;

      res.status(200).json({
        message: "Barcode generated successfully",
        barcode_id: barcodeId,
        barcode_url: barcodeURL,
      });
    });
  } catch (error) {
    console.error("❌ Error:", error);
    res.status(500).json({ error: error.message });
  }
};
// ✅ Scan Product by Barcode
exports.scanProductByBarcode = async (req, res) => {
  try {
    const { item_code } = req.body; // ✅ Use item_code

    if (!item_code) {
      return res.status(400).json({ message: "❌ Item code is required" });
    }

    // 🔍 Fetch product by inventory.item_code
    const [rows] = await db.query(
      `SELECT 
        p.id, p.product_name, p.category_id, p.inventory_item_id AS inventory_item_id, p.kilo, p.grams, 
        p.mrp, p.saleMrp, p.exp_date, p.mfg_date, p.barcode_id, 
        p.barcode_path, p.barcode_status, c.category_name, c.CGST, c.SGST, p.unit
      FROM products p
      JOIN inventory i ON p.inventory_item_id = i.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE i.item_code = ?`,
      [item_code] // ✅ Use item_code here
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `❌ Product with item_code "${item_code}" not found`,
      });
    }

    const product = rows[0];
    const barcodeURL = product.barcode_path
      ? `http://localhost:5001/barcodes/${product.barcode_path}`
      : null;

    const scannedProduct = {
      id: product.id,
      product_id: product.id, 
      product_name: product.product_name,
      category_id: product.category_id,
      inventory_item_id: product.inventory_item_id,
      category_name: product.category_name,
      CGST: product.CGST,
      SGST: product.SGST,
      kilo: product.kilo,
      grams: product.grams,
      mrp: product.mrp,
      saleMrp: product.saleMrp,
      exp_date: product.exp_date,
      mfg_date: product.mfg_date,
      barcode_id: product.barcode_id,
      barcode_url: barcodeURL,
      barcode_status: product.barcode_status,
      unit: product.unit,
    };

    // Send scanned product via WebSocket
    WebSocketManager.sendScannedProduct(scannedProduct);

    res.status(200).json({
      success: true,
      message: "✅ Product details fetched successfully",
      product: scannedProduct,
    });
  } catch (error) {
    console.error("❌ Error fetching product by item_code:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// // ✅ Reset Scanned Product
exports.resetScannedProduct = async (req, res) => {
  try {
    WebSocketManager.resetScannedProduct();

    res.status(200).json({
      message: "Scanned product reset successfully"
    });
  } catch (error) {
    console.error("❌ Error resetting scanned product:", error);
    res.status(500).json({ error: error.message });
  }
};


// // ✅ Get Barcode Image
// exports.getProductBarcodeImage = async (req, res) => {
//   try {
//     const { dbName, productId } = req.params;
//     const db = await getUserDbConnection(dbName);

//     const [rows] = await db.query(
//       "SELECT barcode_path FROM products WHERE id = ?",
//       [productId]
//     );

//     if (rows.length === 0 || !rows[0].barcode_path) {
//       return res.status(404).json({ message: "Barcode not found" });
//     }

//     const barcodeFilePath = path.join(
//       __dirname,
//       "../../barcodes",
//       dbName,
//       rows[0].barcode_path
//     );

//     if (!fs.existsSync(barcodeFilePath)) {
//       return res.status(404).json({ message: "Barcode image not found" });
//     }

//     res.sendFile(barcodeFilePath);
//   } catch (error) {
//     console.error("❌ Error fetching barcode image:", error);
//     res.status(500).json({ error: error.message });
//   }
// };

// // ✅ Update All Barcodes
// exports.updateAllBarcodeIds = async (req, res) => {
//   try {
//     const { dbName } = req.params;
//     const { barcodeIds } = req.body;

//     if (!Array.isArray(barcodeIds) || barcodeIds.length === 0) {
//       return res.status(400).json({ message: "Invalid barcode IDs format" });
//     }

//     const db = await getUserDbConnection(dbName);
//     let updatedCount = 0;

//     for (const barcodeId of barcodeIds) {
//       if (barcodeId === "No Bar code Id Generate") continue;

//       const [rows] = await db.query(
//         "SELECT id FROM products WHERE barcode_id = ?",
//         [barcodeId]
//       );

//       if (rows.length === 0) continue;

//       const productId = rows[0].id;
//       await generateBarcodeForUpdate(dbName, productId, db);
//       updatedCount++;
//     }

//     res.status(200).json({
//       message: `Updated ${updatedCount} barcode records successfully`,
//     });
//   } catch (error) {
//     console.error("❌ Error updating barcode IDs:", error);
//     res.status(500).json({ error: error.message });
//   }
// };

// // ✅ Barcode Regenerator Helper
// const generateBarcodeForUpdate = async (dbName, productId, db) => {
//   try {
//     const [rows] = await db.query("SELECT * FROM products WHERE id = ?", [
//       productId,
//     ]);
//     if (rows.length === 0) return;

//     const product = rows[0];
//     const productPrice = product.mrp
//       ? parseFloat(product.mrp).toFixed(2)
//       : "0.00";
//     const productSalePrice = product.saleMrp
//       ? parseFloat(product.saleMrp).toFixed(2)
//       : "0.00";
//     const mfgDate = product.mfg_date || "N/A";
//     const expDate = product.exp_date || "N/A";

//     const productNamePart = product.product_name.substring(0, 3).toUpperCase();
//     const dbIdPart = dbName.slice(-3).toUpperCase();
//     const barcodeId = `${productId}-${productNamePart}-${dbIdPart}`;

//     const tenantBarcodeDir = path.join(__dirname, "../../barcodes", dbName);
//     if (!fs.existsSync(tenantBarcodeDir))
//       fs.mkdirSync(tenantBarcodeDir, { recursive: true });

//     const barcodeFileName = `barcode_${barcodeId}.png`;
//     const barcodeFilePath = path.join(tenantBarcodeDir, barcodeFileName);

//     const barcodeBuffer = await bwipjs.toBuffer({
//       bcid: "code128",
//       text: barcodeId,
//       scale: 5,
//       height: 40,
//       includetext: true,
//       textxalign: "center",
//       backgroundcolor: "FFFFFF",
//     });

//     const canvas = createCanvas(600, 600, "png");
//     const ctx = canvas.getContext("2d");
//     ctx.fillStyle = "white";
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     ctx.fillStyle = "black";
//     ctx.textAlign = "center";
//     ctx.font = "bold 36px Arial";
//     ctx.fillText(product.product_name.toUpperCase(), 300, 80);
//     ctx.font = "bold 28px Arial";
//     ctx.fillText(`MRP: ${productPrice}`, 150, 140);
//     ctx.fillText(`Sale: ${productSalePrice}`, 450, 140);

//     const formatDate = (date) => {
//       if (!date || date === "N/A") return "N/A";
//       const d = new Date(date);
//       return `${d.getDate().toString().padStart(2, "0")}-${(d.getMonth() + 1)
//         .toString()
//         .padStart(2, "0")}-${d.getFullYear()}`;
//     };

//     ctx.fillText(`MFG: ${formatDate(mfgDate)}`, 150, 200);
//     ctx.fillText(`EXP: ${formatDate(expDate)}`, 450, 200);

//     const barcodeImg = await loadImage(barcodeBuffer);
//     ctx.drawImage(barcodeImg, 50, 250, 500, 150);
//     ctx.font = "bold 30px Arial";
//     ctx.fillText(barcodeId, 300, 450);
//     ctx.fillText("POS 1.6 ANDROID", 300, 500);

//     const out = fs.createWriteStream(barcodeFilePath);
//     const stream = canvas.createPNGStream();
//     stream.pipe(out);

//     return new Promise((resolve, reject) => {
//       out.on("finish", async () => {
//         await db.query(
//           "UPDATE products SET barcode_id = ?, barcode_path = ? WHERE id = ?",
//           [barcodeId, barcodeFileName, productId]
//         );
//         resolve();
//       });
//       out.on("error", reject);
//     });
//   } catch (error) {
//     console.error(
//       `❌ Error generating barcode for Product ID ${productId}:`,
//       error
//     );
//   }
// };
