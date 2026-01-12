import type { Printer, MaterialType } from './types';

// Based on https://gst3d.eu/collections/all
export const STANDARD_MATERIALS: MaterialType[] = [
    { 
        name: "PLA+", 
        costPerGram: 0.021, 
        density: 1.24,
        colors: [
            // Standard
            { name: 'Aquamarine', hex: '#7FFFD4' }, { name: 'Apple Green', hex: '#8DB600' }, { name: 'Black', hex: '#000000' }, { name: 'Blue', hex: '#0000FF' }, { name: 'Brown', hex: '#964B00' },
            { name: 'Fuchsia', hex: '#FF00FF' }, { name: 'Gold', hex: '#FFD700' }, { name: 'Ice Blue', hex: '#99FFFF' }, { name: 'Khaki', hex: '#C3B091' }, { name: 'Light Blue', hex: '#ADD8E6' },
            { name: 'Light Brown', hex: '#B5651D' }, { name: 'Light Pink', hex: '#FFB6C1' }, { name: 'Mustard', hex: '#FFDB58' }, { name: 'Mellow Yellow', hex: '#F8DE7E' },
            { name: 'Navy Blue', hex: '#000080' }, { name: 'Ocre', hex: '#CC7722' }, { name: 'Olive Green', hex: '#808000' }, { name: 'Orange', hex: '#FFA500' }, { name: 'Pink', hex: '#FFC0CB' },
            { name: 'Pink Panther', hex: '#FF69B4' }, { name: 'Red', hex: '#FF0000' }, { name: 'Silver/Grey', hex: '#C0C0C0' }, { name: 'Violet', hex: '#8F00FF' }, { name: 'White', hex: '#FFFFFF' },
            { name: 'Yellow', hex: '#FFFF00' },
            // Military - same price
            { name: 'Army Green', hex: '#4B5320' },
             // Silk - 20% more expensive
            { name: 'Silk Aluminum', costMultiplier: 1.20, hex: '#A9A9A9' }, { name: 'Silk Blue', costMultiplier: 1.20, hex: '#4169E1' },
            { name: 'Silk Fuchsia', costMultiplier: 1.20, hex: '#E567A3' }, { name: 'Silk Gold', costMultiplier: 1.20, hex: '#DAA520' },
            { name: 'Silk Gold Rose', costMultiplier: 1.20, hex: '#B76E79' }, { name: 'Silk Graphite', costMultiplier: 1.20, hex: '#4C4E52' },
            { name: 'Silk Green', costMultiplier: 1.20, hex: '#3CB371' }, { name: 'Silk Green Mint', costMultiplier: 1.20, hex: '#98FF98' },
            { name: 'Silk Peach', costMultiplier: 1.20, hex: '#FFDAB9' }, { name: 'Silk Purple', costMultiplier: 1.20, hex: '#9370DB' },
            { name: 'Silk Red', costMultiplier: 1.20, hex: '#C41E3A' }, { name: 'Silk Sand', costMultiplier: 1.20, hex: '#C2B280' },
            { name: 'Silk White Pearl', costMultiplier: 1.20, hex: '#F5F5DC' },
            // Space (Glitter) - 10% more expensive
            { name: 'Bright Black', costMultiplier: 1.10, hex: '#1C1C1C' }, { name: 'Bright Blue', costMultiplier: 1.10, hex: '#00BFFF' },
            { name: 'Bright Gold', costMultiplier: 1.10, hex: '#F0E68C' }, { name: 'Bright Green', costMultiplier: 1.10, hex: '#00FF7F' },
            { name: 'Bright Red', costMultiplier: 1.10, hex: '#FF4500' }, { name: 'Bright Silver', costMultiplier: 1.10, hex: '#DCDCDC' },
             // Special - cost varies
            { name: 'Firefly (Glow)', costMultiplier: 1.20, hex: '#DFFF00' }, { name: 'Fluor Orange', costMultiplier: 1.10, hex: '#FFBF00' },
            { name: 'Marble', costMultiplier: 1.20, hex: '#F0EFEB' }, { name: 'Metallic Bronze', costMultiplier: 1.20, hex: '#CD7F32' },
            // Transition Color - 20% cheaper
            { name: 'Transition Color (Random)', costMultiplier: 0.8, hex: 'linear-gradient(45deg, red, orange, yellow, green, blue, indigo, violet)' },
        ]
    },
    { 
        name: "High Speed PLA", 
        costPerGram: 0.025, // Pricier
        density: 1.24,
        colors: [
            { name: 'HS Black', hex: '#000000' }, { name: 'HS White', hex: '#FFFFFF' }, { name: 'HS Red', hex: '#FF0000' }, { name: 'HS Blue', hex: '#0000FF' },
            { name: 'HS Green', hex: '#008000' }, { name: 'HS Yellow', hex: '#FFFF00' }
        ]
    }
];

