# POS web: API gaps

| Endpoint | Expected | Got |
|---|---|---|
| `api/pos/store/settings`, `.../time-zone`, `api/pos/connectors`, `api/pos/fleet/store`, `api/pos/offline-approvals` | Usable by staff with the matching permission | `@Roles('seller')`: owner only, so these screens are hidden from staff |
| every `api/pos/*` route from the web | Always usable with the owner's login | Refused with 403 `POS_LEGACY_AUTH_DISABLED` if the server sets `POS_LEGACY_AUTH_ALLOWED=false` (production value not checked) |
| `GET api/pos/offline-approvals/:storeId` | Approver name, device name, what was approved | Audit rows with `employeeId` and `metadata {at, deviceId}` only; what was approved is not included |
