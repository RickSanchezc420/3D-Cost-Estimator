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
    materialTypeName: string;
    materialColorName: string;
};

export async function estimateCostAction(input: CostEstimateInput): Promise<CostEstimate> {
    const printer = PRINTERS.find(p => p.name === input.printerName);
    if (!printer) {
        throw new Error(`Printer ${input.printerName} not found.`);
    }

    const materialType = printer.materials.find(m => m.name === input.materialTypeName);
    if (!materialType) {
        throw new Error(`Material type ${input.materialTypeName} not found for this printer.`);
    }
    
    const materialColor = materialType.colors.find(c => c.name === input.materialColorName);
    if (!materialColor) {
        throw new Error(`Material color ${input.materialColorName} not found for this material type.`);
    }

    const { estimatedPrintTimeHours: basePrintTime } = await estimatePrintTime({
        modelComplexity: input.modelComplexity,
        volumeCm3: input.volumeCm3,
    });
    
    // Adjust material for infill
    const infillMultiplier = 1 + (input.infillPercentage / 100) * (INFILL_DENSITY_MULTIPLIER[input.modelComplexity] || 1);
    const materialGrams = input.volumeCm3 * materialType.density * infillMultiplier;
    
    // Apply color/type specific cost multiplier
    const finalCostPerGram = materialType.costPerGram * (materialColor.costMultiplier || 1.0);
    const materialCost = materialGrams * finalCostPerGram;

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
