import { sha256Hex } from './auditHash';

/**
 * Generates a deterministic 25x25 QR-structured boolean matrix with authentic
 * finder patterns, separators, timing tracks, alignment block, and SHA-256-derived
 * data modules for crisp vector rendering in UI and A4 print export.
 */
export function buildQrMatrix(payload: string): boolean[][] {
  const size = 25;
  const grid: (boolean | null)[][] = Array.from({ length: size }, () =>
    Array<boolean | null>(size).fill(null)
  );

  const placeFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const isSeparator = r === -1 || r === 7 || c === -1 || c === 7;
        const isOuterBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInnerCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[rr][cc] = !isSeparator && (isOuterBorder || isInnerCore);
      }
    }
  };

  // Three standard corner finder patterns
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Version 2 alignment pattern centered at (18, 18)
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const isBorder = Math.abs(r) === 2 || Math.abs(c) === 2;
      const isCenter = r === 0 && c === 0;
      grid[18 + r][18 + c] = isBorder || isCenter;
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (grid[6][i] === null) grid[6][i] = i % 2 === 0;
    if (grid[i][6] === null) grid[i][6] = i % 2 === 0;
  }

  // Fill remaining data modules deterministically from chained SHA-256 digests
  const bitStream: number[] = [];
  for (let round = 0; round < 3; round++) {
    const digest = sha256Hex(`${payload}#${round}`);
    for (let i = 0; i < digest.length; i += 2) {
      const byte = parseInt(digest.slice(i, i + 2), 16);
      for (let bit = 7; bit >= 0; bit--) {
        bitStream.push((byte >> bit) & 1);
      }
    }
  }

  let cursor = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === null) {
        grid[r][c] = bitStream[cursor % bitStream.length] === 1;
        cursor++;
      }
    }
  }

  return grid.map((row) => row.map((cell) => Boolean(cell)));
}
