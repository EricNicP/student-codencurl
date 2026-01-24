
"use server";
/**
 * @fileOverview An AI flow to evaluate a student's resume impact.
 *
 * - calculateImpactScore - A function that generates the resume impact score and analysis.
 * - ResumeImpactScoreInput - The input type for the calculateImpactScore function.
 * - ResumeImpactScoreOutput - The return type for the calculateImpactScore function.
 */

import { ai } from "@/ai/genkit";
import { z } from "genkit";

const ResumeImpactScoreInputSchema = z.object({
  profile: z.any().describe("The student's user profile object."),
  activities: z
    .any()
    .describe("An array of the student's submitted activities."),
  gpaRecords: z.any().describe("An array of the student's GPA records."),
  overallAttendance: z
    .number()
    .describe("The student's overall attendance percentage."),
});
export type ResumeImpactScoreInput = z.infer<
  typeof ResumeImpactScoreInputSchema
>;

const ResumeImpactScoreOutputSchema = z.object({
  score: z.number().describe("A score from 0-100 representing the resume's overall effectiveness."),
  level: z.enum(['Emerging', 'Competitive', 'Job-Ready']).describe("The calculated readiness level based on the score."),
  strengths: z.array(z.string()).describe("A list of 2-3 key strengths that add value to the resume."),
  gaps: z.array(z.string()).describe("A list of 2-3 critical gaps or weaknesses that reduce employability."),
  recommendations: z.array(z.string()).describe("A list of 2-3 actionable recommendations to improve the score."),
});
export type ResumeImpactScoreOutput = z.infer<
  typeof ResumeImpactScoreOutputSchema
>;

export async function calculateImpactScore(
  input: ResumeImpactScoreInput
): Promise<ResumeImpactScoreOutput> {
  return resumeImpactScoreFlow(input);
}

const prompt = ai.definePrompt({
  name: "resumeImpactScorePrompt",
  input: { schema: ResumeImpactScoreInputSchema },
  output: { schema: ResumeImpactScoreOutputSchema },
  prompt: `You are an expert HR analyst and career coach specializing in evaluating student resumes for employability. Your task is to analyze the provided student data and generate a "Resume Impact Score" from 0 to 100.

      **Data to Analyze:**
      - Student Profile (interests): \`\`\`json {{{json profile}}} \`\`\`
      - Activities (projects, leadership, etc.): \`\`\`json {{{json activities}}} \`\`\`
      - GPA Records: \`\`\`json {{{json gpaRecords}}} \`\`\`
      - Overall Attendance: {{overallAttendance}}%

      **Scoring Rubric (Internal Logic):**
      - **Score (0-100):**
        - **High GPA & upward trend (25 pts):** A high average GPA is good, but an improving trend is even better.
        - **Diverse & Verified Activities (30 pts):** Weight 'Verified' activities higher. Look for a mix of technical (workshops, competitions) and soft skills (leadership, community service). More activities are better.
        - **High Attendance (15 pts):** Attendance over 85% is a strong indicator of consistency and reliability.
        - **Alignment of Interests & Activities (20 pts):** Do their activities (e.g., coding competitions) align with their stated interests (e.g., 'Data Science')? Strong alignment is a big plus.
        - **Professional Polish (10 pts):** Full profile details (phone, etc.) contribute to a complete, professional picture.

      **Readiness Levels:**
      - **0-40: Emerging:** The student has basic qualifications but needs significant development.
      - **41-75: Competitive:** The student has a solid profile and is a viable candidate for many roles.
      - **76-100: Job-Ready:** The student has an outstanding profile and is highly employable.

      **Output Instructions:**
      1.  **Calculate the Score:** Based on your internal rubric, calculate a final score.
      2.  **Determine the Level:** Assign 'Emerging', 'Competitive', or 'Job-Ready' based on the score.
      3.  **Identify Strengths:** List 2-3 specific, data-backed strengths (e.g., "Consistent high GPA of 9.2," "Demonstrated leadership in 3 club activities").
      4.  **Identify Gaps:** List 2-3 specific, data-backed weaknesses (e.g., "Low attendance of 65% may concern employers," "Lack of technical workshops or projects related to stated interest in 'Data Science'").
      5.  **Provide Recommendations:** List 2-3 actionable next steps to address the gaps (e.g., "Join one upcoming technical workshop to gain practical skills," "Aim to improve attendance by 10% next semester to show reliability").

      Provide a concise and data-driven analysis in the specified JSON output format.`,
});

const resumeImpactScoreFlow = ai.defineFlow(
  {
    name: "resumeImpactScoreFlow",
    inputSchema: ResumeImpactScoreInputSchema,
    outputSchema: ResumeImpactScoreOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error("AI score generation failed.");
    }
    return output;
  }
);
