# Changelog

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
