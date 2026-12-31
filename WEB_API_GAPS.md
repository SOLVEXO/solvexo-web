# POS web: API gaps

| Endpoint | Expected | Got |
|---|---|---|
| `api/pos/store/settings`, `.../time-zone`, `api/pos/connectors`, `api/pos/fleet/store`, `api/pos/offline-approvals` | Usable by staff with the matching permission | `@Roles('seller')`: owner only, so these screens are hidden from staff |
| every `api/pos/*` route from the web | Always usable with the owner's login | Refused with 403 `POS_LEGACY_AUTH_DISABLED` if the server sets `POS_LEGACY_AUTH_ALLOWED=false` (production value not checked) |
| `GET api/pos/offline-approvals/:storeId` | Approver name, device name, what was approved | Audit rows with `employeeId` and `metadata {at, deviceId}` only; what was approved is not included |
| dashboard product create / edit (`api/products`) | Accepts `soldByWeight` | Only `api/pos/catalog-admin` does: the web sets it in a "Point of sale" card on Edit product (owner, after the first save); not on Add product, bulk editor or CSV |
| `api/discounts` with `pos.kind` `time_window` / `quantity_tier` / `bundle_price` without `onlyPos` | Online checkout ignores till-only kinds by itself | It skips only `onlyPos` ones, so such a discount would apply online at any hour: the web always saves these three kinds as till-only |
| `GET api/pos/sales/needs-review` (web: `pos-web`) | Paged, with search and filters | All flagged sales in one answer, newest 200, no paging |
| `GET api/pos/online-orders/:storeId` | Newest first, paged, filter by stage and type for the web | Built for till sync: oldest change first, stage filtered after paging. The web reads up to 10 pages of the period and filters itself |
| receipt delivery log | A list of receipts sent per sale | `api/pos/receipt-delivery` only returns which channels are on and sends; no read of past deliveries |
| POS release notes 1.0.5 | The text of the 1.0.5 notes to pre-fill | Not in the repo; the screen starts empty, the developer or owner types it |
| Platform POS overview (super admin) | Stores using POS, devices, sales totals across stores | No admin endpoint; no screen built |
| Admin KYB audit trail | `GET api/admin/kyb/submissions/:storeId/audit` | Not shown; the review dialog shows the application history only |
| Weighed product unit online | Which unit the price is for, and buying decimal quantities (0.750 kg) | Variant has only a `soldByWeight` flag (shown as "per kg"); the cart accepts whole numbers only |
| Pickup QR in order e-mails | E-mail shows the `SVXO:<order>` code | Sent by the backend; only the order page shows the code |
| Till gift cards online | A card sold at the till can be spent at checkout | Same collection on the backend; not tested with real data |
