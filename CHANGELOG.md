# Changelog

## 0.6.0 (29 Dec, 2026)

- **Breaking:** `listMedicines()`, `medicines()` and `search()` give a short record, `MedicineCard`, for each medicine. `listManufacturers()` and `manufacturers()` give a `ManufacturerCard`.
- **Breaking:** a medicine's `manufacturer` is a `MedicineManufacturer`: `id` and `name` are always there, and every other field only with `expand: "manufacturer"`.
- `view: "full"` on those calls gives the whole `Medicine` or `Manufacturer`, on a paid plan.
- `expand: "manufacturer"` on the medicine lists, `search()`, `getMedicine()` and `lookupMedicines()`, on a paid plan.
- `getMedicine()`, `lookupMedicines()` and `searchByBarcode()` still give whole records on every plan.
- `ErrorCode` lists `daily_search_limit`: a free or test key reached its searches for the day. It is not retried.
- Docs: the barcode call is in the list of methods, and the README says manufacturers.

How to upgrade: `brand`, `strength`, `dosage_form`, `price`, `price_per`, `product_image` and the IDs are on the card.
For more, call `getMedicine(uuid)`, or pass `view: "full"` on a paid plan.

## 0.5.1 (21 Dec, 2026)

- Fix: retry only `429 rate_limited`. `quota_exceeded`, `daily_page_limit`, `sweep_paused` and `daily_limit` throw at once.
- `ErrorCode` lists `plan_required`, `invalid_cursor`, `body_too_large`, `daily_page_limit`, `daily_limit`, `sweep_paused` and `busy`.
- Docs: free plan is 300 requests a month, lists and search return at most 10 items, lookup takes at most 10 refs.

## 0.5.0 (15 Dec, 2026)

- `search()` takes `offset` to page through the matches, and the list filters `form`, `manufacturer`, `type` and `dgdaListed`.
- `listMedicines()` and `medicines()` take `type` and `dgdaListed`.
- `Medicine.display_brand`: the brand to show people. The API has always sent it.
- Doc comments give the API's real limits: 1 to 10 on a page for lists and search.
- Add `searchByBarcode` for exact GTIN lookup with paging and manufacturer expansion.

## 0.4.0 (2 Dec, 2026)

- **Breaking:** `Medicine.manufacturer` is now the `Manufacturer` object (as `getManufacturer()` returns it) or `null`, not a string. Read `medicine.manufacturer?.name`.
- **Breaking:** removed `Medicine.manufacturer_id`. Read `medicine.manufacturer?.id`. The `manufacturer` list filter still takes a manufacturer ID.

## 0.3.0 (2 Dec, 2026)

- `Medicine.manufacturer_id`: the ID of the manufacturer, or `null`.
- `listMedicines()` and `medicines()` take `generic`, `form` and `manufacturer` filters.
- `lookupMedicines(refs)` reads 1 to 100 medicines in one `POST /v1/medicines/lookup`, with one `LookupItem` for each ref, in order. A ref that names no medicine comes back as `medicine: null` and an `error`, not a thrown error. Each ref counts as one request.
- `listManufacturers()`, `manufacturers()` (pages to the end with `for await`) and `getManufacturer(id)`, with the types `Manufacturer`, `ManufacturerName`, `ManufacturerAbout` and `ManufacturerPage`.
- Removed `"plan_limit"` from `ErrorCode`. The API no longer sends it.

## 0.2.0 (29 Nov, 2026)

- Removed `Medicine.source_url`. The API no longer sends `source_url`, the page a record was read from.
- Every picture in `product_image` and `images` is one Oushodh keeps, at `/v1/images/<sha256>.<jpg|png|webp>`: a picture can now be PNG or WebP as well as JPEG. The address of a picture at its source is never given.
- `price_source` and each price's and monograph's `source` are `dgda` or `other`.

## 0.1.0 (12 Nov, 2026)

- Published on npm as `@oushodh/sdk`, and as `oushodh` with the same code.
- First version of the SDK for the Oushodh API `/v1`.
- `Oushodh` client: `meta()`, `listMedicines()`, `medicines()` (pages to the end with `for await`), `search()`, `getMedicine()`, `imageUrl()` and `getImage()`.
- Types for every model in the OpenAPI spec: `Medicine`, `MedicineDetail`, `Monograph`, `Page`, `SearchResult` and `Meta`.
- One error class per family, all extending `OushodhError`.
- Retries on `429 rate_limited` (after `Retry-After`), on `5xx` and on network errors.
