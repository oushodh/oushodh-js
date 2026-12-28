import type { Manufacturer } from "./manufacturer.js";
import type { Monograph } from "./monograph.js";
import type { Prices, UnitPrice } from "./prices.js";

export type MedicineType = "allopathic" | "homoeopathic" | "herbal" | "ayurvedic" | "unani";

export interface Medicine {
  id: string;
  uuid: string;
  brand: string;
  /** The brand to show people, such as `Priga` for the brand `Priga 25 Capsule`. Never `null`: it is `brand` when nothing changed. */
  display_brand: string;
  category: string | null;
  product_name: string;
  product_image: string | null;
  images: string[];
  unit: string | null;
  size: string | null;
  price: number | null;
  price_per: string | null;
  price_source: string | null;
  unit_prices: UnitPrice[];
  prices: Prices;
  description_en: string | null;
  description_bn: string | null;
  dosage_form: string | null;
  strength: string | null;
  generic_name: string | null;
  /** The manufacturer, or `null` when the medicine has none. Only `id` and `name` are sent; `getManufacturer(id)` returns the rest. */
  manufacturer: Manufacturer | null;
  last_updated: string;
  dgda_listed: boolean;
  medicine_type: MedicineType | null;
}

export interface LookupItem {
  /** The ref as sent. */
  ref: string;
  /** The medicine, or `null` when the ref names none. */
  medicine: Medicine | null;
  /** Only when `medicine` is `null`: why. */
  error?: {
    /** `not_found`: no medicine has this ID. `ambiguous`: a display ID in more than one profile; send the UUID. */
    code: "not_found" | "ambiguous";
    message: string;
  };
}

export interface LookupResult {
  /** One item for each ref, in the order sent. */
  items: LookupItem[];
}

export interface MedicineDetail extends Medicine {
  monograph: Monograph | null;
}
