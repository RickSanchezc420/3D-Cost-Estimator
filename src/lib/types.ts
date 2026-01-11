export type Printer = {
  name: string;
  buildVolume: {
    width: number;
    depth: number;
    height: number;
  };
};

export type ModelData = {
  volumeCm3: number;
  dimensions: {
    width: number;
    depth: number;
    height: number;
  };
  compatiblePrinters: Printer[];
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
