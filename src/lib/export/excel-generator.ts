import ExcelJS from "exceljs";

interface LeaveAssignment {
  doctorName: string;
  date: Date;
  leaveType: "EL" | "CCL";
  slot: number;
}

interface Doctor {
  id: string;
  name: string;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export async function generateExcel(
  doctors: Doctor[],
  assignments: LeaveAssignment[],
  year: number
): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Leave Register 2026";
  workbook.created = new Date();

  for (let month = 0; month < 12; month++) {
    const worksheet = workbook.addWorksheet(MONTH_NAMES[month]);

    // Style helpers
    const headerFill: ExcelJS.Fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E40AF" },
    };

    const sundayFill: ExcelJS.Fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFEF3C7" },
    };

    const elFill: ExcelJS.Fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFD1FAE5" },
    };

    const cclFill: ExcelJS.Fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFEDE9FE" },
    };

    const headerFont: Partial<ExcelJS.Font> = {
      bold: true,
      color: { argb: "FFFFFFFF" },
    };

    // Column definitions: Date | Day | EL Slot 1 | EL Slot 2 | EL Slot 3 | EL Slot 4 | CCL Slot 1 | ... | CCL Slot 4
    worksheet.columns = [
      { header: "Date", key: "date", width: 8 },
      { header: "Day", key: "day", width: 6 },
      { header: "EL 1", key: "el0", width: 22 },
      { header: "EL 2", key: "el1", width: 22 },
      { header: "EL 3", key: "el2", width: 22 },
      { header: "EL 4", key: "el3", width: 22 },
      { header: "CCL 1", key: "ccl0", width: 22 },
      { header: "CCL 2", key: "ccl1", width: 22 },
      { header: "CCL 3", key: "ccl2", width: 22 },
      { header: "CCL 4", key: "ccl3", width: 22 },
    ];

    // Style header row
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell((cell) => {
      cell.fill = headerFill;
      cell.font = headerFont;
      cell.alignment = { horizontal: "center", vertical: "middle" };
      cell.border = {
        bottom: { style: "thin", color: { argb: "FFFFFFFF" } },
      };
    });
    headerRow.height = 24;

    // Add EL/CCL section headers (merge header row)
    // We'll add a sub-header for EL vs CCL sections
    worksheet.spliceRows(1, 0, [""]);  // Insert blank row at top
    const titleRow = worksheet.getRow(1);
    titleRow.getCell(1).value = `${MONTH_NAMES[month]} ${year}`;
    titleRow.getCell(1).font = { bold: true, size: 14, color: { argb: "FF1E3A8A" } };
    worksheet.mergeCells(1, 1, 1, 2);

    titleRow.getCell(3).value = "Earned Leave (EL)";
    titleRow.getCell(3).font = { bold: true, color: { argb: "FF065F46" } };
    titleRow.getCell(3).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD1FAE5" } };
    titleRow.getCell(3).alignment = { horizontal: "center" };
    worksheet.mergeCells(1, 3, 1, 6);

    titleRow.getCell(7).value = "Child Care Leave (CCL)";
    titleRow.getCell(7).font = { bold: true, color: { argb: "FF5B21B6" } };
    titleRow.getCell(7).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEDE9FE" } };
    titleRow.getCell(7).alignment = { horizontal: "center" };
    worksheet.mergeCells(1, 7, 1, 10);

    titleRow.height = 28;

    // Build assignment lookup
    const assignmentMap = new Map<string, string>();
    for (const a of assignments) {
      if (a.date.getUTCFullYear() === year && a.date.getUTCMonth() === month) {
        const key = `${a.date.toISOString().split("T")[0]}_${a.leaveType}_${a.slot}`;
        assignmentMap.set(key, a.doctorName);
      }
    }

    // Add data rows
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    let dataRowNum = 3; // After title and header rows

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(Date.UTC(year, month, day));
      const dateStr = date.toISOString().split("T")[0];
      const dayName = DAY_NAMES[date.getUTCDay()];
      const isSunday = date.getUTCDay() === 0;

      const rowData = {
        date: day,
        day: dayName,
        el0: assignmentMap.get(`${dateStr}_EL_0`) ?? "",
        el1: assignmentMap.get(`${dateStr}_EL_1`) ?? "",
        el2: assignmentMap.get(`${dateStr}_EL_2`) ?? "",
        el3: assignmentMap.get(`${dateStr}_EL_3`) ?? "",
        ccl0: assignmentMap.get(`${dateStr}_CCL_0`) ?? "",
        ccl1: assignmentMap.get(`${dateStr}_CCL_1`) ?? "",
        ccl2: assignmentMap.get(`${dateStr}_CCL_2`) ?? "",
        ccl3: assignmentMap.get(`${dateStr}_CCL_3`) ?? "",
      };

      const row = worksheet.addRow(rowData);
      row.height = 20;

      // Style based on Sunday
      row.eachCell({ includeEmpty: true }, (cell, colNum) => {
        if (isSunday) {
          cell.fill = sundayFill;
          cell.font = { color: { argb: "FF92400E" } };
        } else {
          // EL columns (3-6)
          if (colNum >= 3 && colNum <= 6 && (cell.value as string)) {
            cell.fill = elFill;
          }
          // CCL columns (7-10)
          if (colNum >= 7 && colNum <= 10 && (cell.value as string)) {
            cell.fill = cclFill;
          }
        }

        cell.border = {
          top: { style: "hair", color: { argb: "FFE5E7EB" } },
          left: { style: "hair", color: { argb: "FFE5E7EB" } },
          bottom: { style: "hair", color: { argb: "FFE5E7EB" } },
          right: { style: "hair", color: { argb: "FFE5E7EB" } },
        };
        cell.alignment = { horizontal: "left", vertical: "middle" };
      });

      dataRowNum++;
    }

    // Freeze first two rows
    worksheet.views = [{ state: "frozen", ySplit: 2 }];
  }

  // Summary sheet with all assignments
  const summarySheet = workbook.addWorksheet("Summary");
  summarySheet.columns = [
    { header: "Doctor", key: "doctor", width: 25 },
    { header: "Date", key: "date", width: 14 },
    { header: "Day", key: "day", width: 8 },
    { header: "Leave Type", key: "leaveType", width: 12 },
    { header: "Slot", key: "slot", width: 8 },
  ];

  const summaryHeader = summarySheet.getRow(1);
  summaryHeader.font = { bold: true, color: { argb: "FFFFFFFF" } };
  summaryHeader.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E40AF" } };
  summaryHeader.height = 22;

  const sortedAssignments = [...assignments].sort(
    (a, b) => a.date.getTime() - b.date.getTime() || a.leaveType.localeCompare(b.leaveType) || a.slot - b.slot
  );

  for (const a of sortedAssignments) {
    if (a.date.getUTCFullYear() !== year) continue;
    summarySheet.addRow({
      doctor: a.doctorName,
      date: a.date.toISOString().split("T")[0],
      day: DAY_NAMES[a.date.getUTCDay()],
      leaveType: a.leaveType,
      slot: a.slot + 1,
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer as ArrayBuffer);
}
