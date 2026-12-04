/**
 * Tìm ảnh có mặt khách. "Dấu khuôn mặt" là 128 số (face-api) lưu gọn thành 128 byte (int8, nhân 400) rồi base64.
 * Chỉ so sánh số, không có ảnh khuôn mặt nào được lưu hay gửi đi.
 */
export const SCALE = 400;

export interface AlbumPhoto { id: string; n?: string; w?: number; h?: number; f: string[] }
export interface Album { id: string; title: string; title_en?: string; date: string; place?: string; place_en?: string; folder: string; count: number; faces: number; updated_at: string; cover?: string }
export interface AlbumIndex { schema: number; albums: Album[] }
export interface AlbumFaces { schema: number; id: string; photos: AlbumPhoto[] }

export function encodeFace(d: ArrayLike<number>): string {
  const b = new Uint8Array(d.length);
  for (let i = 0; i < d.length; i++) b[i] = Math.max(-127, Math.min(127, Math.round(d[i] * SCALE))) & 0xff;
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
}

export function decodeFace(s: string): Float32Array {
  const raw = atob(s);
  const out = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    const v = raw.charCodeAt(i);
    out[i] = (v > 127 ? v - 256 : v) / SCALE;
  }
  return out;
}

export function distance(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return Math.sqrt(s);
}

/** Ngưỡng của face-api: dưới 0,5 là gần như chắc chắn cùng người; 0,5–0,55 là "có thể là bạn". */
export const SURE = 0.5;
export const MAYBE = 0.55;

export interface Match { photo: AlbumPhoto; d: number; sure: boolean }

/** Ảnh có khuôn mặt gần với một trong các dấu của khách nhất, xếp gần nhất trước. */
export function findMatches(photos: AlbumPhoto[], mine: ArrayLike<number>[], limit = MAYBE): Match[] {
  if (!mine.length) return [];
  const out: Match[] = [];
  for (const p of photos) {
    let best = Infinity;
    for (const f of p.f) {
      const v = decodeFace(f);
      for (const m of mine) best = Math.min(best, distance(v, m));
    }
    if (best < limit) out.push({ photo: p, d: best, sure: best < SURE });
  }
  return out.sort((a, b) => a.d - b.d);
}

/** Đường dẫn ảnh trên Google Drive (thư mục chia sẻ công khai theo link) */
export const thumbUrl = (id: string, w = 600) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${w}`;
export const downloadUrl = (id: string) => `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;
export const viewUrl = (id: string) => `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`;
