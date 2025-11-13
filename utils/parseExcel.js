import fs from "fs";
import xlsx from "xlsx";

export function parseExcel(filePath) {
  if (!fs.existsSync(filePath)) throw new Error("File not found: " + filePath);
  const workbook = xlsx.readFile(filePath);
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];
  const rows = xlsx.utils.sheet_to_json(sheet, { defval: "" });
  // normalize keys to lowercase so user can use Name / name
  return rows.map(r => {
    const normalized = {};
    Object.keys(r).forEach(k => {
      normalized[k.toLowerCase().trim()] = r[k];
    });
    return normalized;
  });
}
