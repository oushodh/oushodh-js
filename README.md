# Oushodh JavaScript SDK

The official JavaScript and TypeScript client for the Oushodh API.

[![CI](https://github.com/oushodh/oushodh-js/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/oushodh/oushodh-js/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/github/license/oushodh/oushodh-js)](LICENSE)
[![npm](https://img.shields.io/npm/v/@oushodh/sdk)](https://www.npmjs.com/package/@oushodh/sdk)
[![Node.js 20+](https://img.shields.io/badge/node-20%2B-5fa04e)](https://nodejs.org/)

## What Oushodh is

Oushodh serves Bangladesh medicine data over a REST API: brands, generics, prices and manufacturers. Make a key in the
member portal at [app.oushodh.dev](https://app.oushodh.dev), and read the docs at
[oushodh.dev/docs](https://oushodh.dev/docs).

The SDK is written in TypeScript and ships as ESM with types. It has no runtime dependencies: it uses the platform's
`fetch`. It needs Node.js 20 or newer, or another runtime with `fetch`.

## Install

```sh
npm install @oushodh/sdk
```

Or with pnpm:

```sh
pnpm add @oushodh/sdk
```

The same code is also on npm as `oushodh`. If you install that name, import from `"oushodh"` instead.

## Quickstart

Sign up at [app.oushodh.dev/sign-up](https://app.oushodh.dev/sign-up) with your email or Google. A new account starts
free: one key on a test app, 300 requests a month and 10 a minute. On the API keys page, add a test app, then make a
key for it. A key starts with `oush_` and is shown once. Keep it on your server: never put it in a web page, a mobile
app or a public repository. A production app needs a plan; plans start at $5 a month
([pricing](https://oushodh.dev/pricing)).

```sh
export OUSHODH_API_KEY=oush_...
```

```ts
import { Oushodh } from "@oushodh/sdk";

const oushodh = new Oushodh(); // reads OUSHODH_API_KEY

const result = await oushodh.search("paracetamol", { limit: 5 });

for (const medicine of result.items) {
  console.log(medicine.id, medicine.product_name);
}

const medicine = await oushodh.getMedicine("MED-012933");

console.log(medicine.product_name, medicine.prices.unit?.amount, "BDT a unit");
```

`new Oushodh({ apiKey: "oush_..." })` takes the key directly. With no key and no `OUSHODH_API_KEY`, the constructor
throws an `OushodhError`.

| Method                                                                                                           | Route                              | Returns                            |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ---------------------------------- |
| `meta()`                                                                                                         | `GET /v1/meta`                     | `Promise<Meta>`                    |
| `listMedicines({ limit, cursor, updatedSince, q, generic, form, manufacturer, type, dgdaListed, view, expand })` | `GET /v1/medicines`                | `Promise<Page>`                    |
| `medicines({ limit, cursor, updatedSince, q, generic, form, manufacturer, type, dgdaListed, view, expand })`     | `GET /v1/medicines`, each page     | `AsyncGenerator<MedicineCard>`     |
| `search(q, { limit, offset, form, manufacturer, type, dgdaListed, view, expand })`                               | `GET /v1/medicines/search`         | `Promise<SearchResult>`            |
| `searchByBarcode(code, { limit, offset, expand })`                                                               | `GET /v1/medicines/barcode`        | `Promise<SearchResult<Medicine>>`  |
| `getMedicine(ref, { expand })`                                                                                   | `GET /v1/medicines/{ref}`          | `Promise<MedicineDetail>`          |
| `lookupMedicines(refs, { expand })`                                                                              | `POST /v1/medicines/lookup`        | `Promise<LookupResult>`            |
| `listManufacturers({ limit, cursor, updatedSince, view })`                                                       | `GET /v1/manufacturers`            | `Promise<ManufacturerPage>`        |
| `manufacturers({ limit, cursor, updatedSince, view })`                                                           | `GET /v1/manufacturers`, each page | `AsyncGenerator<ManufacturerCard>` |
| `getManufacturer(id)`                                                                                            | `GET /v1/manufacturers/{id}`       | `Promise<Manufacturer>`            |
| `imageUrl(file)`                                                                                                 | none                               | the picture's address              |
| `getImage(file)`                                                                                                 | `GET /v1/images/{file}`            | `Promise<Uint8Array>`, the bytes   |

`meta()` names your account and counts the medicines your plan reads. Call it to check that a key works.

`getMedicine()` takes an ID in any profile, an old ID or a UUID. The answer always carries the medicine's current ID,
and its `monograph`.

Fields keep their API names, such as `product_name`. A value no source gives is `null`. The API only gains fields in
`/v1`, and the SDK keeps fields it does not know.

## Short and whole records

Lists and name search give a short record for each medicine, a `MedicineCard`: `id`, `uuid`, `product_name`, `brand`,
`strength`, `dosage_form`, `generic_name`, `manufacturer`, `price`, `price_per`, `product_image` and `last_updated`.
Manufacturer lists give a `ManufacturerCard`: `id`, `name`, `medicine_type`, `medicines` and `updated_at`.

`getMedicine()`, `lookupMedicines()`, `searchByBarcode()` and `getManufacturer()` give the whole record. On a paid plan,
`view: "full"` gives whole records on lists and search too, typed as `Medicine` or `Manufacturer`:

```ts
const page = await oushodh.listMedicines({ view: "full" });

console.log(page.items[0]?.prices.unit?.amount);
```

A medicine's `manufacturer` holds its `id` and `name`, or is `null` when the medicine has none on record. On a paid
plan, `expand: "manufacturer"` puts the whole manufacturer there. Without it, the other fields are `undefined`.

## Search by barcode

Use `searchByBarcode` for exact GTIN lookup. Pass the digits as a string to preserve leading zeroes. The API validates the check digit and returns reviewed package matches only. `limit` is 1 to 10 (default 10; a larger number returns 10), `offset` defaults to 0, and `expand` may be `manufacturer`.

```ts
const result = await oushodh.searchByBarcode("036000291452");
```

The result uses the same `items` and `total` shape as medicine search. A match identifies a product/package; it does not verify a particular pack's authenticity, batch, or expiry.

## Paging

`listMedicines()` returns one page: `items`, `next` and `total`. Pass `next` back as `cursor` for the next page.
`next` is `null` on the last page. `limit` is 1 to 10, and 10 when you leave it out; a larger number returns 10.

```ts
let page = await oushodh.listMedicines({ limit: 10 });

while (true) {
  for (const medicine of page.items) {
    // ...
  }

  if (page.next === null) {
    break;
  }

  page = await oushodh.listMedicines({ limit: 10, cursor: page.next });
}
```

`medicines()` does the same for you. Use it with `for await`: it yields every medicine and follows `next` to the end.

```ts
for await (const medicine of oushodh.medicines({ limit: 10 })) {
  console.log(medicine.id, medicine.product_name);
}
```

Search has no cursor. To page through every match, use `medicines({ q })`.

## Filters

`listMedicines()` and `medicines()` take five filters besides `q`. They are sent only when set, and they combine.

- `generic`: only medicines with this generic name, such as `"Paracetamol"`.
- `form`: only medicines in this dosage form, such as `"Tablet"`.
- `manufacturer`: only medicines of this manufacturer, by manufacturer ID (a number).
- `type`: one of `"allopathic"`, `"homoeopathic"`, `"herbal"`, `"ayurvedic"` or `"unani"`.
- `dgdaListed`: `true` for medicines on the DGDA register, `false` for the rest.

```ts
for await (const medicine of oushodh.medicines({ generic: "Paracetamol", form: "Tablet" })) {
  console.log(medicine.id, medicine.product_name, medicine.manufacturer?.name);
}
```

## Looking up many medicines

`lookupMedicines(refs)` reads 1 to 10 medicines in one call. A ref is an ID in any profile, an old ID or a UUID, as in
`getMedicine()`. The answer has one item for each ref, in the order you sent them.

```ts
const { items } = await oushodh.lookupMedicines(["MED-012933", "MED-999999"]);

for (const item of items) {
  if (item.medicine !== null) {
    console.log(item.ref, item.medicine.product_name);
  } else {
    console.log(item.ref, item.error?.code); // "not_found" or "ambiguous"
  }
}
```

A ref that names no medicine is not an error: its item has `medicine: null` and an `error` with a `code` and a
`message`. `ambiguous` means a display ID is in more than one profile: send the UUID. A request the API rejects, such
as an empty list or more than 10 refs, throws a `BadRequestError`. Each ref counts as one request against your
limits. The call is a read, so it is retried like a `GET`.

## Manufacturers

`listManufacturers()` returns one page of manufacturers that have at least one medicine, in ID order, with `items`,
`next` and `total`, and pages like `listMedicines()`. `manufacturers()` follows `next` to the end. Both take `limit`
(1 to 10), `cursor`, `updatedSince` and `view`.

```ts
for await (const manufacturer of oushodh.manufacturers({ limit: 10 })) {
  console.log(manufacturer.id, manufacturer.name, manufacturer.medicines);
}

const manufacturer = await oushodh.getManufacturer(42);

console.log(manufacturer.name, manufacturer.names, manufacturer.about?.paragraphs);
```

`name` is the DGDA register's spelling. `names` lists divisions (`role: "division"`) and other spellings
(`role: "name"`). `about` is a short profile, or `null`; while `about.reviewed` is `false`, no person has checked it.
The licence and address fields come from the DGDA list, and any value no source gives is `null`.
`getManufacturer()` throws a `NotFoundError` when no manufacturer has the ID.

## Keeping a copy in sync

Copy every medicine once, then fetch only what changed.

1. The first sync pages through every medicine and keeps the newest `last_updated`.
2. Each later sync passes that time as `updatedSince` and pages to the end. It gets the medicines changed at or after
   that time, oldest change first.

```ts
let since: string | undefined = await loadLastSync(); // undefined on the first sync

for await (const medicine of oushodh.medicines({ limit: 10, updatedSince: since })) {
  await saveMedicine(medicine.uuid, medicine);

  if (since === undefined || medicine.last_updated > since) {
    since = medicine.last_updated;
  }
}

await saveLastSync(since);
```

- `updatedSince` is a string in UTC, to the whole second, such as `2026-11-08T09:30:00Z`. The `last_updated` of a
  medicine is already in that form.
- The loop saves short records. To keep whole ones, add `view: "full"` on a paid plan.
- "At or after" means a change in the same second is never missed. The medicine that set the time comes back once
  more, so save by `uuid`.
- Store `uuid` as the key: it never changes. Show `id` to people.
- Medicines are never deleted and IDs are never reused, so a sync never has to remove one.

## Images

`product_image` is the address of the medicine's picture, or `null`. On a whole record, `images` lists
every picture, `product_image` first. An address under `/v1/images/` is a copy Oushodh keeps. It needs no key, so an `<img>` tag can show it, and it
never changes. Any other address belongs to the source, and it can move or be removed.

`getImage()` takes the file name, not the whole address, and sends no key:

```ts
const url = medicine.product_image;

if (url !== null && url.startsWith(oushodh.imageUrl(""))) {
  const jpeg = await oushodh.getImage(url.slice(url.lastIndexOf("/") + 1));
}
```

`imageUrl(file)` builds the address of a file, such as
`50d858e0985ecc7f60418aaf0cc5ab587f42c2570a884095a9e8ccacd0f6545c.jpg`.

## Errors

Every error extends `OushodhError`. It has `status` (the HTTP status), `code` (the API's error code) and `message`.
Match on the class or on `code`, never on `message`: the message is for people and may change.

| Class                 | Status | `code`                                                                                                      |
| --------------------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| `BadRequestError`     | 400    | `bad_request` or `invalid_cursor`                                                                           |
| `AuthenticationError` | 401    | `unauthorized`                                                                                              |
| `PlanError`           | 403    | `plan_expired` or `plan_required`                                                                           |
| `NotFoundError`       | 404    | `not_found`                                                                                                 |
| `OushodhError`        | 413    | `body_too_large`                                                                                            |
| `RateLimitError`      | 429    | `rate_limited`, `quota_exceeded`, `daily_page_limit`, `daily_search_limit`, `sweep_paused` or `daily_limit` |
| `ServerError`         | 5xx    | `internal` or `busy` (503)                                                                                  |
| `ConnectionError`     | none   | none: the network failed                                                                                    |
| `TimeoutError`        | none   | none: the attempt timed out                                                                                 |

`TimeoutError` extends `ConnectionError`. Both have `status` and `code` set to `null`. When an error body is not JSON,
`code` is `null` and the message is `HTTP <status>`. The key never appears in an error message or a URL.

```ts
import { NotFoundError, PlanError } from "@oushodh/sdk";

try {
  await oushodh.getMedicine("MED-999999");
} catch (error) {
  if (error instanceof NotFoundError) {
    // No medicine has that ID.
  } else if (error instanceof PlanError && error.code === "plan_expired") {
    // The account has no active plan.
  } else {
    throw error;
  }
}
```

## Retries and rate limits

Your plan sets how many requests each key may make in a minute (60 a minute on Developer). It also sets how many
requests your account may make in a month. See [Rate limits](https://oushodh.dev/docs/rate-limits).

An account with no plan is on the free tier: test apps only, one key, 10 requests a minute and 300 a month for the
whole account. On a plan, a test app's keys run at 10 a minute and share the plan's monthly requests.

- Over the minute's limit, the API answers `429 rate_limited`. The `Retry-After` header says how many seconds to wait.
  The client waits that long and tries again, up to `maxRetries` times. After that it throws a `RateLimitError` with
  the seconds in `retryAfter`.
- The client retries only `rate_limited`. It throws a `RateLimitError` at once for `quota_exceeded`, `daily_page_limit`,
  `daily_search_limit`, `sweep_paused` and `daily_limit`, and never sleeps on them. Their `Retry-After` runs to midnight
  in Bangladesh (Asia/Dhaka) or to the end of the month, and `retryAfter` holds those seconds. Stop the job and start
  again then.
- After a `5xx`, a network error or a timeout, the client backs off and tries again, up to `maxRetries` times. Each
  wait is about twice the last, with a random part, and at most 8 seconds.
- The client never retries a `400`, `401`, `403`, `404` or `413`: the same request gets the same answer.

Every route only reads, so a retry is always safe, including `lookupMedicines()`, which is a `POST`. Set `maxRetries: 0` to turn retries off.

## Plans

Every plan reads every medicine: lists, search, lookups by ID, images and `updated_since` sync. Plans differ in
requests a month, requests a minute per key, the number of API keys, and how many production apps the licence allows
(Developer 1, Team up to 5, Custom as agreed in writing). The portal enforces the production-app limit: an app
over it gets `403 app_limit`.

A `403 plan_required` means a free account asked for the manufacturer endpoints, `view: "full"` or
`expand: "manufacturer"`.

A `403 plan_expired` means the account's plan has ended, or a production app's key has no plan: the free tier runs test
apps only. The client throws a `PlanError` with `code` `plan_expired`. The API no longer sends `403 plan_limit`, and
`ErrorCode` no longer has a `"plan_limit"` member.

## Configuration

Pass options to the constructor:

```ts
const oushodh = new Oushodh({ apiKey: "oush_...", timeout: 10_000, maxRetries: 3 });
```

| Option       | Default                   | What it does                                                    |
| ------------ | ------------------------- | --------------------------------------------------------------- |
| `apiKey`     | `OUSHODH_API_KEY`         | Your API key.                                                   |
| `baseUrl`    | `https://api.oushodh.dev` | Where the API is.                                               |
| `timeout`    | `30000`                   | Milliseconds before one attempt gives up.                       |
| `maxRetries` | `2`                       | Retries after a `429 rate_limited`, a `5xx` or a network error. |
| `fetch`      | the platform's `fetch`    | Another `fetch` to use, for tests or a proxy.                   |

In your own tests, pass a `fetch` that answers without the network:

```ts
const oushodh = new Oushodh({
  apiKey: "oush_test_123",
  fetch: async () => Response.json({ client: "acme", id_profile: "default", medicines: 1, last_import: null }),
});
```

## Development

```sh
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

`pnpm lint` runs Biome, `pnpm typecheck` runs TypeScript and `pnpm test` runs Vitest. The tests pass their own
`fetch`. They never call the API.

## Licence

MIT. Copyright Oushodh. See [LICENSE](LICENSE).
