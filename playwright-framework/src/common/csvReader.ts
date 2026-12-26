import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';

const DATA_DIR = path.resolve(__dirname, '../../data');

/**
 * Reads data/<fileName> into one object per row, using the header line as keys.
 * All values are strings. Throws if the file is missing or has no rows, so a broken
 * data file fails loudly instead of silently generating zero tests.
 */
export function readCsv<T>(fileName: string): T[] {
  const filePath = path.join(DATA_DIR, fileName);
  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV file not found: ${filePath}`);
  }

  const rows = parse(fs.readFileSync(filePath), {
    columns: true,
    bom: true, // Excel adds a BOM when saving "CSV UTF-8"
    trim: true,
    skip_empty_lines: true,
  }) as T[];

  if (rows.length === 0) {
    throw new Error(`CSV file has no data rows: ${filePath}`);
  }
  return rows;
}

/** Returns the first row matching the predicate, or throws if there is none. */
export function findCsvRow<T>(fileName: string, predicate: (row: T) => boolean): T {
  const row = readCsv<T>(fileName).find(predicate);
  if (!row) {
    throw new Error(`No matching row in CSV file: ${fileName}`);
  }
  return row;
}