export const ENTERPRISE_MATERIALS: MaterialType[] = [
    { 
        name: "PETG-CF", 
        costPerGram: 0.035, 
        density: 1.27,
        colors: [
            { name: 'Carbon Fiber Black', costMultiplier: 1.50, hex: '#3C3C3C' },
        ]
    },
    { 
        name: "ABS", 
        costPerGram: 0.0224, 
        density: 1.04,
        colors: [
            { name: 'Black', hex: '#000000' }, { name: 'White', hex: '#FFFFFF' }, { name: 'Silver', hex: '#C0C0C0' }, { name: 'Grey', hex: '#808080' }, { name: 'Red', hex: '#FF0000' }, { name: 'Blue', hex: '#0000FF' }
        ]
    },
    { 
        name: "ASA", 
        costPerGram: 0.028, // Generally more expensive than ABS
        density: 1.07,
        colors: [
            { name: 'Black', hex: '#000000' }, { name: 'White', hex: '#FFFFFF' }
        ]
    },
    { 
        name: "TPU", 
        costPerGram: 0.028, 
        density: 1.20,
        colors: [
            { name: 'Apple Green', hex: '#8DB600' }, { name: 'Black', hex: '#000000' }, { name: 'Blue', hex: '#0000FF' }, { name: 'Red', hex: '#FF0000' }, 
            { name: 'White', hex: '#FFFFFF' }, { name: 'Transparent/Crystal', hex: '#FFFFFF' }
        ]
    },
];

export const PRINTERS: Printer[] = [
  {
    name: "Elegoo Neptune 3 Pro",
    buildVolume: { width: 225, depth: 225, height: 280 },
    costBaseFee: 12.90, // in EUR
    machineTimeCostPerHour: 1.00, // in EUR
    materials: [...STANDARD_MATERIALS, ...ENTERPRISE_MATERIALS],
  },
  {
    name: "Elegoo Neptune 3 Max",
    buildVolume: { width: 420, depth: 420, height: 500 },
    costBaseFee: 12.90, // in EUR
    machineTimeCostPerHour: 1.50, // Higher machine time cost
    materials: [...STANDARD_MATERIALS, ...ENTERPRISE_MATERIALS],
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

export const TIER_LIMITS = {
  free: {
    maxBuildVolume: { width: 220, height: 300, depth: 220 },
    studioMode: 'manual',
    cloudStorage: 0,
    priority: 'Standard',
    support: 'AI Bot'
  },
  basic: {
    maxBuildVolume: { width: 400, height: 500, depth: 400 },
    studioMode: 'auto-collage',
    cloudStorage: 20,
    priority: 'Priority',
    support: 'E-Mail'
  },
  enterprise: {
    maxBuildVolume: { width: Infinity, height: Infinity, depth: Infinity }, // Custom/Full Scale
    studioMode: 'batch',
    cloudStorage: Infinity,
    priority: 'Skip the Line',
    support: 'IQ-163 Consulting',
    printers: ["Elegoo Neptune 3 Max"], // Enterprise-only printers
  }
};
