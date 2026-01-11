import type { Printer } from './types';

export const PRINTERS: Printer[] = [
  {
    name: "Standard",
    buildVolume: { width: 220, depth: 220, height: 300 },
  },
  {
    name: "Large Format",
    buildVolume: { width: 400, depth: 400, height: 500 },
  },
];

export const COST_BASE_FEE = 5.00; // in EUR
export const COST_PER_GRAM_PLA = 0.03; // in EUR
export const MACHINE_TIME_COST_PER_HOUR = 1.00; // in EUR
export const DENSITY_PLA = 1.25; // in g/cm³
