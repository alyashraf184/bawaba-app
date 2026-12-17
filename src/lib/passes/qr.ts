import "server-only";

import QRCode from "qrcode";

/**
 * A QR code image (as a data: URL) holding ONLY the pass token, nothing else.
 * Made on the server so the page needs no extra JavaScript.
 */
export async function qrDataUrl(token: string): Promise<string> {
  const svg = await QRCode.toString(token, { type: "svg", errorCorrectionLevel: "M", margin: 2 });
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
