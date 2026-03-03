const { print } = require("pdf-to-printer");
const puppeteer = require("puppeteer");
const path = require("path");

// -------------------------------
// Generate HTML dynamically
// -------------------------------
const generateReceiptHTML = (invoiceData, profileData) => {
  const date = new Date(invoiceData.created_at || Date.now());
  const customer = invoiceData.customer || {};
  const totals = invoiceData.computedtotals || {};

  const paidAmount =
    totals.finalAmount ?? totals.finalAmount ?? totals.finalAmount ?? 0;
  const subtotal = totals.subtotal ?? 0;
  const cgst = parseFloat(totals.cgst?.split("=")[1]?.trim() ?? 0).toFixed(2);
  const sgst = parseFloat(totals.sgst?.split("=")[1]?.trim() || 0).toFixed(2);

  const status = totals.status ?? "UnPaid";

  const upiString = `upi://pay?pa=${profileData.email}&pn=${encodeURIComponent(
    profileData.company_name || "Company",
  )}&am=${paidAmount}`;

  // -------------------------------
  // Items Table
  // -------------------------------
  const itemsHTML = (invoiceData.items || [])
    .map(
      (i) => `
      <div style="display:flex; justify-content:space-between; font-size:10px; font-weight:bold; margin-bottom:2px;">
        <div style="flex:2; min-width:50px; overflow:hidden; text-overflow:ellipsis;">${i.description || ""}</div>
        <div style="flex:1; text-align:center; min-width:20px;">${i.qty || 0}</div>
        <div style="flex:1; text-align:right; min-width:35px;">₹${i.rate || 0}</div>
        <div style="flex:1; text-align:right; min-width:50px;">₹${i.amount || 0}</div>
      </div>
      ${
        i.dis > 0
          ? `<div style="font-size:9px; margin-left:5px; color:#333;">
               Disc: ${i.dis}% | GST: ${i.gst || 0}%
             </div>`
          : ""
      }
    `,
    )
    .join("");

  // -------------------------------
  // Full HTML
  // -------------------------------
  return `
  <html>
  <head>
    <style>
      @page { size: 76mm auto; margin: 0; }
      body { font-family: Arial; font-size: 11px; margin:0; width:76mm; }
      hr { border-top: 1px dashed #000; margin:5px 0; }
      .center { text-align:center; }
      .bold { font-weight:bold; }
      .dashed-box { border: 2px dashed #000; padding: 3px; display: inline-block; }
      .row { display:flex; justify-content:space-between; font-size:11px; margin-bottom:2px; }
      .left { flex:1; }
      .right { width:60px; text-align:right; }
    </style>
  </head>
  <body>
    <!-- Header -->
    <div class="center bold" style="font-size:16px; margin-bottom:5px;">
      ${profileData.company_name || ""}
    </div>
    <div class="center" style="font-size:10px; margin-bottom:5px;">
      ${profileData.slogan || ""}<br/>
      ${profileData.address || ""}<br/>
      ${profileData.state || ""}, ${profileData.country || ""}<br/>
      Ph: ${profileData.phone || ""}<br/>
      GST: ${profileData.gstNumber || ""}
    </div>

    <hr/>
    <!-- Invoice Info -->
    <div>Invoice: ${invoiceData.invoice_no || ""}</div>
    <div>Date: ${date.toLocaleDateString()} ${date.toLocaleTimeString()}</div>
    <div>Customer: ${customer.name || "N/A"}</div>
    <div>Phone: ${customer.phone || "N/A"}</div>
    ${customer.gst_number ? `<div>GST: ${customer.gst_number}</div>` : ""}
    <hr/>

    <!-- Items -->
    ${itemsHTML}
    <hr/>

    <!-- Totals with discount and delivery charge -->
<div class="row">
  <span class="left">Subtotal:</span>
  <span class="right" style="width:80px; text-align:right;">₹${parseFloat(subtotal).toFixed(2)}</span>
</div>

<div class="row">
  <span class="left">Discount:</span>
  <span class="right" style="width:80px; text-align:right;">₹${parseFloat(totals.discount || 0).toFixed(2)}</span>
</div>

<div class="row">
  <span class="left">Delivery Charge:</span>
  <span class="right" style="width:80px; text-align:right;">₹${parseFloat(totals.deliveryCharge || totals.totalDeliveryCharge || 0).toFixed(2)}</span>
</div>

<div class="row">
  <span class="left">CGST:</span>
  <span class="right" style="width:80px; text-align:right;">₹${cgst}</span>
</div>

<div class="row">
  <span class="left">SGST:</span>
  <span class="right" style="width:80px; text-align:right;">₹${sgst}</span>
</div>

<div class="row" style="font-weight:bold; font-size:12px; margin-top:5px;">
  <span class="left">NET PAYABLE:</span>
  <span class="right" style="width:80px; text-align:right;">₹${parseFloat(paidAmount || 0).toFixed(2)}</span>
</div>



    <!-- Status -->
    <div class="center dashed-box" style="margin-top:5px; font-size:11px; font-weight:bold;">
      STATUS: ${status.toUpperCase()}
    </div>

    <!-- Bank Details -->
    ${
      profileData.bank_details
        ? `<div style="font-size:9px; border-top:2px dashed #000; margin-top:5px; padding-top:5px;">
             <div style="font-weight:bold;">BANK DETAILS:</div>
             <div>Bank: ${profileData.bank_details.bankName || ""}</div>
             <div>A/C: ${profileData.bank_details.accountNumber || ""}</div>
             <div>IFSC: ${profileData.bank_details.ifscCode || ""}</div>
             <div>Branch: ${profileData.bank_details.branchName || ""}</div>
           </div>`
        : ""
    }

    <!-- UPI QR -->
    <div class="center" style="margin-top:10px;">
      <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(
        upiString,
      )}" />
      <div style="font-size:10px; font-weight:bold;">SCAN TO PAY</div>
    </div>

    <!-- Footer -->
    <div class="center" style="font-size:9px; border-top:2px dashed #000; margin-top:10px; padding-top:5px;">
      THANK YOU FOR YOUR BUSINESS!<br/>
      Please visit again 🙏
    </div>
  </body>
  </html>
  `;
};

// -------------------------------
// Generate PDF
// -------------------------------
const createPdf = async (html, filePath) => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "load" });

  await page.pdf({
    path: filePath,
    width: "76mm",
    printBackground: true,
    margin: { top: "0mm", right: "0mm", bottom: "0mm", left: "0mm" },
  });

  await browser.close();
};

// -------------------------------
// Print PDF
// -------------------------------
const printPdf = async (filePath, printerName = "POS80 Printer") => {
  await print(filePath, { printer: printerName, silent: true });
};

// -------------------------------
// Controller function
// -------------------------------
const printReceiptController = async (req, res) => {
  try {
    const invoiceData = req.body.invoice;
    const profileData = req.body.profile;
    const printerName = req.body.printer || "POS80 Printer";

    if (!invoiceData || !profileData) {
      return res
        .status(400)
        .json({ success: false, error: "Invoice or profile missing" });
    }

    const html = generateReceiptHTML(invoiceData, profileData);
    const pdfPath = path.join(__dirname, "receipt.pdf");

    await createPdf(html, pdfPath);
    await printPdf(pdfPath, printerName);

    res.json({ success: true, message: "Receipt printed successfully!" });
  } catch (err) {
    console.error("Print failed:", err);
    res.status(500).json({ success: false, error: err.message });
  }
};

module.exports = { printReceiptController };
