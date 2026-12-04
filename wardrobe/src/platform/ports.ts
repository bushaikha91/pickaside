/**
 * عقود المنصة. الواجهة (ui) والمنطق (core) لا يعرفان إلا هذه الأنواع.
 * لتحويل التطبيق لنيتيف أو لتغيير التخزين/السحابة: غيّر التنفيذ فقط، لا الواجهة.
 */
import type { AppState } from '../core/types';

/** تخزين الحالة (JSON). اليوم IndexedDB؛ لاحقاً SQLite أو API مزامنة بدون لمس الباقي. */
export interface StateRepository { load(): Promise<unknown | null>; save(s: AppState): Promise<void> }

/** تخزين الصور كملفات منفصلة (Blobs) والحالة تحمل id فقط. */
export interface ImageStore {
  init(ids: string[]): Promise<void>;
  put(blob: Blob): Promise<string>;
  /** رابط جاهز للعرض (متزامن من الكاش) */
  url(id?: string | null): string | undefined;
  remove(id: string): Promise<void>;
  exportAll(ids: string[]): Promise<Record<string, string>>;
  importAll(map: Record<string, string>): Promise<void>;
}
export interface MediaPicker { pick(source: 'any' | 'camera'): Promise<Blob | null> }
/** تصدير/استيراد النسخ الاحتياطية */
export interface FileService { exportText(filename: string, text: string): Promise<void>; importText(): Promise<string | null> }
export interface Haptics { tap(): void }
/** تحسين صورة المنتج. المحلي بسيط؛ البعيد يستدعي خدمة ذكاء اصطناعي. */
export interface ImageEnhancer { enhance(input: Blob, opts: { removeBackground: boolean }): Promise<Blob> }
/** جلب صورة من رابط (على النيتيف بدون قيود CORS عبر CapacitorHttp) */
export type FetchImage = (url: string) => Promise<Blob | null>;

export interface Platform {
  kind: 'web' | 'native';
  repo: StateRepository; images: ImageStore; media: MediaPicker; files: FileService;
  haptics: Haptics; enhancer: ImageEnhancer; fetchImage: FetchImage;
}
