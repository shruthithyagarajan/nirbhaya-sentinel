import { closeSync, fsyncSync, mkdirSync, openSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

/** Write JSON by fsyncing a sibling temp file, then renaming into place. */
export function writeJsonAtomic(targetPath: string, value: unknown): string {
  mkdirSync(path.dirname(targetPath), { recursive: true });
  const temporary = `${targetPath}.tmp`;
  const payload = `${JSON.stringify(value, null, 2)}\n`;
  const fd = openSync(temporary, "w");
  try {
    writeFileSync(fd, payload);
    fsyncSync(fd);
  } catch (error) {
    closeSync(fd);
    rmSync(temporary, { force: true });
    throw error;
  }
  closeSync(fd);
  try {
    renameSync(temporary, targetPath);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
  return targetPath;
}
