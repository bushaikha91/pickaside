# Smart Wardrobe: architecture review and roadmap

Response to section 27 of the vision document. Scope: review the current app, find the gaps that would block the vision, and decide what to do now versus later. Nothing here selects a hardware vendor or chip, and nothing claims RFID alone can prove cleanliness or wear.

## 1. What exists today

| Vision area | Current state |
|---|---|
| Wardrobe items | `Item`: name, type, user-managed category, color, brand, price, link, notes, `qty`, multi-photo `images[]`, added date. Items are stable ids. |
| Outfits | `Look` (saved), `ItemSet` (pieces worn together), `Wear` (actual wear with date and photo). Saved vs worn is already separated. |
| Wear log | `Wear{date,itemIds,photoId,note}`; selectors for most/least worn and idle items. |
| Trips | `Trip{start,end,lookIds}` plus packed flags and a summary selector. |
| Sharing, accounts | Ports `AuthService`/`SocialService`/`Backend`; demo and Supabase adapters; SQL + RLS written, not applied. |
| Architecture | Core is pure (no DOM or external imports), reducers are `(state,…)=>state`, ports/adapters for storage, images, camera, and backend. Boundaries are enforced by `scripts/check-boundaries.mjs`. Schema is versioned with `migrate()` (v3). |

Strengths for the vision: the ports/adapters layout is the right seam for a Hardware Integration Layer, and migrations already exist.

## 2. Gaps that would block the vision

1. **Identical pieces share one record.** `qty` counts duplicates, but the spec needs a permanent id per physical piece (tags, laundry, location, wear counts are per physical piece). Fix: split `Item` (product/model) from `Piece` (physical instance) while keeping the UI count.
2. **One state blob, no history.** Everything lives in one `AppState` snapshot. Wear events, status changes, and detections need an append-only event log; the snapshot becomes a projection.
3. **No status model.** There is no location, cleanliness, fit, lifecycle, or availability. These must be separate fields (spec section 11), with availability derived, never stored.
4. **Wear counts are derived from `wears` only.** Wears-since-wash needs a laundry event to reset it.
5. **No body data**, no history of measurements, no per-item fit state.
6. **Single user, local state.** No household, owner, or permission model. The Supabase schema covers friends and shares only.
7. **No source or confidence on state.** Spec requires showing whether a state is manual, inferred, or unconfirmed.
8. **Recommendations do not exist yet**, so they can be built to respect availability from the start.
9. **Backups and sharing exports** assume the current shape; both must go through `migrate()`.

## 3. Proposed foundation (Phase 1, no hardware needed)

All additive; existing features keep working.

- **Event log** (`core/events.ts`): `{id, type, itemId|pieceId, ts, source: 'manual'|'inferred'|'device', confidence, confirmed, meta}` with idempotency key for dedupe and late events. Types start with the manual subset: `ITEM_CREATED`, `ITEM_WORN`, `OUTFIT_PLANNED`, `OUTFIT_WORN`, `ITEM_ADDED_TO_LAUNDRY`, `WASH_COMPLETED`, `ITEM_PACKED`, `ITEM_LOCATION_CHANGED`. Corrections append a compensating event; nothing is rewritten.
- **Piece-level state** (`core/status.ts`): `location`, `cleanliness`, `fit`, `lifecycle`, each with `{value, source, at}`. `availability(piece, plans)` is a pure selector combining them with trips and planned outfits.
- **Identity**: `Piece.id` permanent; `tags: TagAssignment[]` (a separate record linking tag id and technology to a piece, replaceable, never the primary id).
- **Planning vs wearing**: add `OutfitPlan{date, itemIds}`; only `Wear` increments usage (already true for `Wear`).
- **Body**: `BodyMeasurement{date, fields…}` appended, never overwritten; fit state per piece with "needs retry" when measurements change.
- **Laundry**: `LaundryBatch{items, status}` and a wash-completed event that resets wears-since-wash.
- **Hardware seam**: a `DeviceGateway` port in `platform/ports.ts` that only emits raw detections. A pure `core/detection.ts` turns raw detections into proposed inferred events (dedupe, debounce, confidence), which the user can confirm or correct. Core never imports a vendor.
- **Privacy**: body data and detection history stay local or private-by-RLS, excluded from sharing payloads by construction (`core/share.ts` already whitelists fields).
- **Migration**: schema v4. Each `Item` becomes one product with `qty` pieces; wears map to `ITEM_WORN` events; no data dropped; covered by a migration test over v1–v3 fixtures.

## 4. Do now, later, not yet

**Now (Phase 1):** event log, piece split, status model with derived availability, body measurement history, laundry batches (manual), outfit plans, `DeviceGateway` port with a fake adapter, v4 migration and tests.

**Next (Phase 2):** availability-aware recommendations, travel optimizer, shopping simulator (separate sandbox state), style profile, analytics (cost per wear, health score with a transparent formula), household and permissions on the backend.

**Later:** NFC linking (Capacitor plugin behind the `DeviceGateway`/tag port), UHF proof of concept, then hardware products.

**Deferred on purpose:** vendor, chip, and protocol choices (MQTT, BLE, Wi-Fi) until the proof-of-concept tests in section 25 of the vision, with measurable acceptance criteria set beforehand (read accuracy, wet/stacked clothes, metal, out-of-zone reads, wash durability, cost).

## 5. Risks

- The piece split touches nearly every selector and the share format: biggest change, so do it first and alone.
- Event sourcing adds complexity; keep snapshot plus log, not log-only, until a real need appears.
- RFID will give presence in a zone, not wear or cleanliness; all such inferences stay suggestions the user confirms.
- Household permissions need real backend enforcement (RLS); untested until a Supabase project exists.

## 6. Order of work

1. Piece/Item split + v4 migration + tests.
2. Event log and manual wear, laundry, and location events.
3. Status model and availability selector, surfaced as a small "ready / in laundry" state in the closet.
4. Body measurements and fit state.
5. Outfit plans and availability-aware suggestions.
6. `DeviceGateway` port with fake adapter and detection-to-inference tests.
