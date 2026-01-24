
"use server";
/**
 * @fileOverview An AI flow to generate a professional summary of a student's achievements.
 *
 * - summarizeAchievements - A function that creates the summary.
 * - AchievementSummarizerInput - The input type for the summarizeAchievements function.
 * - AchievementSummarizerOutput - The return type for the summarizeAchievements function.
 */

import { ai } from "@/ai/genkit";
import { ActivityEvent, Gpa, UserProfile } from "@/lib/types";
import { z } from "genkit";

const AchievementSummarizerInputSchema = z.object({
  profile: z.any().describe("The student's user profile object."),
  activities: z.any().describe("An array of the student's submitted activities."),
  gpaRecords: z.any().describe("An array of the student's GPA records."),
  overallAttendance: z.number().describe("The student's overall attendance percentage."),
});
export type AchievementSummarizerInput = z.infer<
  typeof AchievementSummarizerInputSchema
>;

const AchievementSummarizerOutputSchema = z.object({
  summary: z
    .string()
    .describe("The generated professional summary for the student."),
});
export type AchievementSummarizerOutput = z.infer<
  typeof AchievementSummarizerOutputSchema
>;

export async function summarizeAchievements(
  input: AchievementSummarizerInput
): Promise<AchievementSummarizerOutput> {
  return achievementSummarizerFlow(input);
}

const prompt = ai.definePrompt({
  name: "achievementSummarizerPrompt",
  input: { schema: AchievementSummarizerInputSchema },
  output: { schema: AchievementSummarizerOutputSchema },
  prompt: `You are a professional career coach. Based on the following student data, write a compelling two-paragraph summary of their skills, achievements, and potential. This summary is for use on a resume or professional networking site.

      Highlight their key strengths and most impressive accomplishments. Be positive and encouraging, but maintain a professional tone.

      Student Profile:
      \`\`\`json
      {{{JSONstringify profile}}}
      \`\`\`

      Submitted Activities:
      \`\`\`json
      {{{JSONstringify activities}}}
      \`\`\`

      GPA Records:
      \`\`\`json
      {{{JSONstringify gpaRecords}}}
      \`\`\`

      Overall Attendance: {{overallAttendance}}%

      Analyze all this information to create a holistic and impressive summary.
      `,
});

const achievementSummarizerFlow = ai.defineFlow(
  {
    name: "achievementSummarizerFlow",
    inputSchema: AchievementSummarizerInputSchema,
    outputSchema: AchievementSummarizerOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error("AI summary generation failed.");
    }
    return output;
  }
);
