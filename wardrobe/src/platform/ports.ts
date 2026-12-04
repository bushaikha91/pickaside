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

/** اللون السائد في صورة (hex) أو null. */
export type ColorReader = (image: Blob) => Promise<string | null>;

export interface Platform {
  kind: 'web' | 'native';
  repo: StateRepository; images: ImageStore; media: MediaPicker; files: FileService;
  haptics: Haptics; enhancer: ImageEnhancer; fetchImage: FetchImage; readColor: ColorReader;
  backend: Backend;
}

/* ===== الحساب والأصدقاء والمشاركة (يتطلب سيرفر؛ بدونه التطبيق محلي بالكامل) ===== */
import type { SharePayload } from '../core/share';

export interface Profile { id: string; username: string; displayName: string }
export type AuthResult = { ok: true } | { ok: false; error: 'invalid' | 'exists' | 'username_taken' | 'weak_password' | 'bad_username' | 'network' | 'confirm_email' };
export interface AuthService {
  /** المستخدم الحالي أو null */
  me(): Promise<Profile | null>;
  onChange(cb: (p: Profile | null) => void): () => void;
  signUp(email: string, password: string, username: string): Promise<AuthResult>;
  signIn(email: string, password: string): Promise<AuthResult>;
  signOut(): Promise<void>;
  /** المستخدم اختار «متابعة بدون حساب» (يُحفظ على الجهاز) */
  guest(): boolean; setGuest(v: boolean): void;
}
export interface Friends { friends: Profile[]; incoming: Profile[]; outgoing: Profile[] }
export interface Inbox { id: string; from: Profile; createdAt: string; payload: SharePayload }
export type SocialError = 'network' | 'not_friends' | 'self' | 'duplicate' | 'not_found';
export interface SocialService {
  search(query: string): Promise<Profile[]>;
  friends(): Promise<Friends>;
  request(userId: string): Promise<SocialError | null>;
  respond(userId: string, accept: boolean): Promise<void>;
  removeFriend(userId: string): Promise<void>;
  /** يرفع الصور ثم ينشئ المشاركة لأصدقاء مقبولين فقط */
  share(payload: SharePayload, uploads: { key: string; blob: Blob }[], toUserIds: string[]): Promise<SocialError | null>;
  inbox(): Promise<Inbox[]>;
  /** رابط عرض/تنزيل صورة مشاركة (قد يكون موقّتاً) */
  imageUrl(shareId: string, path: string): Promise<string | null>;
  dismiss(shareId: string): Promise<void>;
}
export interface Backend { kind: 'none' | 'demo' | 'supabase'; auth: AuthService; social: SocialService }
