function parseNumber(val) {
  if (typeof val === "number") return isNaN(val) ? 0 : val;
  if (!val) return 0;
  let str = String(val).trim();
  str = str.replace(/rp/gi, "").replace(/\s+/g, "");
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(str)) {
    str = str.replace(/\./g, "").replace(",", ".");
  } else {
    str = str.replace(/[^0-9.-]+/g, "");
  }
  const num = Number(str);
  return isNaN(num) ? 0 : num;
}

function formatExcelDate(val) {
  if (!val) return "-";
  if (typeof val === "number" && val > 20000) {
    const date = new Date(Math.round((val - 25569) * 86400 * 1000));
    return date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  }
  const str = String(val).trim();
  return str || "-";
}

function normText(val) {
  return String(val || "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function detectExpenseCategory(rawCell) {
  const t = normText(rawCell);
  if (!t || t.includes("TOTAL") || t.includes("REKAP") || t.includes("PEMASUKAN")) return null;
  if (t === "POSKO" || t.endsWith(" POSKO")) return "POSKO";
  if (t === "LAIN-LAIN" || t === "LAIN - LAIN" || t.includes("LAIN-LAIN") || t.includes("LAIN LAIN")) return "LAIN-LAIN";
  if (t === "PROKER" || t.endsWith(" PROKER")) return "PROKER";
  if (t === "PDD" || t.endsWith(" PDD")) return "PDD";
  if (t === "KONSUMSI" || t.endsWith(" KONSUMSI")) return "KONSUMSI";
  return null;
}

// Parser Dinamis Berbasis Deteksi Header Kolom RAB KKN.xlsx
function parseRabWorkbook(workbook) {
  const sheetName =
    workbook.SheetNames.find((n) => n.toUpperCase().includes("LAPORAN")) || workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

  const members = [];
  const expenses = [];

  // 1. Deteksi Tabel PEMASUKAN ANGGOTA
  let memberHeaderFound = false;
  for (let r = 0; r < rows.length && !memberHeaderFound; r++) {
    const row = rows[r] || [];
    for (let c = 0; c < Math.min(row.length, 8); c++) {
      if (normText(row[c]) === "NAMA") {
        const namaCol = c;
        let noCol = Math.max(0, c - 1);
        let paidCol = -1;

        const scanRows = [rows[r] || [], rows[r + 1] || []];
        for (const sRow of scanRows) {
          for (let k = Math.max(0, c - 2); k <= Math.min(sRow.length - 1, c + 6); k++) {
            const h = normText(sRow[k]);
            if (h === "NO") noCol = k;
            if (h.includes("TOTAL") || h.includes("NOMINAL") || h.includes("JUMLAH")) {
              paidCol = k;
            } else if (paidCol === -1 && h.includes("IURAN")) {
              paidCol = k;
            }
          }
        }

        if (paidCol === -1) paidCol = namaCol + 2;

        const startDataRow =
          normText((rows[r + 1] || [])[namaCol]) === "" &&
          (normText((rows[r + 1] || [])[paidCol]).includes("TOTAL") ||
            normText((rows[r + 1] || [])[paidCol]).includes("IURAN"))
            ? r + 2
            : r + 1;

        for (let dr = startDataRow; dr < rows.length; dr++) {
          const dRow = rows[dr] || [];
          const cellNo = normText(dRow[noCol]);
          const cellName = String(dRow[namaCol] || "").trim();
          const normName = normText(cellName);

          if (cellNo.includes("TOTAL") || normName.includes("TOTAL") || normName.includes("JUMLAH")) {
            break;
          }

          if (cellName && normName !== "NAMA") {
            members.push({
              no: parseNumber(dRow[noCol]) || members.length + 1,
              name: cellName,
              note: "",
              paid: parseNumber(dRow[paidCol])
            });
          }
        }

        memberHeaderFound = true;
        break;
      }
    }
  }

  // 2. Deteksi 5 Blok Pengeluaran (POSKO, LAIN-LAIN, PROKER, PDD, KONSUMSI)
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r] || [];
    for (let c = 0; c < row.length; c++) {
      const category = detectExpenseCategory(row[c]);
      if (!category) continue;

      // Cari baris header kolom di 1..4 baris di bawah judul kategori
      let headerRowIdx = -1;
      let cols = null;

      for (let hr = r + 1; hr <= Math.min(rows.length - 1, r + 4); hr++) {
        const candidateRow = rows[hr] || [];
        const scanStart = Math.max(0, c - 2);
        const scanEnd = Math.min(candidateRow.length - 1, c + 8);

        let score = 0;
        let dateCol = -1;
        let nameCol = -1;
        let descCol = -1;
        let qtyCol = -1;
        let priceCol = -1;
        let totalCol = -1;
        let minCol = scanEnd;
        let maxCol = scanStart;

        for (let k = scanStart; k <= scanEnd; k++) {
          const h = normText(candidateRow[k]);
          if (!h) continue;

          const isHeaderWord =
            h === "NO" ||
            h.includes("TANGGAL") ||
            h.includes("TGL") ||
            h.includes("NAMA") ||
            h.includes("BARANG") ||
            h.includes("DESKRIPSI") ||
            h.includes("URAIAN") ||
            h.includes("JENIS") ||
            h.includes("KET") ||
            h.includes("JUMLAH") ||
            h.includes("QTY") ||
            h.includes("VOL") ||
            h.includes("HARGA") ||
            h.includes("SATUAN") ||
            h.includes("NOMINAL") ||
            h.includes("TOTAL");

          if (isHeaderWord) {
            score++;
            if (k < minCol) minCol = k;
            if (k > maxCol) maxCol = k;
          }

          if (h.includes("TANGGAL") || h.includes("TGL")) {
            dateCol = k;
          } else if (
            h.includes("NAMA") ||
            h.includes("BARANG") ||
            h.includes("DESKRIPSI") ||
            h.includes("URAIAN") ||
            h.includes("JENIS")
          ) {
            if (nameCol === -1) nameCol = k;
            else descCol = k;
          } else if (h.includes("KET")) {
            descCol = k;
          } else if ((h.includes("JUMLAH") || h.includes("QTY") || h.includes("VOL")) && !h.includes("HARGA")) {
            qtyCol = k;
          } else if (h.includes("HARGA") || h.includes("SATUAN")) {
            priceCol = k;
          } else if (h.includes("NOMINAL") || h.includes("TOTAL")) {
            totalCol = k;
          }
        }

        if (score >= 2 && maxCol >= minCol) {
          headerRowIdx = hr;
          cols = { dateCol, nameCol, descCol, qtyCol, priceCol, totalCol, minCol, maxCol };
          break;
        }
      }

      if (headerRowIdx === -1 || !cols) continue;

      // Baca baris item di bawah header sampai ketemu TOTAL atau judul kategori berikutnya
      for (let dr = headerRowIdx + 1; dr < rows.length; dr++) {
        const dRow = rows[dr] || [];
        let hitBoundary = false;

        for (let k = cols.minCol; k <= cols.maxCol; k++) {
          const cellVal = normText(dRow[k]);
          if (cellVal.includes("TOTAL") || detectExpenseCategory(cellVal)) {
            hitBoundary = true;
            break;
          }
        }
        if (hitBoundary) break;

        // Lewati jika baris ini adalah sisa sel gabungan header 2 baris
        const isSubHeader = [cols.nameCol, cols.descCol, cols.qtyCol, cols.priceCol, cols.totalCol].some((colIdx) => {
          if (colIdx === -1) return false;
          const v = normText(dRow[colIdx]);
          return v === "SATUAN" || v === "BARANG" || v === "HARGA SATUAN" || v === "NAMA BARANG";
        });
        if (isSubHeader) continue;

        const rawName = cols.nameCol !== -1 ? String(dRow[cols.nameCol] || "").trim() : "";
        const rawDesc = cols.descCol !== -1 ? String(dRow[cols.descCol] || "").trim() : "";
        const combinedName =
          rawName && rawDesc && rawName !== rawDesc
            ? `${rawName} - ${rawDesc}`
            : rawName || rawDesc;

        const dateVal = cols.dateCol !== -1 ? formatExcelDate(dRow[cols.dateCol]) : "-";
        const qtyVal = cols.qtyCol !== -1 ? parseNumber(dRow[cols.qtyCol]) : 0;
        const priceVal = cols.priceCol !== -1 ? parseNumber(dRow[cols.priceCol]) : 0;
        const totalVal =
          cols.totalCol !== -1
            ? parseNumber(dRow[cols.totalCol])
            : qtyVal > 0 && priceVal > 0
            ? qtyVal * priceVal
            : 0;

        if (combinedName || totalVal > 0) {
          expenses.push({
            category,
            date: dateVal,
            name: combinedName || `Item ${category}`,
            qty: qtyVal || (totalVal > 0 ? 1 : 0),
            unitPrice: priceVal,
            total: totalVal
          });
        }
      }
    }
  }

  if (members.length === 0 && expenses.length === 0) {
    throw new Error("Struktur tabel tidak ditemukan di lembar kerja.");
  }

  return {
    lastUpdated: new Date().toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "medium"
    }),
    sourceMode: "live-excel",
    members,
    expenses
  };
}


addEventListener('message',e=>{
 if(e.source!==parent || e.data?.op!=='parse' || !(e.data.bytes instanceof ArrayBuffer)) return;
 try{ const report=parseRabWorkbook(XLSX.read(e.data.bytes,{type:'array'})); parent.postMessage({id:e.data.id,report},'*');}
 catch{ parent.postMessage({id:e.data.id,error:'Struktur workbook tidak sesuai dengan format RAB KKN.'},'*');}
});