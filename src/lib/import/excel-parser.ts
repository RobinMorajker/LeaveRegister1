import ExcelJS from "exceljs";

export interface ParsedAssignment {
  doctorName: string;
  date: Date;
  leaveType: "EL" | "CCL";
  slot: number;
}

export interface ParseResult {
  assignments: ParsedAssignment[];
  errors: string[];
  doctorNames: string[];
}

/**
 * Parses an Excel file (.xlsx or .xlsm) for leave assignments.
 *
 * Expected format: Each sheet named after a month (e.g. "January", "February" ...)
 * Rows: each row represents a day
 * Columns: date column, then doctor columns with EL/CCL header indicators
 *
 * Fallback: generic parsing — looks for date column + doctor name cells with EL/CCL markers
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function parseExcelFile(buffer: Uint8Array): Promise<ParseResult> {
  const workbook = new ExcelJS.Workbook();
  // exceljs accepts Buffer-like objects; cast for compatibility
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await workbook.xlsx.load(buffer as any);

  const assignments: ParsedAssignment[] = [];
  const errors: string[] = [];
  const doctorNameSet = new Set<string>();

  const MONTH_MAP: Record<string, number> = {
    january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
    july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
  };

  for (const worksheet of workbook.worksheets) {
    const sheetName = worksheet.name.trim().toLowerCase();
    const monthIndex = MONTH_MAP[sheetName];

    if (monthIndex === undefined) continue;

    // Try to parse each row
    // Row 1 is assumed to be the header row with doctor names and leave types
    // Column 1 is the date, subsequent columns alternate between EL and CCL for each doctor

    const headerRow = worksheet.getRow(1);
    interface ColInfo { doctorName: string; leaveType: "EL" | "CCL"; }
    const columnInfo: Map<number, ColInfo> = new Map();

    // Parse header to identify columns
    let currentDoctor = "";
    headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      const val = String(cell.value ?? "").trim();
      if (val.startsWith("Dr.") || val.toLowerCase().startsWith("dr ")) {
        currentDoctor = val;
        doctorNameSet.add(val);
      } else if (val === "EL" || val === "CCL") {
        if (currentDoctor) {
          columnInfo.set(colNumber, { doctorName: currentDoctor, leaveType: val as "EL" | "CCL" });
        }
      }
    });

    // If no structured header found, try alternative format where
    // EL columns and CCL columns are separate sections
    if (columnInfo.size === 0) {
      // Look for a row that has EL or CCL markers
      let headerRowNum = 1;
      for (let r = 1; r <= Math.min(5, worksheet.rowCount); r++) {
        const row = worksheet.getRow(r);
        let hasLeaveType = false;
        row.eachCell({ includeEmpty: false }, (cell) => {
          const v = String(cell.value ?? "").toUpperCase();
          if (v === "EL" || v === "CCL") hasLeaveType = true;
        });
        if (hasLeaveType) { headerRowNum = r; break; }
      }

      // Try to find doctor names in a row above
      const doctorRow = headerRowNum > 1 ? worksheet.getRow(headerRowNum - 1) : null;
      const typeRow = worksheet.getRow(headerRowNum);

      if (doctorRow) {
        let lastDoctor = "";
        typeRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
          const v = String(cell.value ?? "").toUpperCase();
          if (v === "EL" || v === "CCL") {
            const doctorCell = doctorRow.getCell(colNumber);
            const docName = String(doctorCell.value ?? "").trim();
            if (docName && docName !== lastDoctor) {
              lastDoctor = docName;
              currentDoctor = docName;
              doctorNameSet.add(docName);
            }
            if (currentDoctor) {
              columnInfo.set(colNumber, { doctorName: currentDoctor, leaveType: v as "EL" | "CCL" });
            }
          }
        });
      }
    }

    // Now parse data rows
    const year = new Date().getFullYear();
    worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber <= 1) return;

      // First cell should be a date or day number
      const firstCell = row.getCell(1);
      let date: Date | null = null;

      if (firstCell.value instanceof Date) {
        date = firstCell.value;
      } else {
        const dayNum = parseInt(String(firstCell.value ?? ""), 10);
        if (!isNaN(dayNum) && dayNum >= 1 && dayNum <= 31) {
          date = new Date(Date.UTC(year, monthIndex, dayNum));
        }
      }

      if (!date || isNaN(date.getTime())) return;
      const utcDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

      columnInfo.forEach((info, colNumber) => {
        const cell = row.getCell(colNumber);
        const val = String(cell.value ?? "").trim();

        // Cell is filled = doctor is on leave that day
        if (val && val !== "0" && val.toLowerCase() !== "no" && val !== "-") {
          // Check if cell has a background fill (colored = assigned)
          const fill = cell.fill;
          const hasColor = fill && fill.type === "pattern" && fill.fgColor &&
            fill.fgColor.argb && fill.fgColor.argb !== "FF000000" && fill.fgColor.argb !== "FFFFFFFF";

          // Use value or color to detect assignment
          if (val || hasColor) {
            const doctorName = val.startsWith("Dr.") ? val : info.doctorName;
            doctorNameSet.add(doctorName);
            assignments.push({
              doctorName,
              date: utcDate,
              leaveType: info.leaveType,
              slot: 0, // will be reassigned during import
            });
          }
        }
      });
    });
  }

  // Re-assign slots per day+leaveType
  const slotCounters = new Map<string, number>();
  const result: ParsedAssignment[] = [];

  for (const a of assignments) {
    const key = `${a.date.toISOString()}_${a.leaveType}`;
    const slot = slotCounters.get(key) ?? 0;
    if (slot >= 4) {
      errors.push(
        `Slot overflow on ${a.date.toISOString().split("T")[0]} for ${a.leaveType}: ${a.doctorName} skipped`
      );
      continue;
    }
    slotCounters.set(key, slot + 1);
    result.push({ ...a, slot });
  }

  return {
    assignments: result,
    errors,
    doctorNames: Array.from(doctorNameSet).sort(),
  };
}
