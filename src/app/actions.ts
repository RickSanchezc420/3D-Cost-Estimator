"use server";

import { estimatePrintTime } from "@/ai/flows/estimate-print-time";
import { suggestOptimalSettings } from "@/ai/flows/suggest-optimal-settings";
import type { CostEstimate, SettingsSuggestion } from "@/lib/types";
import { PRINTERS, INFILL_DENSITY_MULTIPLIER, LAYER_HEIGHT_TIME_MULTIPLIER } from "@/lib/constants";

type CostEstimateInput = {
    volumeCm3: number;
    modelComplexity: string;
    printerName: string;
    infillPercentage: number;
    layerHeight: number;
    materialName: string;
};

export async function estimateCostAction(input: CostEstimateInput): Promise<CostEstimate> {
    const printer = PRINTERS.find(p => p.name === input.printerName);
    if (!printer) {
        throw new Error(`Printer ${input.printerName} not found.`);
    }

    const material = printer.materials.find(m => m.name === input.materialName);
    if (!material) {
        throw new Error(`Material ${input.materialName} not found for this printer.`);
    }

    const { estimatedPrintTimeHours: basePrintTime } = await estimatePrintTime({
        modelComplexity: input.modelComplexity,
        volumeCm3: input.volumeCm3,
    });
    
    // Adjust material for infill
    const infillMultiplier = 1 + (input.infillPercentage / 100) * (INFILL_DENSITY_MULTIPLIER[input.modelComplexity] || 1);
    const materialGrams = input.volumeCm3 * material.density * infillMultiplier;
    const materialCost = materialGrams * material.costPerGram;

    // Adjust time for layer height and complexity (for supports)
    const layerHeightMultiplier = LAYER_HEIGHT_TIME_MULTIPLIER[input.layerHeight] || 1;
    let complexityMultiplier = 1;
    if (input.modelComplexity === 'moderate') complexityMultiplier = 1.25;
    if (input.modelComplexity === 'complex') complexityMultiplier = 1.5;
    
    const estimatedPrintTimeHours = basePrintTime * layerHeightMultiplier * complexityMultiplier;

    const machineTimeCost = estimatedPrintTimeHours * printer.machineTimeCostPerHour;
    const totalCost = printer.costBaseFee + materialCost + machineTimeCost;

    return {
        baseFee: printer.costBaseFee,
        materialCost,
        machineTimeCost,
        totalCost,
        materialGrams,
        printTimeHours: estimatedPrintTimeHours,
    };
}


type SettingsSuggestionInput = {
  modelDescription: string;
  printingMaterial: string;
  printerType: string;
  desiredPrintTime: string;
  desiredMaterialUsage: string;
};

export async function suggestSettingsAction(input: SettingsSuggestionInput): Promise<SettingsSuggestion> {
    const suggestion = await suggestOptimalSettings(input);
    return suggestion;
}
