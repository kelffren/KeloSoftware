import { encode } from "uqr";

export function qrSvg(payload: string): string {
  const qr = encode(payload, { ecc: "M", border: 2 });
  let cells = "";
  for (let y = 0; y < qr.size; y += 1) {
    const row = qr.data[y] ?? [];
    for (let x = 0; x < qr.size; x += 1) {
      if (row[x]) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${qr.size} ${qr.size}" shape-rendering="crispEdges" role="img" aria-label="Código QR de vinculación"><rect width="${qr.size}" height="${qr.size}" fill="#f3efe6"/><g fill="#070706">${cells}</g></svg>`;
}
