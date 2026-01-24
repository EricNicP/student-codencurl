
"use server";
/**
 * @fileOverview An AI flow to recommend career paths for a student.
 *
 * - careerRecommender - A function that generates career recommendations.
 * - CareerRecommenderInput - The input type for the careerRecommender function.
 * - CareerRecommenderOutput - The return type for the careerRecommender function.
 */

import { ai } from "@/ai/genkit";
import { z } from "genkit";

const CareerRecommenderInputSchema = z.object({
  profile: z.any().describe("The student's user profile object."),
  activities: z
    .any()
    .describe("An array of the student's submitted activities."),
  gpaRecords: z.any().describe("An array of the student's GPA records."),
});
export type CareerRecommenderInput = z.infer<
  typeof CareerRecommenderInputSchema
>;

const CareerSuggestionSchema = z.object({
    title: z.string().describe("The title of the recommended career path."),
    description: z.string().describe("A 2-3 sentence explanation of why this path is a good match for the student."),
    nextSteps: z.array(z.string()).describe("A list of 2-3 concrete next steps the student can take.")
});

const CareerRecommenderOutputSchema = z.object({
  suggestions: z.array(CareerSuggestionSchema).describe("An array of 3 to 5 career path suggestions."),
});
export type CareerRecommenderOutput = z.infer<
  typeof CareerRecommenderOutputSchema
>;

export async function careerRecommender(
  input: CareerRecommenderInput
): Promise<CareerRecommenderOutput> {
  return careerRecommenderFlow(input);
}

const prompt = ai.definePrompt({
  name: "careerRecommenderPrompt",
  input: { schema: CareerRecommenderInputSchema },
  output: { schema: CareerRecommenderOutputSchema },
  prompt: `You are an expert career counselor for college students. Your goal is to provide insightful and actionable career advice. Based on the student's profile, their activities, and academic record, you will suggest 3 to 5 potential career paths.

For each career path, provide:
1.  A clear 'title'.
2.  A compelling 'description' (2-3 sentences) explaining why this path is a good match for the student, referencing their specific interests and activities.
3.  A list of 2-3 concrete 'nextSteps' the student could take to explore this path further (e.g., "Take an online course in...", "Join the university's... club", "Look for internships in...").

Student Profile:
\`\`\`json
{{{json profile}}}
\`\`\`

Submitted Activities:
\`\`\`json
{{{json activities}}}
\`\`\`

GPA Records:
\`\`\`json
{{{json gpaRecords}}}
\`\`\`

Analyze all this information to generate personalized and encouraging career recommendations.
`,
});

const careerRecommenderFlow = ai.defineFlow(
  {
    name: "careerRecommenderFlow",
    inputSchema: CareerRecommenderInputSchema,
    outputSchema: CareerRecommenderOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error("AI career recommendation failed.");
    }
    return output;
  }
);
