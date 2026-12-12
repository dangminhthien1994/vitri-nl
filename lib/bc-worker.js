// Quét NHIỀU mã vạch/QR trong 1 khung hình: giải mã → tô trắng chỗ vừa đọc → giải tiếp
importScripts('zxing.min.js');
const Z = self.ZXing;
const reader = new Z.MultiFormatReader();
const hints = new Map();
hints.set(Z.DecodeHintType.TRY_HARDER, true);
hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.QR_CODE, Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.CODE_39, Z.BarcodeFormat.CODE_93, Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.ITF, Z.BarcodeFormat.DATA_MATRIX, Z.BarcodeFormat.CODABAR, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.PDF_417]);
reader.setHints(hints);

function decodeOnce(gray, w, h) {
  const bin = [s => new Z.HybridBinarizer(s), s => new Z.GlobalHistogramBinarizer(s)];
  for (const B of bin) {
    try {
      const src = new Z.RGBLuminanceSource(gray, w, h);
      return reader.decodeWithState(new Z.BinaryBitmap(B(src)));
    } catch (e) { } finally { reader.reset(); }
  }
  return null;
}
function whiten(gray, w, h, pts, is2D, grow) {
  let x1 = Math.min(...pts.map(p => p[0])), x2 = Math.max(...pts.map(p => p[0]));
  let y1 = Math.min(...pts.map(p => p[1])), y2 = Math.max(...pts.map(p => p[1]));
  const span = Math.max(x2 - x1, y2 - y1, 20);
  // mã vạch 1D chỉ trả về 2 điểm trên 1 đường → nới rộng theo chiều dọc
  const px = is2D ? span * 0.25 : span * 0.1, py = is2D ? span * 0.25 : span * 0.08 * grow;
  x1 = Math.max(0, Math.floor(x1 - px)); x2 = Math.min(w - 1, Math.ceil(x2 + px));
  y1 = Math.max(0, Math.floor(y1 - py)); y2 = Math.min(h - 1, Math.ceil(y2 + py));
  for (let y = y1; y <= y2; y++) gray.fill(255, y * w + x1, y * w + x2 + 1);
}
onmessage = e => {
  const { id, w, h, buf, ox, oy, k } = e.data;
  const rgba = new Uint8ClampedArray(buf), gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; i < gray.length; i++, j += 4) gray[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
  const out = [], cnt = new Map();
  for (let n = 0; n < 12; n++) {
    const r = decodeOnce(gray, w, h);
    if (!r) break;
    const pts = (r.getResultPoints() || []).map(p => [p.getX(), p.getY()]);
    if (!pts.length) break;
    const fmt = r.getBarcodeFormat();
    const is2D = fmt === Z.BarcodeFormat.QR_CODE || fmt === Z.BarcodeFormat.DATA_MATRIX || fmt === Z.BarcodeFormat.PDF_417;
    const t = r.getText(), seen = cnt.get(t) || 0; cnt.set(t, seen + 1);
    if (!seen) out.push({ text: t, pts: pts.map(p => [ox + p[0] / k, oy + p[1] / k]) });
    // mã 1D: tô trắng dải hẹp trước, nếu đọc lại đúng mã đó thì nới rộng dần
    whiten(gray, w, h, pts, is2D, 1 + seen * 2);
  }
  postMessage({ id, out });
};
