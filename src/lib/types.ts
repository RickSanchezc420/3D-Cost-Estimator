export type Printer = {
  name: string;
  buildVolume: {
    width: number;
    depth: number;
    height: number;
  };
  costBaseFee: number;
  costPerGramPLA: number;
  machineTimeCostPerHour: number;
  densityPLA: number;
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
  totalMaterialGrams: number;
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
