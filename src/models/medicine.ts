import type { MedicineManufacturer } from "./manufacturer.js";
import type { Monograph } from "./monograph.js";
import type { Prices, UnitPrice } from "./prices.js";

export type MedicineType = "allopathic" | "homoeopathic" | "herbal" | "ayurvedic" | "unani";

/** A medicine as lists and name search give it. */
export interface MedicineCard {
  id: string;
  uuid: string;
  product_name: string;
  brand: string;
  strength: string | null;
  dosage_form: string | null;
  generic_name: string | null;
  /** The manufacturer, or `null` when the medicine has none. */
  manufacturer: MedicineManufacturer | null;
  /** MRP in BDT of what `price_per` names. Both are `null` when the medicine has a price for each size. */
  price: number | null;
  price_per: string | null;
  product_image: string | null;
  last_updated: string;
}

export interface Medicine extends MedicineCard {
  /** The brand to show people, such as `Priga` for the brand `Priga 25 Capsule`. Never `null`: it is `brand` when nothing changed. */
  display_brand: string;
  category: string | null;
  images: string[];
  unit: string | null;
  size: string | null;
  price_source: string | null;
  unit_prices: UnitPrice[];
  prices: Prices;
  description_en: string | null;
  description_bn: string | null;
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
