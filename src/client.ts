import { OushodhError } from "./errors/index.js";
import { type FetchLike, Transport } from "./http/transport.js";
import type {
  LookupResult,
  Manufacturer,
  ManufacturerCard,
  ManufacturerPage,
  Medicine,
  MedicineCard,
  MedicineDetail,
  MedicineType,
  Meta,
  Page,
  SearchResult,
} from "./models/index.js";

export const VERSION = "0.6.0";

export type { FetchLike };

export type View = "card" | "full";

export interface OushodhOptions {
  /** An API key from the member portal. Defaults to the `OUSHODH_API_KEY` environment variable. */
  apiKey?: string;
  /** Defaults to `https://api.oushodh.dev`. */
  baseUrl?: string;
  /** Milliseconds before one attempt gives up. Defaults to 30000. */
  timeout?: number;
  /** Retries after a 429, a 5xx or a network error. Defaults to 2. */
  maxRetries?: number;
  /** A `fetch` to use instead of the platform's, for tests or proxies. */
  fetch?: FetchLike;
}

export interface ListMedicinesParams {
  /** Medicines on one page, 1 to 10. The API's default is 10; a larger number returns 10. */
  limit?: number;
  /** The `next` value from the page before. */
  cursor?: string;
  /** Only medicines changed at or after this time, written like `2026-11-08T09:30:00Z`. */
  updatedSince?: string;
  /** Only medicines whose brand, generic or manufacturer starts with these words, or whose ID matches. */
  q?: string;
  /** Only medicines with this generic name. */
  generic?: string;
  /** Only medicines in this dosage form, such as `Tablet`. */
  form?: string;
  /** Only medicines of this manufacturer, by manufacturer ID. */
  manufacturer?: number;
  /** Only medicines of this type. */
  type?: MedicineType;
  /** `true`: only medicines on the DGDA register. `false`: only those not on it. */
  dgdaListed?: boolean;
  /** `card` (the default): short records. `full`: whole records. Needs a paid plan: a free key gets `403 plan_required`. */
  view?: View;
  /** `manufacturer`: each medicine's whole manufacturer object. Needs a paid plan: a free key gets `403 plan_required`. */
  expand?: "manufacturer";
}

export interface ListManufacturersParams {
  /** Manufacturers on one page, 1 to 10. The API's default is 10; a larger number returns 10. */
  limit?: number;
  /** The `next` value from the page before. */
  cursor?: string;
  /** Only manufacturers changed at or after this time, written like `2026-11-08T09:30:00Z`. */
  updatedSince?: string;
  /** `card` (the default): short records. `full`: whole records. Needs a paid plan: a free key gets `403 plan_required`. */
  view?: View;
}

export interface SearchParams {
  /** Most medicines to return, 1 to 10. The API's default is 10; a larger number returns 10. */
  limit?: number;
  /** Skip this many of the best matches, to show the next page. The API's default is 0. */
  offset?: number;
  /** Only medicines in this dosage form, such as `Tablet`. */
  form?: string;
  /** Only medicines of this manufacturer, by manufacturer ID. */
  manufacturer?: number;
  /** Only medicines of this type. */
  type?: MedicineType;
  /** `true`: only medicines on the DGDA register. `false`: only those not on it. */
  dgdaListed?: boolean;
  /** `card` (the default): short records. `full`: whole records. Needs a paid plan: a free key gets `403 plan_required`. */
  view?: View;
  /** `manufacturer`: each medicine's whole manufacturer object. Needs a paid plan: a free key gets `403 plan_required`. */
  expand?: "manufacturer";
}

export interface BarcodeSearchParams {
  /** Medicines on one page, 1 to 10. The API's default is 10; a larger number returns 10. */
  limit?: number;
  /** Skip this many exact matches. The API's default is 0. */
  offset?: number;
  /** `manufacturer`: each medicine's whole manufacturer object. Needs a paid plan: a free key gets `403 plan_required`. */
  expand?: "manufacturer";
}

export interface MedicineParams {
  /** `manufacturer`: each medicine's whole manufacturer object. Needs a paid plan: a free key gets `403 plan_required`. */
  expand?: "manufacturer";
}

type Full = { view: "full" };

type Query = Record<string, string | number | boolean | undefined>;

function envKey(): string | undefined {
  const process = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;

  return process?.env?.OUSHODH_API_KEY;
}

export class Oushodh {
  readonly baseUrl: string;
  readonly timeout: number;
  readonly maxRetries: number;
  readonly #transport: Transport;

