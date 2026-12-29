export interface ManufacturerName {
  name: string;
  /** `division`: a division or unit. `name`: another spelling. */
  role: "division" | "name";
}

export interface ManufacturerAbout {
  paragraphs: string[];
  /** `false` while no person has checked the text. A model writes it from the manufacturer's public pages. */
  reviewed: boolean;
}

/** A manufacturer as lists give it. */
export interface ManufacturerCard {
  id: number;
  /** The name as the DGDA register spells it. */
  name: string;
  medicine_type: string | null;
  /** How many medicines it makes, divisions included. */
  medicines: number;
  updated_at: string;
}

export interface Manufacturer extends ManufacturerCard {
  /** Divisions and other spellings linked to this company. */
  names: ManufacturerName[];
  dgda_listed: boolean;
  address: string | null;
  licence: string | null;
  licence_bio: string | null;
  licence_non_bio: string | null;
  licence_valid_until: string | null;
  dgda_status: string | null;
  website: string | null;
  about: ManufacturerAbout | null;
}

/** A medicine's manufacturer: its `id` and `name`, and every other field only with `expand: "manufacturer"`. */
export interface MedicineManufacturer extends Partial<Omit<Manufacturer, "id" | "name">> {
  id: number;
  name: string;
}

export interface ManufacturerPage<T extends ManufacturerCard = ManufacturerCard> {
  items: T[];
  next: string | null;
  total: number;
}
