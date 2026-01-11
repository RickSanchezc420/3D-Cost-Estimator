import type { Printer, MaterialType } from './types';

// Based on https://gst3d.eu/collections/all
export const MATERIALS: MaterialType[] = [
    { 
        name: "PLA+", 
        costPerGram: 0.021, 
        density: 1.24,
        colors: [
            // Standard
            { name: 'Aquamarine' }, { name: 'Apple Green' }, { name: 'Black' }, { name: 'Blue' }, { name: 'Brown' },
            { name: 'Fuchsia' }, { name: 'Gold' }, { name: 'Ice Blue' }, { name: 'Khaki' }, { name: 'Light Blue' },
            { name: 'Light Brown' }, { name: 'Light Pink' }, { name: 'Mustard' }, { name: 'Mellow Yellow' },
            { name: 'Navy Blue' }, { name: 'Ocre' }, { name: 'Olive Green' }, { name: 'Orange' }, { name: 'Pink' },
            { name: 'Pink Panther' }, { name: 'Red' }, { name: 'Silver/Grey' }, { name: 'Violet' }, { name: 'White' },
            { name: 'Yellow' },
            // Military - same price
            { name: 'Army Green' },
             // Silk - 15% more expensive
            { name: 'Silk Aluminum', costMultiplier: 1.15 }, { name: 'Silk Blue', costMultiplier: 1.15 },
            { name: 'Silk Fuchsia', costMultiplier: 1.15 }, { name: 'Silk Gold', costMultiplier: 1.15 },
            { name: 'Silk Gold Rose', costMultiplier: 1.15 }, { name: 'Silk Graphite', costMultiplier: 1.15 },
            { name: 'Silk Green', costMultiplier: 1.15 }, { name: 'Silk Green Mint', costMultiplier: 1.15 },
            { name: 'Silk Peach', costMultiplier: 1.15 }, { name: 'Silk Purple', costMultiplier: 1.15 },
            { name: 'Silk Red', costMultiplier: 1.15 }, { name: 'Silk Sand', costMultiplier: 1.15 },
            { name: 'Silk White Pearl', costMultiplier: 1.15 },
            // Space (Glitter) - 10% more expensive
            { name: 'Bright Black', costMultiplier: 1.10 }, { name: 'Bright Blue', costMultiplier: 1.10 },
            { name: 'Bright Gold', costMultiplier: 1.10 }, { name: 'Bright Green', costMultiplier: 1.10 },
            { name: 'Bright Red', costMultiplier: 1.10 }, { name: 'Bright Silver', costMultiplier: 1.10 },
             // Special - cost varies
            { name: 'Firefly (Glow)', costMultiplier: 1.25 }, { name: 'Fluor Orange', costMultiplier: 1.10 },
            { name: 'Marble', costMultiplier: 1.20 }, { name: 'Metallic Bronze', costMultiplier: 1.20 },
            // Transition Color - 20% cheaper
            { name: 'Transition Color (Random)', costMultiplier: 0.8 },
        ]
    },
    { 
        name: "PETG", 
        costPerGram: 0.0238, 
        density: 1.27,
        colors: [
            { name: 'Black' }, { name: 'White' }, { name: 'Crystal (Transparent)' }, { name: 'Silver' },
            { name: 'Grey' }, { name: 'Red' }, { name: 'Blue' },
            // Translucent
            { name: 'Blue Translucent' }, { name: 'Green Translucent' }, { name: 'Red Translucent' }, { name: 'Yellow Translucent' },
            // Carbon Fiber - 50% more expensive
            { name: 'Carbon Fiber Black', costMultiplier: 1.50 },
        ]
    },
    { 
        name: "ABS", 
        costPerGram: 0.0224, 
        density: 1.04,
        colors: [
            { name: 'Black' }, { name: 'White' }, { name: 'Silver' }, { name: 'Grey' }, { name: 'Red' }, { name: 'Blue' }
        ]
    },
    { 
        name: "ASA", 
        costPerGram: 0.028, // Generally more expensive than ABS
        density: 1.07,
        colors: [
            { name: 'Black' }, { name: 'White' }
        ]
    },
    { 
        name: "TPU", 
        costPerGram: 0.028, 
        density: 1.20,
        colors: [
            { name: 'Apple Green' }, { name: 'Black' }, { name: 'Blue' }, { name: 'Red' }, 
            { name: 'White' }, { name: 'Transparent/Crystal' }
        ]
    },
     { 
        name: "High Speed PLA", 
        costPerGram: 0.025, // Pricier
        density: 1.24,
        colors: [
            { name: 'HS Black' }, { name: 'HS White' }, { name: 'HS Red' }, { name: 'HS Blue' },
            { name: 'HS Green' }, { name: 'HS Yellow' }
        ]
    }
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
