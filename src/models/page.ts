import type { MedicineCard } from "./medicine.js";

export interface Page<T extends MedicineCard = MedicineCard> {
  items: T[];
  next: string | null;
  total: number;
}

export interface SearchResult<T extends MedicineCard = MedicineCard> {
  items: T[];
  total: number;
}
