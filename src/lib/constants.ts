import type { Printer } from './types';

export const PRINTERS: Printer[] = [
  {
    name: "Elegoo Neptune 3 Pro",
    buildVolume: { width: 225, depth: 225, height: 280 },
    costBaseFee: 5.00, // in EUR
    costPerGramPLA: 0.03, // in EUR
    machineTimeCostPerHour: 1.00, // in EUR
    densityPLA: 1.25, // in g/cm³
  },
  {
    name: "Elegoo Neptune 3 Max",
    buildVolume: { width: 420, depth: 420, height: 500 },
    costBaseFee: 10.00, // Higher base fee for larger printer
    costPerGramPLA: 0.035, // Slightly higher material cost
    machineTimeCostPerHour: 1.50, // Higher machine time cost
    densityPLA: 1.25, // in g/cm³
  },
];

// Default constants, now derived from printers
export const COST_BASE_FEE = PRINTERS[0].costBaseFee;
export const COST_PER_GRAM_PLA = PRINTERS[0].costPerGramPLA;
export const MACHINE_TIME_COST_PER_HOUR = PRINTERS[0].machineTimeCostPerHour;
export const DENSITY_PLA = PRINTERS[0].densityPLA;
