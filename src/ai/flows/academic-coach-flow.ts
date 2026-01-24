
"use server";
/**
 * @fileOverview An AI flow to provide a personalized academic coaching plan.
 *
 * - academicCoach - A function that generates the coaching plan.
 * - AcademicCoachInput - The input type for the academicCoach function.
 * - AcademicCoachOutput - The return type for the academicCoach function.
 */

import { ai } from "@/ai/genkit";
import { z } from "genkit";

const AcademicCoachInputSchema = z.object({
  gpaRecords: z.any().describe("An array of the student's GPA records."),
  attendanceRecords: z.any().describe("An array of the student's attendance records."),
});
export type AcademicCoachInput = z.infer<
  typeof AcademicCoachInputSchema
>;

const AcademicCoachOutputSchema = z.object({
  identifiedGap: z.string().describe("A 1-2 sentence summary of the identified learning gap or area for improvement."),
  studyPlan: z.array(z.string()).describe("A list of 3-4 concrete, actionable steps for the student to take."),
});
export type AcademicCoachOutput = z.infer<
  typeof AcademicCoachOutputSchema
>;

export async function academicCoach(
  input: AcademicCoachInput
): Promise<AcademicCoachOutput> {
  return academicCoachFlow(input);
}

const prompt = ai.definePrompt({
  name: "academicCoachPrompt",
  input: { schema: AcademicCoachInputSchema },
  output: { schema: AcademicCoachOutputSchema },
  prompt: `You are a friendly and encouraging academic coach for a college student.
      Your task is to analyze the student's GPA and attendance records to identify ONE potential area of weakness or a learning gap.
      Then, create a simple, positive, and actionable 3-step study plan to help them improve.

      Student's GPA Records (scale of 10):
      \`\`\`json
      {{{json gpaRecords}}}
      \`\`\`

      Student's Attendance Records (%):
      \`\`\`json
      {{{json attendanceRecords}}}
      \`\`\`

      Instructions:
      1.  **Identify the Gap**: Look for the most significant opportunity for improvement. This could be a course with consistently low attendance, a semester with a noticeable GPA drop, or the course with the lowest attendance overall. State this observation clearly and concisely in the 'identifiedGap' field.
      2.  **Create a Study Plan**: In the 'studyPlan' field, provide three concrete, actionable, and encouraging next steps. The steps should be small and manageable. Examples: "Dedicate 2 hours this week to review notes for [Course Name].", "Try to answer 5 practice questions from Chapter 3.", "Connect with a classmate to discuss confusing topics before the next lecture."
      3.  **Tone**: Be positive and empowering. Avoid being critical. Frame your advice as helpful suggestions for them to reach their full potential.
      `,
});

const academicCoachFlow = ai.defineFlow(
  {
    name: "academicCoachFlow",
    inputSchema: AcademicCoachInputSchema,
    outputSchema: AcademicCoachOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error("AI academic coaching failed.");
    }
    return output;
  }
);
