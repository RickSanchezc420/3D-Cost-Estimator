"use server";

import { estimatePrintTime } from "@/ai/flows/estimate-print-time";
import { suggestOptimalSettings } from "@/ai/flows/suggest-optimal-settings";
import type { CostEstimate, SettingsSuggestion } from "@/lib/types";
import { COST_BASE_FEE, COST_PER_GRAM_PLA, DENSITY_PLA, MACHINE_TIME_COST_PER_HOUR } from "@/lib/constants";

type CostEstimateInput = {
    volumeCm3: number;
    modelComplexity: string;
};

export async function estimateCostAction(input: CostEstimateInput): Promise<CostEstimate> {
    const { estimatedPrintTimeHours } = await estimatePrintTime({
        modelComplexity: input.modelComplexity,
        volumeCm3: input.volumeCm3,
    });
    
    const materialGrams = input.volumeCm3 * DENSITY_PLA;
    const materialCost = materialGrams * COST_PER_GRAM_PLA;
    const machineTimeCost = estimatedPrintTimeHours * MACHINE_TIME_COST_PER_HOUR;
    const totalCost = COST_BASE_FEE + materialCost + machineTimeCost;

    return {
        baseFee: COST_BASE_FEE,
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
