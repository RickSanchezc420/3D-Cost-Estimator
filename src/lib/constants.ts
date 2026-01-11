import type { Printer, Material } from './types';

export const MATERIALS: Material[] = [
    { name: "PLA+", costPerGram: 0.021, density: 1.24 },
    { name: "PETG", costPerGram: 0.0238, density: 1.27 },
    { name: "ABS", costPerGram: 0.0224, density: 1.04 },
    { name: "TPU", costPerGram: 0.028, density: 1.20 },
];

export const PRINTERS: Printer[] = [
  {
    name: "Elegoo Neptune 3 Pro",
    buildVolume: { width: 225, depth: 225, height: 280 },
    costBaseFee: 12.90, // in EUR
    machineTimeCostPerHour: 1.00, // in EUR
    materials: MATERIALS,
  },
  {
    name: "Elegoo Neptune 3 Max",
    buildVolume: { width: 420, depth: 420, height: 500 },
    costBaseFee: 12.90, // in EUR
    machineTimeCostPerHour: 1.50, // Higher machine time cost
    materials: MATERIALS,
  },
];

export const LAYER_HEIGHTS = [
    { value: 0.08, label: '0.08mm SUPERDETAIL' },
    { value: 0.10, label: '0.10mm HIGHDETAIL' },
    { value: 0.12, label: '0.12mm DETAIL' },
    { value: 0.16, label: '0.16mm OPTIMAL' },
    { value: 0.20, label: '0.20mm NORMAL' },
    { value: 0.24, label: '0.24mm DRAFT' },
    { value: 0.28, label: '0.28mm SUPERDRAFT' },
];

// Rough multiplier for how much extra material infill adds relative to complexity
// A simple cube's infill is less than a complex organic shape's infill for the same volume
export const INFILL_DENSITY_MULTIPLIER: { [key: string]: number } = {
    simple: 0.5,
    moderate: 0.75,
    complex: 1.0,
};

// Rough multiplier for how layer height affects print time
export const LAYER_HEIGHT_TIME_MULTIPLIER: { [key: number]: number } = {
    0.08: 2.5,
    0.10: 2.0,
    0.12: 1.7,
    0.16: 1.3,
    0.20: 1.0,
    0.24: 0.8,
    0.28: 0.7,
};
