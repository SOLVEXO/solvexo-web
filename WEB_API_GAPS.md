# POS web: API gaps

| Endpoint | Expected | Got |
|---|---|---|
| `api/pos/store/settings`, `.../time-zone`, `api/pos/connectors`, `api/pos/fleet/store`, `api/pos/offline-approvals` | Usable by staff with the matching permission | `@Roles('seller')`: owner only, so these screens are hidden from staff |
| every `api/pos/*` route from the web | Always usable with the owner's login | Refused with 403 `POS_LEGACY_AUTH_DISABLED` if the server sets `POS_LEGACY_AUTH_ALLOWED=false` (production value not checked) |
| `GET api/pos/offline-approvals/:storeId` | Approver name, device name, what was approved | Audit rows with `employeeId` and `metadata {at, deviceId}` only; what was approved is not included |
| dashboard product create / edit (`api/products`) | Accepts `soldByWeight` | Only `api/pos/catalog-admin` does: the web sets it in a "Point of sale" card on Edit product (owner, after the first save); not on Add product, bulk editor or CSV |
