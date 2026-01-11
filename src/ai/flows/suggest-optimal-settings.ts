'use server';

/**
 * @fileOverview AI-powered suggestion of optimal 3D printing settings.
 *
 * - suggestOptimalSettings - A function that suggests optimal 3D printing settings.
 * - SuggestOptimalSettingsInput - The input type for the suggestOptimalSettings function.
 * - SuggestOptimalSettingsOutput - The return type for the suggestOptimalSettings function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestOptimalSettingsInputSchema = z.object({
  modelDescription: z
    .string()
    .describe('Description of the 3D model, including its intended use.'),
  printingMaterial: z
    .string()
    .describe('The type of printing material to be used (e.g., PLA+, ABS).'),
  printerType: z
    .string()
    .describe('The type of 3D printer being used (e.g., FDM, SLA).'),
  desiredPrintTime: z
    .string()
    .optional()
    .describe('The desired print time (e.g., fast, normal, slow).'),
  desiredMaterialUsage: z
    .string()
    .optional()
    .describe('The desired material usage (e.g., minimal, balanced, high).'),
});
export type SuggestOptimalSettingsInput = z.infer<
  typeof SuggestOptimalSettingsInputSchema
>;

const SuggestOptimalSettingsOutputSchema = z.object({
  layerHeight: z
    .number()
    .describe('The suggested layer height in millimeters (mm).'),
  infillDensity: z
    .number()
    .describe('The suggested infill density as a percentage (%).'),
  printSpeed: z
    .number()
    .describe('The suggested print speed in millimeters per second (mm/s).'),
  supportMaterial: z
    .boolean()
    .describe('Whether or not support material is recommended.'),
  otherRecommendations: z
    .string()
    .optional()
    .describe('Any other recommendations or considerations for printing the model.'),
});
export type SuggestOptimalSettingsOutput = z.infer<
  typeof SuggestOptimalSettingsOutputSchema
>;

export async function suggestOptimalSettings(
  input: SuggestOptimalSettingsInput
): Promise<SuggestOptimalSettingsOutput> {
  return suggestOptimalSettingsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestOptimalSettingsPrompt',
  input: {schema: SuggestOptimalSettingsInputSchema},
  output: {schema: SuggestOptimalSettingsOutputSchema},
  prompt: `You are an expert 3D printing consultant. Based on the provided information about the model, 
printing material, printer type, desired print time and material usage, suggest optimal printing settings.

Consider the trade-offs between print time and material usage when making your suggestions.

Model Description: {{{modelDescription}}}
Printing Material: {{{printingMaterial}}}
Printer Type: {{{printerType}}}
Desired Print Time: {{{desiredPrintTime}}}
Desired Material Usage: {{{desiredMaterialUsage}}}

Suggest the following settings:
- Layer Height (mm):
- Infill Density (%):
- Print Speed (mm/s):
- Support Material (Yes/No):
- Other Recommendations:

Output in JSON format:

`,
});

const suggestOptimalSettingsFlow = ai.defineFlow(
  {
    name: 'suggestOptimalSettingsFlow',
    inputSchema: SuggestOptimalSettingsInputSchema,
    outputSchema: SuggestOptimalSettingsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