  constructor(options: OushodhOptions = {}) {
    const apiKey = options.apiKey ?? envKey();

    if (!apiKey) {
      throw new OushodhError("No API key. Pass apiKey or set the OUSHODH_API_KEY environment variable.", null, null);
    }

    this.baseUrl = (options.baseUrl ?? "https://api.oushodh.dev").replace(/\/+$/, "");
    this.timeout = options.timeout ?? 30_000;
    this.maxRetries = options.maxRetries ?? 2;
    this.#transport = new Transport({
      apiKey,
      fetch: options.fetch ?? ((input, init) => fetch(input, init)),
      timeout: this.timeout,
      maxRetries: this.maxRetries,
      userAgent: `oushodh-js/${VERSION}`,
    });
  }

  /** The account the key belongs to. Use it to check that a key works. */
  meta(): Promise<Meta> {
    return this.#json("/v1/meta", {});
  }

  /** One page of medicines, in the order of their permanent number. Short records, unless `view` is `full`. */
  listMedicines(params: ListMedicinesParams & Full): Promise<Page<Medicine>>;
  listMedicines(params?: ListMedicinesParams): Promise<Page>;
  listMedicines(params: ListMedicinesParams = {}): Promise<Page> {
    return this.#json("/v1/medicines", {
      limit: params.limit,
      cursor: params.cursor,
      updated_since: params.updatedSince,
      q: params.q,
      generic: params.generic,
      form: params.form,
      manufacturer: params.manufacturer,
      type: params.type,
      dgda_listed: params.dgdaListed,
      view: params.view,
      expand: params.expand,
    });
  }

  /** Every medicine, page after page, to the end. */
  medicines(params: ListMedicinesParams & Full): AsyncGenerator<Medicine, void, undefined>;
  medicines(params?: ListMedicinesParams): AsyncGenerator<MedicineCard, void, undefined>;
  async *medicines(params: ListMedicinesParams = {}): AsyncGenerator<MedicineCard, void, undefined> {
    let cursor = params.cursor;

    while (true) {
      const page = await this.listMedicines({ ...params, cursor });

      yield* page.items;

      if (page.next === null) {
        return;
      }

      cursor = page.next;
    }
  }

  /** The best matches for a person typing a name, best match first. Short records, unless `view` is `full`. */
  search(q: string, params: SearchParams & Full): Promise<SearchResult<Medicine>>;
  search(q: string, params?: SearchParams): Promise<SearchResult>;
  search(q: string, params: SearchParams = {}): Promise<SearchResult> {
    return this.#json("/v1/medicines/search", {
      q,
      limit: params.limit,
      offset: params.offset,
      form: params.form,
      manufacturer: params.manufacturer,
      type: params.type,
      dgda_listed: params.dgdaListed,
      view: params.view,
      expand: params.expand,
    });
  }

  /** Exact GTIN lookup. The API validates the check digit and returns reviewed package matches only, as whole records. */
  searchByBarcode(code: string, params: BarcodeSearchParams = {}): Promise<SearchResult<Medicine>> {
    return this.#json("/v1/medicines/barcode", {
      code,
      limit: params.limit,
      offset: params.offset,
      expand: params.expand,
    });
  }

  /** One medicine by its ID in any profile, an old ID, or its UUID. */
  getMedicine(ref: string, params: MedicineParams = {}): Promise<MedicineDetail> {
    return this.#json(`/v1/medicines/${encodeURIComponent(ref)}`, { expand: params.expand });
  }

  /**
   * Many medicines in one call, by ID in any profile, old ID or UUID, 1 to 10 refs. Each item answers one ref, in the
   * order sent, with `medicine` or `null` and an `error`. A ref that names no medicine is not thrown. Each ref counts
   * as one request against your limits.
   */
  lookupMedicines(refs: string[], params: MedicineParams = {}): Promise<LookupResult> {
    const url = this.#url("/v1/medicines/lookup", { expand: params.expand });

    return this.#transport.post(url, { refs }, (response) => response.json());
  }

  /** One page of manufacturers with at least one medicine, in ID order. Short records, unless `view` is `full`. */
  listManufacturers(params: ListManufacturersParams & Full): Promise<ManufacturerPage<Manufacturer>>;
  listManufacturers(params?: ListManufacturersParams): Promise<ManufacturerPage>;
  listManufacturers(params: ListManufacturersParams = {}): Promise<ManufacturerPage> {
    return this.#json("/v1/manufacturers", {
      limit: params.limit,
      cursor: params.cursor,
      updated_since: params.updatedSince,
      view: params.view,
    });
  }

  /** Every manufacturer, page after page, to the end. */
  manufacturers(params: ListManufacturersParams & Full): AsyncGenerator<Manufacturer, void, undefined>;
  manufacturers(params?: ListManufacturersParams): AsyncGenerator<ManufacturerCard, void, undefined>;
  async *manufacturers(params: ListManufacturersParams = {}): AsyncGenerator<ManufacturerCard, void, undefined> {
    let cursor = params.cursor;

    while (true) {
      const page = await this.listManufacturers({ ...params, cursor });

      yield* page.items;

      if (page.next === null) {
        return;
      }

      cursor = page.next;
    }
  }

  /** One manufacturer by its ID. */
  getManufacturer(id: number): Promise<Manufacturer> {
    return this.#json(`/v1/manufacturers/${encodeURIComponent(String(id))}`, {});
  }

  /** The address of a picture. It needs no key, so an `<img>` tag can show it. */
  imageUrl(file: string): string {
    return `${this.baseUrl}/v1/images/${encodeURIComponent(file)}`;
  }

  /** The bytes of a picture. The request carries no key. */
  async getImage(file: string): Promise<Uint8Array> {
    const buffer = await this.#transport.get(this.imageUrl(file), false, (response) => response.arrayBuffer());

    return new Uint8Array(buffer);
  }

  #json<T>(path: string, query: Query): Promise<T> {
    return this.#transport.get(this.#url(path, query), true, (response) => response.json() as Promise<T>);
  }

  #url(path: string, query: Query): string {
    const search = new URLSearchParams();

    for (const [name, value] of Object.entries(query)) {
      if (value !== undefined) {
        search.set(name, String(value));
      }
    }

    const qs = search.toString();

    return `${this.baseUrl}${path}${qs ? `?${qs}` : ""}`;
  }
}
