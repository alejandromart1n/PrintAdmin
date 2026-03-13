import { jsPDF } from "jspdf";

export const generarPDF = (cotizaciones, cliente, logo, returnBase64 = false) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 25;
  const rowHeight = 10;

  const colors = {
    primary: [130, 20, 30],
    secondary: [50, 50, 50],
    lightGray: [240, 240, 240],
    tableHeader: [110, 20, 30],
    tableRowAlt: [250, 250, 250],
  };

  const fonts = {
    title: ["helvetica", "bold"],
    normal: ["helvetica", "normal"],
    italic: ["helvetica", "italic"],
    bold: ["helvetica", "bold"],
  };

  // Barra superior
  doc.setFillColor(...colors.primary);
  doc.rect(0, 0, pageWidth, 18, "F");

  // Encabezado
  doc.setFont(...fonts.title);
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text("DISEÑOS Y PUBLICIDAD AM", pageWidth / 2, 10, { align: "center" });

  // Logo y contacto
  const infoStartY = 38;
  const infoSpacing = 6;
  const logoWidth = 37;
  const logoHeight = 25;

  let logoBottomY = infoStartY;

  if (logo) {
    const logoY = infoStartY - 10;
    doc.addImage(logo, "PNG", margin, logoY, logoWidth, logoHeight);
    logoBottomY = logoY + logoHeight;
  }

  doc.setFont(...fonts.normal);
  doc.setFontSize(11);
  doc.setTextColor(...colors.secondary);

  const contactX = pageWidth - margin;
  const contact = [
    "Tel./Fax: (999) 389-4591",
    "Calle 66 No. 622-A x 85 y 87, Centro, Mérida, Yucatán",
    "Correo: impresos.martin@gmail.com",
  ];

  contact.forEach((line, i) =>
    doc.text(line, contactX, infoStartY + infoSpacing * i, { align: "right" })
  );

  const lastContactY = infoStartY + infoSpacing * (contact.length - 1);
  const dividerY = Math.max(logoBottomY, lastContactY) + 10;

  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.5);
  doc.line(margin, dividerY, pageWidth - margin, dividerY);

  // Título
  const titleY = Math.max(infoStartY + 40, logoBottomY + 20);

  doc.setFont(...fonts.bold);
  doc.setFontSize(18);
  doc.setTextColor(...colors.primary);
  doc.text("NOTA VENTA", pageWidth / 2, titleY, { align: "center" });

  doc.setFont(...fonts.normal);
  doc.setFontSize(11);
  doc.setTextColor(...colors.secondary);

  doc.text(`Fecha: ${new Date().toLocaleDateString()}`, margin, titleY + 12);
  doc.text(
    `Cliente: ${cliente || "Desconocido"}`,
    pageWidth - margin,
    titleY + 12,
    { align: "right" }
  );

  // Tabla
  const startY = titleY + 28;

  const colWidths = [50, 20, 30, 30, 20, 20];
  const tableWidth = colWidths.reduce((a, b) => a + b, 0);
  const tableStartX = (pageWidth - tableWidth) / 2;

  const headers = [
    "Concepto",
    "Cantidad",
    "P. Unitario",
    "Subtotal",
    "IVA",
    "Total",
  ];

  doc.setFillColor(...colors.tableHeader);
  doc.rect(tableStartX, startY - rowHeight + 2, tableWidth, rowHeight, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont(...fonts.bold);
  doc.setFontSize(11);

  const colX = colWidths.reduce((acc, w, i) => {
    if (i === 0) acc.push(tableStartX);
    else acc.push(acc[i - 1] + colWidths[i - 1]);
    return acc;
  }, []);

  headers.forEach((text, i) => {
    const align = i === 0 ? "left" : "right";
    const offset = align === "left" ? 2 : colWidths[i] - 2;
    doc.text(text, colX[i] + offset, startY, { align });
  });

  // Filas
  doc.setFont(...fonts.normal);
  doc.setFontSize(11);
  doc.setTextColor(...colors.secondary);

  let lastY = startY;

  cotizaciones.forEach((p, i) => {
    const conceptoWidth = colWidths[0] - 4;
    const conceptoLines = doc.splitTextToSize(p.concepto, conceptoWidth);

    const rowHeightDynamic = Math.max(
      rowHeight,
      conceptoLines.length * 4 + 4
    );

    const posY = lastY + rowHeightDynamic;
    lastY = posY;

    if (i % 2 === 0) {
      doc.setFillColor(...colors.tableRowAlt);
      doc.rect(
        tableStartX,
        posY - rowHeightDynamic + 2,
        tableWidth,
        rowHeightDynamic,
        "F"
      );
    }

    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.1);
    doc.line(tableStartX, posY + 2, tableStartX + tableWidth, posY + 2);

    conceptoLines.forEach((line, j) => {
      const lineY = posY - rowHeightDynamic + 6 + j * 4;
      doc.text(line, colX[0] + 2, lineY, { align: "left" });
    });

    const values = [
      p.cantidad,
      `$${p.precioUnitario}`,
      `$${p.subtotal}`,
      p.iva ? `$${((p.total - p.subtotal) || 0).toFixed(2)}` : "0.00",
      `$${p.total}`,
    ];

    values.forEach((val, idx) => {
      const colIndex = idx + 1;
      const offset = colWidths[colIndex] - 2;

      const lineY =
        posY -
        rowHeightDynamic +
        6 +
        (rowHeightDynamic - rowHeight) / 2;

      doc.text(val, colX[colIndex] + offset, lineY, { align: "right" });
    });
  });

  const finalY = lastY + 10;

  // Totales
  const subtotal = cotizaciones.reduce(
    (a, p) => a + (parseFloat(p.subtotal) || 0),
    0
  );

  const iva = cotizaciones.reduce(
    (a, p) => a + (p.iva ? p.total - p.subtotal || 0 : 0),
    0
  );

  const total = subtotal + iva;

  doc.setFont(...fonts.bold);

  const labels = ["Subtotal:", "IVA (16%):", "Total:"];
  const valuesTotals = [subtotal, iva, total];

  labels.forEach((lbl, i) => {
    const y = finalY + 12 + i * 8;
    const isTotal = lbl.includes("Total");

    if (isTotal) {
      const boxX = colX[4];
      const boxY = y - 6;
      const boxWidth = colWidths[4] + colWidths[5];
      const boxHeight = 8;

      doc.setFillColor(255, 255, 255);
      doc.rect(boxX, boxY, boxWidth, boxHeight, "F");

      doc.setDrawColor(130, 20, 30);
      doc.setLineWidth(0.3);
      doc.rect(boxX, boxY, boxWidth, boxHeight);

      doc.setFontSize(13);
      doc.setTextColor(...colors.tableHeader);
    } else {
      doc.setFontSize(11);
      doc.setTextColor(...colors.primary);
    }

    doc.text(lbl, colX[4] + colWidths[4] - 2, y, { align: "right" });

    doc.setFont(...fonts.normal);
    doc.setTextColor(...colors.secondary);

    doc.text(
      `$${valuesTotals[i].toFixed(2)}`,
      colX[5] + colWidths[5] - 2,
      y,
      { align: "right" }
    );

    doc.setFont(...fonts.bold);
    doc.setTextColor(...colors.primary);
  });

  // Firma
  const firmaY = pageHeight - 30;
  doc.setFont(...fonts.italic);
  doc.setFontSize(12);
  doc.setTextColor(...colors.primary);
  doc.text("Atentamente,", pageWidth / 2, firmaY, { align: "center" });

  doc.setFont(...fonts.bold);
  doc.setFontSize(13);
  doc.text("Ing. Alejandro Martin", pageWidth / 2, firmaY + 10, { align: "center" });

  // Footer
  doc.setFont(...fonts.normal);
  doc.setFontSize(8);
  doc.setTextColor(...colors.secondary);
  doc.text(
    "Documento generado por Impresos Martin sin fines legales",
    pageWidth / 2,
    pageHeight - 10,
    { align: "center" }
  );

  // Salida
  if (returnBase64) {
    return doc.output("datauristring").split(",")[1];
  } else {
    doc.save(`Cotizacion_${cliente}.pdf`);
  }
};
