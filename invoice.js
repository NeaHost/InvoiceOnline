window.invoicePrinter = {
  // =========================================================
  // HELPERS
  // =========================================================

  parseData(json) {
    return typeof json === "string" ? JSON.parse(json) : json;
  },

  escape(value) {
    return String(value ?? "").replace(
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
  },

  asset(path) {
    if (!path) return "";

    if (/^(https?:|data:|blob:)/i.test(path)) {
      return path;
    }

    return new URL(path, document.baseURI).href;
  },

  imageSrc(value) {
    if (!value) return "";
    return this.asset(String(value));
  },

  getFilename(data) {
    return (
      String(data.filename || "Invoice")
        .replace(/\.pdf$/i, "")
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
        .trim() || "Invoice"
    );
  },

  async waitForImages(doc) {
    await Promise.all(
      Array.from(doc.images).map(async (img) => {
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

    if (doc.fonts?.ready) {
      await doc.fonts.ready;
    }
  },

  // =========================================================
  // 1. PREVIEW
  // =========================================================

  printInvoice(json) {
    this.previewInvoice(json);
  },

  previewInvoice(json) {
    const data = this.parseData(json);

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

  // =========================================================
  // 2. PRINT RECEIPT
  // =========================================================

  async printReceipt(json) {
    const data = this.parseData(json);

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

      if (!doc) throw new Error("Cannot create print document.");

      doc.open();
      doc.write(this.buildInvoiceHTML(data, "receipt"));
      doc.close();

      await this.waitForImages(doc);

      const win = iframe.contentWindow;

      if (!win) throw new Error("Cannot access print window.");

      win.focus();
      win.print();
    } catch (error) {
      console.error("Invoice print failed:", error);
    } finally {
      setTimeout(() => iframe.remove(), 2000);
    }
  },

  // =========================================================
  // 3. DOWNLOAD / SHARE PDF
  // =========================================================

  async downloadInvoicePDF(json) {
    const data = this.parseData(json);
    const filename = this.getFilename(data);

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

      const pdfHtml = html.replace(
        "</head>",
        `<script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
        </head>`,
      );

      const doc = iframe.contentDocument;
      const win = iframe.contentWindow;

      if (!doc || !win) {
        throw new Error("Cannot create PDF document.");
      }

      doc.open();
      doc.write(pdfHtml);
      doc.close();

      // Wait for html2pdf.js to load.
      for (let i = 0; i < 100; i++) {
        if (typeof win.html2pdf === "function") break;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      if (typeof win.html2pdf !== "function") {
        throw new Error("PDF library failed to load.");
      }

      await this.waitForImages(doc);

      const invoice = doc.querySelector(".invoice");

      if (!invoice) {
        throw new Error("Invoice content was not found.");
      }

      const pdf = await win
        .html2pdf()
        .set({
          margin: 10,
          filename: `${filename}.pdf`,
          image: {
            type: "jpeg",
            quality: 1,
          },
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
        .toPdf()
        .get("pdf");

      const blob = pdf.output("blob");

      await this.shareInvoicePDF(blob, `${filename}.pdf`);
    } catch (error) {
      console.error("Invoice PDF failed:", error);
    } finally {
      setTimeout(() => iframe.remove(), 1000);
    }
  },

  async shareInvoicePDF(blob, filename) {
    const file = new File([blob], filename, {
      type: "application/pdf",
    });

    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },

  // =========================================================
  // 4. SHARE INVOICE IMAGE
  // =========================================================

  async shareInvoiceImage(json) {
    const data = this.parseData(json);
    const filename = this.getFilename(data);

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

      if (!doc || !win) {
        throw new Error("Cannot create image document.");
      }

      const html = this.buildInvoiceHTML(data, "pdf").replace(
        "</head>",
        `<script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
        </head>`,
      );

      doc.open();
      doc.write(html);
      doc.close();

      for (let i = 0; i < 100; i++) {
        if (typeof win.html2canvas === "function") break;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      if (typeof win.html2canvas !== "function") {
        throw new Error("html2canvas unavailable.");
      }

      await this.waitForImages(doc);

      const invoice = doc.querySelector(".invoice");

      if (!invoice) {
        throw new Error("Invoice not found.");
      }

      const canvas = await win.html2canvas(invoice, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      });

      const blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, "image/png");
      });

      if (!blob) {
        throw new Error("Image creation failed.");
      }

      const file = new File([blob], `${filename}.png`, {
        type: "image/png",
      });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          return;
        } catch (error) {
          if (error.name === "AbortError") return;
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = file.name;
      link.click();

      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (error) {
      console.error("Invoice image failed:", error);
    } finally {
      iframe.remove();
    }
  },

  // =========================================================
  // 5. BUILD INVOICE HTML
  // =========================================================

  buildInvoiceHTML(data, mode = "receipt") {
    const esc = (value) => this.escape(value ?? "");
    const isPhone = mode === "phone";
    const isPdf = mode === "pdf";

    const color = String(data.primaryColor || "333333").replace(/^#/, "");
    const logo = this.imageSrc(data.store_logg);
    const qrCode = this.imageSrc(data.qr_code);

    // -------------------------------------------------------
    // ITEMS
    // -------------------------------------------------------
    const rows = (data.items || [])
      .map(
        (item, index) => `
          <tr>
            <td class="item-name">${index + 1}. ${esc(item.name)}</td>
            <td class="center">${esc(item.qty)}</td>
            <td class="center">${esc(item.price)}</td>
            <td class="right">${esc(item.total)}</td>
          </tr>
        `,
      )
      .join("");

    // -------------------------------------------------------
    // BANK ACCOUNTS (logos + account info only)
    // -------------------------------------------------------
    const payments = (data.list_payment || [])
      .map((payment) => {
        const paymentLogo = this.imageSrc(payment.logo);
        return `
          <div class="bank">
            ${paymentLogo ? `<img src="${esc(paymentLogo)}" alt="">` : ""}
            <div class="bank-details">
              <div class="bank-name">${esc(payment.account_name)}</div>
              <div class="bank-number">${esc(payment.account_number)}</div>
            </div>
          </div>
        `;
      })
      .join("");

    // -------------------------------------------------------
    // WING / លេខវេលុយ (matches your Flutter snippet)
    // -------------------------------------------------------
    const wingLogos = (data.wing_logos || [])
      .map((src, idx) => {
        const resolved = this.imageSrc(src);
        if (!resolved) return "";
        return `
          <img
            class="wing-icon ${idx > 0 ? "bordered" : ""}"
            src="${esc(resolved)}"
            alt=""
          >
        `;
      })
      .join("");

    const wingSection = data.wing_enabled
      ? `
        <div class="wing-column">
          <div class="banks-title">${esc(data.wing_label || "លេខវេលុយ")}</div>
          ${
            data.wing_phone
              ? `<div class="wing-phone">${esc(data.wing_phone)}</div>`
              : ""
          }
          ${wingLogos ? `<div class="wing-logos">${wingLogos}</div>` : ""}
        </div>
      `
      : "";

    // -------------------------------------------------------
    // CENTERED HEADER (logo + title + thank-you)
    // -------------------------------------------------------
    const header = `
      <div class="header">
        ${logo ? `<img class="logo" src="${esc(logo)}" alt="">` : ""}
        <div class="store-details">
          ${
            data.thank_title
              ? `<div class="store-name">${esc(data.thank_title)}</div>`
              : ""
          }
          ${
            data.thankYou
              ? `<div class="thank-you">${esc(data.thankYou)}</div>`
              : ""
          }
        </div>
      </div>
    `;

    // -------------------------------------------------------
    // INVOICE INFORMATION
    // -------------------------------------------------------
    const information = `
      <div class="meta">
        ${
          data.inv
            ? `<div class="inv-row"><span class="inv-badge">${esc(data.inv)}</span></div>`
            : ""
        }
        ${
          data.customer
            ? `<div class="info">${esc(data.customerLabel || "Customer")} : ${esc(data.customer)}</div>`
            : ""
        }
        ${
          data.date
            ? `<div class="info">${esc(data.dateLabel || "Date")} : ${esc(data.date)}</div>`
            : ""
        }
      </div>
    `;

    // -------------------------------------------------------
    // SUMMARY
    // -------------------------------------------------------
    const showSubtotal = Boolean(data.subtotal && data.showSubtotal);
    const summary = `
      <div class="summary">
        ${
          showSubtotal
            ? `
              <div class="summary-row">
                <span>${esc(data.subtotalLabel || "Subtotal")}</span>
                <span>${esc(data.subtotal)}</span>
              </div>
            `
            : ""
        }
        <div class="summary-row">
          <span>${esc(data.shippingLabel || "Shipping")}</span>
          <span>${esc(data.shipping)}</span>
        </div>
        <div class="summary-row grand-total dashed">
          <span class="payment-label">${esc(data.paymentLabel || "Total")}</span>
          <span>${esc(data.total)}</span>
        </div>
        ${
          data.isDollar && data.totalKm
            ? `
              <div class="summary-row grand-total km-total">
                <span></span>
                <span>${esc(data.totalKm)}</span>
              </div>
            `
            : ""
        }
      </div>
    `;

    // -------------------------------------------------------
    // PAYMENT AREA
    // -------------------------------------------------------
    const paymentArea = `
      <div class="payment">
        ${
          qrCode
            ? `
              <div class="qr">
                <img src="${esc(qrCode)}" alt="KHQR">
                ${
                  data.qr_account
                    ? `<div class="qr-name">${esc(data.qr_account)}</div>`
                    : ""
                }
              </div>
            `
            : ""
        }
        ${summary}
      </div>
    `;

    // -------------------------------------------------------
    // BANK + WING ROW
    // -------------------------------------------------------
    const banks =
      payments || wingSection
        ? `
          <div class="banks">
            ${
              payments
                ? `
                  <div class="bank-column">
                    <div class="banks-title">${esc(data.bank_label || "Account Bank")}</div>
                    ${payments}
                  </div>
                `
                : ""
            }
            ${wingSection}
          </div>
        `
        : "";

    const note = data.jntNote
      ? `<div class="note">${esc(data.jntNote)}</div>`
      : "";

    const invoice = `
      <div class="invoice">
        ${header}
        ${information}
        <table>
          <thead>
            <tr>
              <th class="item-name">${esc(data.descLabel)}</th>
              <th class="center">${esc(data.qtyLabel)}</th>
              <th class="center">${esc(data.priceLabel)}</th>
              <th class="right">${esc(data.totalLabel)}</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        ${paymentArea}
        ${banks}
        ${note}
      </div>
    `;

    const controls = isPhone
      ? `
        <div class="preview-toolbar">
          <div class="preview-heading">
            <strong>Invoice Preview</strong>
            <span>Mobile receipt preview</span>
          </div>
          <div class="preview-actions">
            <button onclick="window.print()">Print Receipt</button>
            <button class="close-button" onclick="window.close()">Close</button>
          </div>
        </div>
        <div class="phone-stage">
          <div class="phone-frame">
            <div class="phone-screen">${invoice}</div>
          </div>
        </div>
      `
      : `<div class="page-wrap">${invoice}</div>`;

    return `
      <!DOCTYPE html>
      <html lang="km">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${esc(data.filename || "Invoice")}</title>
        <style>
          *, *::before, *::after { box-sizing: border-box; }
          html, body { margin: 0; padding: 0; }
          body {
            color: #1f2937;
            background: #fff;
            font-family: "Battambong", "Noto Sans Khmer", "Khmer OS System", sans-serif;
            font-size: 13px;
          }

          .preview-toolbar {
            position: sticky;
            top: 0;
            z-index: 10;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            padding: 12px 16px;
            background: #fff;
            border-bottom: 1px solid #e5e7eb;
            font-family: Arial, sans-serif;
          }
          .preview-heading { display: flex; flex-direction: column; gap: 2px; }
          .preview-heading strong { font-size: 14px; }
          .preview-heading span { color: #6b7280; font-size: 12px; }
          .preview-actions { display: flex; gap: 8px; }
          .preview-actions button {
            padding: 8px 12px;
            border: 0;
            border-radius: 7px;
            background: #${esc(color)};
            color: #fff;
            font-weight: 600;
            cursor: pointer;
          }
          .preview-actions .close-button { background: #e5e7eb; color: #1f2937; }

          .phone-stage { padding: 16px 10px; background: #e9edf2; }
          .phone-frame {
            width: 430px;
            max-width: 100%;
            margin: 0 auto;
            padding: 8px;
            border-radius: 28px;
            background: #202124;
          }
          .phone-screen {
            width: 100%;
            border-radius: 20px;
            overflow: hidden;
            background: #fff;
          }

          .page-wrap { padding: 0; background: #fff; }
          .invoice {
            width: 100%;
            max-width: 440px;
            margin: 0 auto;
            padding: 14px 12px;
            background: #fff;
          }

          .header {
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            gap: 6px;
            margin-bottom: 12px;
          }
          .logo {
            width: 64px;
            height: 64px;
            border-radius: 50%;
            object-fit: cover;
          }
          .store-name { font-size: 18px; font-weight: 700; line-height: 1.25; }
          .thank-you { color: #4b5563; font-size: 13.5px; overflow-wrap: anywhere; }

          .meta { margin-bottom: 12px; }
          .inv-row { margin-bottom: 6px; }
          .inv-badge {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 6px;
            background: #f3f4f6;
            font-weight: 700;
            font-size: 12px;
          }
          .info { margin: 4px 0; color: #374151; font-size: 12.5px; overflow-wrap: anywhere; }

          table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            font-size: 12.5px;
          }
          th {
            color: #fff;
            background: #${esc(color)};
            font-weight: 600;
            padding: 9px 6px;
          }
          td {
            padding: 10px 6px;
            border-bottom: 1px solid #e5e7eb;
            overflow-wrap: anywhere;
            vertical-align: middle;
          }
          th:first-child, td:first-child { width: 38%; }
          th:nth-child(2), td:nth-child(2) { width: 14%; }
          th:nth-child(3), td:nth-child(3) { width: 22%; }
          th:nth-child(4), td:nth-child(4) { width: 26%; }
          .item-name { text-align: left; }
          .center { text-align: center; }
          .right { text-align: right; }

          .payment {
            display: flex;
            gap: 12px;
            margin-top: 14px;
            align-items: flex-start;
          }
          .qr { width: 42%; flex-shrink: 0; text-align: center; }
          .qr img { display: block; width: 100%; height: auto; border-radius: 8px; }
          .qr-name { margin-top: 6px; font-weight: 700; font-size: 12px; overflow-wrap: anywhere; }

          .summary { flex: 1; min-width: 0; }
          .summary-row {
            display: flex;
            justify-content: space-between;
            align-items: baseline;
            gap: 8px;
            margin: 8px 0;
            font-size: 13px;
          }
          .summary-row > span:last-child { text-align: right; overflow-wrap: anywhere; }
          .dashed { border-top: 1px dashed #9ca3af; padding-top: 10px; }
          .grand-total { font-weight: 700; color: #15803d; font-size: 14px; }
          .km-total { margin-top: 2px; font-size: 13px; }
          .payment-label { color: #111827; font-weight: 700; }

          .banks {
            display: flex;
            gap: 14px;
            margin-top: 18px;
            padding-top: 12px;
            border-top: 1px solid #e5e7eb;
            align-items: flex-start;
          }
          .bank-column, .wing-column { flex: 1; min-width: 0; text-align: center; }
          .banks-title { font-weight: 700; font-size: 14px; margin-bottom: 8px; }

          .bank {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            margin-top: 8px;
          }
          .bank img {
            width: 44px;
            height: 44px;
            flex-shrink: 0;
            border-radius: 10px;
            object-fit: cover;
          }
          .bank-details { text-align: left; min-width: 0; font-size: 12px; overflow-wrap: anywhere; }
          .bank-name { font-weight: 700; }
          .bank-number { color: #374151; }

          .wing-phone { font-size: 14px; font-weight: 600; margin-bottom: 8px; }
          .wing-logos {
            display: flex;
            justify-content: center;
            gap: 10px;
          }
          .wing-icon {
            width: 44px;
            height: 44px;
            border-radius: 10px;
            object-fit: cover;
          }
          .wing-icon.bordered { border: 1px solid #e5e7eb; }

          .note {
            margin-top: 12px;
            padding: 8px 10px;
            border-radius: 8px;
            background: #fffbeb;
            color: #b45309;
            font-size: 12px;
            overflow-wrap: anywhere;
          }

          @page { size: auto; margin: 0; }

          @media screen and (max-width: 480px) {
            .phone-stage, .phone-frame, .phone-screen {
              padding: 0;
              margin: 0;
              border-radius: 0;
              background: #fff;
            }
            .invoice { max-width: 100%; padding: 10px; }
          }

          ${
            isPdf
              ? `
                .page-wrap { padding: 0; }
                .invoice { max-width: 100%; padding: 10px; }
              `
              : ""
          }

          @media print {
            .preview-toolbar { display: none !important; }
            .phone-stage, .phone-frame, .phone-screen, .page-wrap {
              padding: 0 !important;
              margin: 0 !important;
              background: #fff !important;
            }
            .invoice {
              width: ${isPhone ? "58mm" : "100%"} !important;
              max-width: none !important;
              padding: ${isPhone ? "2mm" : "0"} !important;
            }
          }
        </style>
      </head>
      <body>${controls}</body>
      </html>
    `;
  },
};
