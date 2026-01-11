'use server';

/**
 * @fileOverview Estimates the 3D printing time based on the model's complexity and volume.
 *
 * - estimatePrintTime - A function that estimates the print time.
 * - EstimatePrintTimeInput - The input type for the estimatePrintTime function.
 * - EstimatePrintTimeOutput - The return type for the estimatePrintTime function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EstimatePrintTimeInputSchema = z.object({
  modelComplexity: z
    .string()
    .describe('The complexity of the 3D model (e.g., simple, moderate, complex).'),
  volumeCm3: z
    .number()
    .describe('The volume of the 3D model in cubic centimeters.'),
});
export type EstimatePrintTimeInput = z.infer<typeof EstimatePrintTimeInputSchema>;

const EstimatePrintTimeOutputSchema = z.object({
  estimatedPrintTimeHours: z
    .number()
    .describe('The estimated 3D printing time in hours.'),
});
export type EstimatePrintTimeOutput = z.infer<typeof EstimatePrintTimeOutputSchema>;

export async function estimatePrintTime(
  input: EstimatePrintTimeInput
): Promise<EstimatePrintTimeOutput> {
  return estimatePrintTimeFlow(input);
}

const prompt = ai.definePrompt({
  name: 'estimatePrintTimePrompt',
  input: {schema: EstimatePrintTimeInputSchema},
  output: {schema: EstimatePrintTimeOutputSchema},
  prompt: `You are an expert in 3D printing time estimation.

  Based on the model complexity and volume, estimate the 3D printing time in hours.

  Model Complexity: {{{modelComplexity}}}
  Volume (cm³): {{{volumeCm3}}}

  Consider that more complex models and larger volumes generally require more printing time.
  Return only estimated time in hours, no extra explanation is needed.
  `,
});

const estimatePrintTimeFlow = ai.defineFlow(
  {
    name: 'estimatePrintTimeFlow',
    inputSchema: EstimatePrintTimeInputSchema,
    outputSchema: EstimatePrintTimeOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
