"use server";

import { estimatePrintTime } from "@/ai/flows/estimate-print-time";
import { suggestOptimalSettings } from "@/ai/flows/suggest-optimal-settings";
import type { CostEstimate, SettingsSuggestion } from "@/lib/types";
import { PRINTERS } from "@/lib/constants";

type CostEstimateInput = {
    volumeCm3: number;
    modelComplexity: string;
    printerName: string;
};

export async function estimateCostAction(input: CostEstimateInput): Promise<CostEstimate> {
    const printer = PRINTERS.find(p => p.name === input.printerName);
    if (!printer) {
        throw new Error(`Printer ${input.printerName} not found.`);
    }

    const { estimatedPrintTimeHours } = await estimatePrintTime({
        modelComplexity: input.modelComplexity,
        volumeCm3: input.volumeCm3,
    });
    
    const materialGrams = input.volumeCm3 * printer.densityPLA;
    const materialCost = materialGrams * printer.costPerGramPLA;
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
