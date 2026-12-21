window.invoicePrinter = {
  // =========================================================
  // 1. PHONE PREVIEW
  // =========================================================
  previewInvoice(json) {
    const data = typeof json === "string" ? JSON.parse(json) : json;

    const previewWindow = window.open(
      "",
      "_blank",
      "width=460,height=950,resizable=yes,scrollbars=yes",
    );

    if (!previewWindow) {
      alert("Please allow pop-ups to preview the invoice.");
      return;
    }

    const html = this.buildInvoiceHTML(data, "phone");

    previewWindow.document.open();
    previewWindow.document.write(html);
    previewWindow.document.close();
  },

  async downloadInvoicePDF(json) {
    const data = typeof json === "string" ? JSON.parse(json) : json;

    const filename =
      String(data.filename || "Invoice")
        .replace(/\.pdf$/i, "")
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
        .trim() || "Invoice";

    const iframe = document.createElement("iframe");

    Object.assign(iframe.style, {
      position: "fixed",
      left: "-10000px",
      top: "0",
      width: "900px",
      height: "1200px",
      border: "0",
      pointerEvents: "none",
    });

    document.body.appendChild(iframe);

    try {
      const html = this.buildInvoiceHTML(data, "pdf");

      const pdfCss = `
        body {
          width: 190mm !important;
          margin: 0 !important;
          padding: 0 !important;
          background: white !important;
        }

        .invoice {
          width: 190mm !important;
          max-width: none !important;
          min-height: 0 !important;
          height: auto !important;
          margin: 0 !important;
          padding: 0 !important;
          box-sizing: border-box !important;
          background: white !important;
        }

        img {
          max-width: 100%;
        }

        tr, .header, .payment, .banks, .note {
          break-inside: avoid;
        }
      `;

      const pdfHtml = html
        .replace("</style>", `${pdfCss}</style>`)
        .replace(
          "</head>",
          `<script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script></head>`,
        );

      const frameWindow = iframe.contentWindow;
      const frameDocument = iframe.contentDocument;

      if (!frameWindow || !frameDocument) {
        throw new Error("Cannot create PDF document.");
      }

      await new Promise((resolve, reject) => {
        iframe.onload = resolve;
        iframe.onerror = () => reject(new Error("Failed to load PDF page."));

        frameDocument.open();
        frameDocument.write(pdfHtml);
        frameDocument.close();

        // Handle browsers where the load event already fired.
        if (frameDocument.readyState === "complete") {
          resolve();
        }
      });

      if (frameDocument.fonts) {
        await frameDocument.fonts.ready;
      }

      const images = Array.from(frameDocument.images);

      await Promise.all(
        images.map(async (img) => {
          if (!img.complete) {
            await new Promise((resolve) => {
              img.onload = resolve;
              img.onerror = resolve;
            });
          }

          if (img.naturalWidth > 0 && img.decode) {
            await img.decode().catch(() => {});
          }
        }),
      );

      if (typeof frameWindow.html2pdf !== "function") {
        throw new Error(
          "PDF library failed to load. Check your internet connection.",
        );
      }

      const invoice = frameDocument.querySelector(".invoice");

      if (!invoice) {
        throw new Error("Invoice content was not found.");
      }

      const pdfWorker = frameWindow
        .html2pdf()
        .set({
          margin: 10,
          filename: `${filename}.pdf`,
          image: { type: "jpeg", quality: 1 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff",
            logging: false,
            windowWidth: 900,
          },
          jsPDF: {
            unit: "mm",
            format: "a4",
            orientation: "portrait",
          },
          pagebreak: {
            mode: ["css", "legacy"],
            avoid: ["tr", ".header", ".payment", ".banks"],
          },
        })
        .from(invoice)
        .toPdf();

      const pdf = await pdfWorker.get("pdf");
      const pdfBlob = pdf.output("blob");

      await this.shareInvoicePDF(pdfBlob, `${filename}.pdf`);
    } catch (error) {
      console.error("Invoice PDF download failed:", error);
    } finally {
      setTimeout(() => iframe.remove(), 1000);
    }
  },
  
  async shareInvoicePDF(pdfBlob, filename) {
    const file = new File([pdfBlob], filename, { type: "application/pdf" });

    // Open the native share sheet if PDF sharing is supported.
    if (
      navigator.canShare &&
      navigator.canShare({ files: [file] }) &&
      navigator.share
    ) {
      await navigator.share({
        files: [file],
      });
      return;
    }

    // Fallback: download the PDF.
    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  async shareInvoiceImage(json) {
    const data = typeof json === "string" ? JSON.parse(json) : json;

    const iframe = document.createElement("iframe");

    Object.assign(iframe.style, {
      position: "fixed",
      left: "-10000px",
      top: "0",
      width: "900px",
      height: "1200px",
      border: "0",
    });

    document.body.appendChild(iframe);

    try {
      const doc = iframe.contentDocument;
      const win = iframe.contentWindow;

      const html = this.buildInvoiceHTML(data, "pdf").replace(
        "</head>",
        `<script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"><\/script></head>`,
      );

      doc.open();
      doc.write(html);
      doc.close();

      // Wait for the rendering library
      for (let i = 0; i < 50; i++) {
        if (typeof win.html2canvas === "function") break;
        await new Promise((r) => setTimeout(r, 100));
      }

      if (typeof win.html2canvas !== "function") {
        throw new Error("html2canvas unavailable");
      }

      await doc.fonts.ready;

      await Promise.all(
        Array.from(doc.images).map((img) => {
          if (img.complete) return Promise.resolve();

          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
          });
        }),
      );

      const invoice = doc.querySelector(".invoice");

      if (!invoice) {
        throw new Error("Invoice not found");
      }

      const canvas = await win.html2canvas(invoice, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      });

      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );

      if (!blob) throw new Error("Image creation failed");

      const file = new File([blob], `${data.filename || "Invoice"}.png`, {
        type: "image/png",
      });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Image share failed:", error);
      }
    } finally {
      iframe.remove();
    }
  },

  // =========================================================
  // 3. BUILD INVOICE HTML
  // =========================================================
  buildInvoiceHTML(data, mode = "receipt") {
    const esc = (value) =>
      String(value ?? "").replace(
        /[&<>"']/g,
        (char) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[char],
      );

    const asset = (path) => new URL(path, document.baseURI).href;

    const color = String(data.primaryColor || "333333").replace(/^#/, "");

    const isPhone = mode === "phone";

    const rows = (data.items ?? [])
      .map(
        (item, index) => `
          <tr>
            <td class="center">${index + 1}.</td>
            <td>${esc(item.name)}</td>
            <td class="center">${esc(item.qty)}</td>
            <td class="right">${esc(item.price)}</td>
            <td class="right">${esc(item.total)}</td>
          </tr>
        `,
      )
      .join("");

    const invoice = `
      <div class="invoice">
        <div class="header">
          <img
            class="logo"
            src="${asset("assets/assets/images/mey.jpg")}"
            alt=""
          >

          <div class="store-details">
            <div class="store-name">Rak Smey II</div>
            <div class="thank-you">${esc(data.thankYou)}</div>
          </div>
        </div>

        <div class="info">
          ${esc(data.sellerLabel)} : ${esc(data.seller)}
        </div>

        ${
          data.isWholesale
            ? `
              <div class="info">
                ${esc(data.customerLabel)} : ${esc(data.customer)}
              </div>
            `
            : ""
        }

        <div class="info">
          ${esc(data.dateLabel)} : ${esc(data.date)}
        </div>

        <table>
          <thead>
            <tr>
              <th></th>
              <th>${esc(data.descLabel)}</th>
              <th>${esc(data.qtyLabel)}</th>
              <th>${esc(data.priceLabel)}</th>
              <th>${esc(data.totalLabel)}</th>
            </tr>
          </thead>

          <tbody>${rows}</tbody>
        </table>

        <div class="payment">
          <div class="qr">
            <img
              src="${asset("assets/assets/images/khqr.jpg")}"
              alt="KHQR"
            >
            <div class="qr-name">Koy Reaksmey</div>
          </div>

          <div class="summary">
            ${
              data.isWholesale
                ? `
                  <div class="summary-row">
                    <span>${esc(data.itemsLabel)}</span>
                    <span>x ${(data.items ?? []).length}</span>
                  </div>

                  <div class="summary-row">
                    <span>${esc(data.totalLabel)}</span>
                    <span>${esc(data.subtotal)}</span>
                  </div>
                `
                : ""
            }

            <div class="summary-row">
              <span>${esc(data.shippingLabel)}</span>
              <span>${esc(data.shipping)}</span>
            </div>

            <div class="summary-row grand-total">
              <span class="payment-label">${esc(data.paymentLabel)}</span>
              <span>${esc(data.total)}</span>
            </div>

            ${
              data.isDollar
                ? `
                  <div class="summary-row grand-total">
                    <span></span>
                    <span>${esc(data.totalKm)}</span>
                  </div>
                `
                : ""
            }
          </div>
        </div>
      </div>
    `;

    const controls = isPhone
      ? `
        <div class="preview-toolbar">
          <div class="preview-heading">
            <strong>Invoice Preview</strong>
            <span>390 × 844 px phone layout</span>
          </div>

          <div class="preview-actions">
            <button onclick="printReceipt()">
              Print Receipt
            </button>

            <button class="close-button"
              onclick="window.close()">
              Close
            </button>
          </div>
        </div>

        <div class="phone-stage">
          <div class="phone-frame">
            <div class="phone-screen">
              ${invoice}
            </div>
          </div>
        </div>

        <script>
          function printReceipt() {
            if (
              window.opener &&
              window.opener.invoicePrinter
            ) {
              window.opener.invoicePrinter.printInvoice(
                JSON.stringify(window.previewInvoiceData)
              );
            } else {
              alert(
                "Please return to the POS page and try again."
              );
            }
          }
        </script>
      `
      : invoice;

    // The data is used only by the preview's Print button.
    // Escape "<" to prevent an embedded closing script tag.
    const safeData = JSON.stringify(data).replace(/</g, "\\u003c");

    return `
      <!DOCTYPE html>
      <html lang="km">
      <head>
        <meta charset="UTF-8">
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1"
        >

        <title>${esc(data.filename || "Invoice")}</title>

        <style>
          * {
            box-sizing: border-box;
          }

          html,
          body {
            margin: 0;
            padding: 0;
          }

          body {
            color: #222;
            font-family:
              "Battambong",
              "Noto Sans Khmer",
              "Khmer OS System",
              sans-serif;
            font-size: 12px;
          }

          /* ==============================
             PHONE PREVIEW TOOLBAR
          ============================== */

          .preview-toolbar {
            position: sticky;
            top: 0;
            z-index: 10;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            padding: 14px 20px;
            background: #fff;
            border-bottom: 1px solid #e5e7eb;
            font-family: Arial, sans-serif;
          }

          .preview-heading {
            display: flex;
            flex-direction: column;
            gap: 4px;
          }

          .preview-heading strong {
            font-size: 15px;
          }

          .preview-heading span {
            color: #6b7280;
            font-size: 12px;
          }

          .preview-actions {
            display: flex;
            gap: 8px;
          }

          .preview-actions button {
            padding: 9px 13px;
            border: 0;
            border-radius: 7px;
            background: #${esc(color)};
            color: white;
            font-weight: 600;
            cursor: pointer;
          }

          .preview-actions .close-button {
            background: #e5e7eb;
            color: #222;
          }

          .phone-stage {
            min-height: calc(100vh - 65px);
            padding: 30px 16px;
            background: #e9edf2;
          }

          .phone-frame {
            width: 430px;
            max-width: 100%;
            margin: 0 auto;
            padding: 12px;
            border: 1px solid #d1d5db;
            border-radius: 32px;
            background: #202124;
            box-shadow: 0 12px 40px rgba(0, 0, 0, 0.16);
          }

          .phone-screen {
            width: 100%;
            min-height: 844px;
            overflow: hidden;
            border-radius: 22px;
            background: #fff;
          }

          /* ==============================
             INVOICE LAYOUT
          ============================== */

          @page {
            size: A4;
            margin: 10mm;
          }

          .invoice {
            width: 190mm;
            margin: 0 auto;
            box-sizing: border-box;
            background: white;
          }

          @media print {
            .no-print {
              display: none !important;
            }
          }

          .header {
            display: flex;
            justify-content: center;
            align-items: center;
            gap: 12px;
            margin-bottom: 14px;
          }

          .logo {
            width: 50px;
            height: 50px;
            flex-shrink: 0;
            border-radius: 50%;
            object-fit: cover;
          }

          .store-details {
            min-width: 0;
            text-align: center;
          }

          .store-name {
            font-size: 18px;
            font-weight: bold;
          }

          .thank-you {
            overflow-wrap: anywhere;
            font-size:15px;
          }

          .muted {
            color: #555;
          }

          .info {
            margin: 5px 0;
            overflow-wrap: anywhere;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            font-size:14px;
          }

          th {
            color: white;
            background: #${esc(color)};
            font-weight: normal
          }

          th,
          td {
            padding: 8px 4px;
            border-bottom: 1px solid #e5e5e5;
            overflow-wrap: anywhere;
            word-break: normal;
          }

          th:first-child,
          td:first-child {
            width: 7%;
          }

          th:nth-child(2),
          td:nth-child(2) {
            width: 37%;
          }

          th:nth-child(3),
          td:nth-child(3) {
            width: 10%;
          }

          th:nth-child(4),
          td:nth-child(4) {
            width: 22%;
          }

          th:nth-child(5),
          td:nth-child(5) {
            width: 24%;
          }
                    /* Center Qty, Price, and Amount */
          .invoice table th:nth-child(3),
          .invoice table td:nth-child(3),
          .invoice table th:nth-child(4),
          .invoice table td:nth-child(4),
          .invoice table th:nth-child(5),
          .invoice table td:nth-child(5) {
            text-align: center !important;
            vertical-align: middle;
          }
          .center {
            text-align: center;
          }

          .right {
            text-align: right;
          }

          tr {
            break-inside: avoid;
          }

          /* ==============================
             PAYMENT & TOTALS
          ============================== */

          .payment {
            display: flex;
            gap: 12px;
            margin-top: 14px;
            align-items: flex-start;
          }

          .qr {
            width: 30%;
            flex-shrink: 0;
            text-align: center;
          }

          .qr img {
            display: block;
            width: 100%;
            height: auto;
          }

          .qr-name {
            margin-top: 4px;
            overflow-wrap: anywhere;
          }

          .summary {
            flex: 1;
            min-width: 0;
          }

          .summary-row {
            display: flex;
           font-size: 16px;
            justify-content: space-between;
            align-items: flex-start;
            gap: 6px;
            margin: 7px 0;
          }

          .summary-row > span {
            min-width: 0;
            overflow-wrap: anywhere;
          }

          .summary-row > span:last-child {
            text-align: right;
          }
          
          .grand-total {
            border-top: 1px dashed #888;
            padding-top: 10px;
            font-weight: bold;
            color: green;
            font-size: 16px;
              align-items: center; /* Vertical center */
          }
          .payment-label{
            font-weight: bold;
            color: black;
             font-size: 16px;
          }
          /* ==============================
             BANK DETAILS
          ============================== */

          .banks {
            display: flex;
            gap: 12px;
            margin-top: 20px;
            padding-top: 12px;
            border-top: 1px solid #eee;
          }

          .bank-column {
            flex: 1;
            min-width: 0;
          }

          .bank-title {
            text-align: center;
            font-size: 16px;
          }

          .bank {
            display: flex;
            align-items: center;
            gap: 6px;
            margin-top: 10px;
          }

          .bank img {
            width: 36px;
            height: 36px;
            flex-shrink: 0;
            object-fit: contain;
          }

          .bank-details {
            min-width: 0;
            overflow-wrap: anywhere;
          }

          .wing-number {
            margin-top: 10px;
            text-align: center;
            font-size: 14px;
            overflow-wrap: anywhere;
          }

          .wallet-logos {
            justify-content: center;
          }

          .note {
            margin-top: 14px;
            color: #d97706;
            overflow-wrap: anywhere;
          }

          /* ==============================
             SMALL PREVIEW WINDOWS
          ============================== */

          @media screen and (max-width: 480px) {
            .preview-toolbar {
              align-items: flex-start;
              flex-direction: column;
              padding: 12px;
            }

            .preview-actions {
              width: 100%;
            }

            .preview-actions button {
              flex: 1;
            }

            .phone-stage {
              padding: 12px 0;
            }

            .phone-frame {
              width: 100%;
              padding: 0;
              border: 0;
              border-radius: 0;
              box-shadow: none;
            }

            .phone-screen {
              min-height: 844px;
              border-radius: 0;
            }

            .invoice {
              padding: 16px;
            }
        

            .preview-toolbar {
              display: none !important;
            }

            .phone-stage {
              min-height: 0;
              margin: 0;
              padding: 0;
              background: #fff;
            }

            .phone-frame {
              width: 58mm;
              max-width: none;
              margin: 0;
              padding: 0;
              border: 0;
              border-radius: 0;
              box-shadow: none;
              background: #fff;
            }

            .phone-screen {
              width: 58mm;
              min-height: 0;
              overflow: visible;
              border-radius: 0;
            }

            .invoice {
              width: 58mm;
              min-height: 0;
              margin: 0;
              padding: 2mm;
              box-shadow: none;
            }

            .header,
            .payment,
            .banks {
              break-inside: avoid;
            }
          }
        </style>
      </head>

      <body>
        ${controls}

        ${
          isPhone
            ? `<script>
                window.previewInvoiceData = ${safeData};
              </script>`
            : ""
        }
      </body>
      </html>
    `;
  },
};
