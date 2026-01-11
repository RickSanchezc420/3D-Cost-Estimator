export type Material = {
  name: string;
  costPerGram: number; // in EUR
  density: number; // in g/cm³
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
  materials: Material[];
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
