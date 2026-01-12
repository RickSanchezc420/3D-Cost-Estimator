export type MaterialColor = {
  name: string;
  // A multiplier to the base material cost. 1.0 is standard, 1.1 is 10% more expensive.
  costMultiplier?: number;
  hex?: string;
};

export type MaterialType = {
  name: string;
  costPerGram: number; // in EUR, base cost
  density: number; // in g/cm³
  colors: MaterialColor[];
};

export type Printer = {
  name: string;
  buildVolume: {
    width: number;
    depth: number;
    height: number;
  };
  costBaseFee: number;
  machineTimeCostPerHour: number;
  materials: MaterialType[];
};

export type ModelInfo = {
    name: string;
    volume: number;
    dimensions: {
        width: number;
        depth: number;
        height: number;
    };
    materialGrams: number;
}

export type ModelData = {
  totalVolumeCm3: number;
  totalMaterialGrams: number; // This will be based on a default material (e.g., PLA+) for display
  modelInfos: ModelInfo[];
  dimensions: {
    width: number;
    height: number;
    depth: number;
  }
};

export type CostEstimate = {
    baseFee: number;
    materialCost: number;
    machineTimeCost: number;
    totalCost: number;
    materialGrams: number;
    printTimeHours: number;
};

export type SettingsSuggestion = {
    layerHeight: number;
    infillDensity: number;
    printSpeed: number;
    supportMaterial: boolean;
    otherRecommendations?: string;
};

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: 'crew' | 'admin';
  subscriptionTier: 'free' | 'basic' | 'enterprise';
  subscriptionStatus: 'active' | 'inactive';
  createdAt: any; // serverTimestamp
  iqExpertiseRequested?: boolean;
}

    