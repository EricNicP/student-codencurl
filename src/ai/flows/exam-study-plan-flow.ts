
"use server";
/**
 * @fileOverview An AI flow to generate a dynamic, time-sensitive exam study plan.
 *
 * - generateStudyPlan - A function that creates the study plan.
 * - ExamStudyPlanInput - The input type for the generateStudyPlan function.
 * - ExamStudyPlanOutput - The return type for the generateStudyPlan function.
 */

import { ai } from "@/ai/genkit";
import { z } from "genkit";

const ExamStudyPlanInputSchema = z.object({
  exam: z.any().describe("The exam object, including course, date, and syllabus with topics, weightage, priority, and status."),
  daysRemaining: z.number().describe("Number of days remaining for the exam."),
});
export type ExamStudyPlanInput = z.infer<typeof ExamStudyPlanInputSchema>;

const StudySessionSchema = z.object({
    day: z.string().describe("The day for the session, e.g., 'Day 1' or a specific date range."),
    topics: z.array(z.string()).describe("A list of topics to focus on for this session."),
    duration: z.string().describe("Recommended study duration for this session, e.g., '2 hours'."),
});

const ExamStudyPlanOutputSchema = z.object({
  mode: z.enum(['Normal', 'Panic']).describe("The study mode determined by the AI."),
  title: z.string().describe("A catchy title for the study plan."),
  summary: z.string().describe("A brief, encouraging summary of the study strategy, mentioning any skipped topics if in Panic mode."),
  studyPlan: z.array(StudySessionSchema).describe("A day-by-day breakdown of the study plan."),
});
export type ExamStudyPlanOutput = z.infer<typeof ExamStudyPlanOutputSchema>;

export async function generateStudyPlan(
  input: ExamStudyPlanInput
): Promise<ExamStudyPlanOutput> {
  return examStudyPlanFlow(input);
}

const prompt = ai.definePrompt({
  name: "examStudyPlanPrompt",
  input: { schema: ExamStudyPlanInputSchema },
  output: { schema: ExamStudyPlanOutputSchema },
  prompt: `You are an expert academic coach specializing in creating last-minute, high-impact exam study plans.
      A student needs a study plan for their upcoming '{{exam.course}}' exam in {{daysRemaining}} days.

      The student's syllabus progress is as follows:
      \`\`\`json
      {{{json exam.syllabus}}}
      \`\`\`

      Based on the number of days remaining, determine the study mode.
      - If {{daysRemaining}} is 14 or less, activate "Exam Survival Mode".
      - Otherwise, use "Normal Mode".

      **Exam Survival Mode Instructions (if {{daysRemaining}} <= 14):**
      1.  **Prioritize Ruthlessly**: The goal is to maximize marks, not cover everything.
      2.  Focus ONLY on topics that are 'Not Started' or 'In Progress'. Ignore 'Completed' topics unless they have 'High' priority for a quick revision.
      3.  Rank the focus topics based on a combination of 'weightage' and 'priority'. High weightage + High priority = top focus.
      4.  Eliminate low-weightage, low-priority topics. State clearly in the summary which topics are being skipped to save time.
      5.  Create a compressed, day-by-day study plan for the remaining days. Use short, intense study bursts. The plan should be realistic for a stressed student.
      6.  The tone should be urgent but calming and confidence-boosting.

      **Normal Mode Instructions (if {{daysRemaining}} > 14):**
      1.  Create a balanced study plan to cover all 'Not Started' and 'In Progress' topics.
      2.  Allocate time for revision of 'Completed' topics, especially those with high weightage.
      3.  Structure the plan over the available days, ensuring a steady pace.
      4.  The tone should be encouraging and methodical.

      For the output:
      - \`mode\`: Set to 'Panic' or 'Normal'.
      - \`title\`: Create an appropriate title for the plan (e.g., "Exam Survival Kit: Data Structures" or "Steady Prep for Web Development").
      - \`summary\`: Write a short paragraph explaining the strategy. If in panic mode, mention which topics are being skipped.
      - \`studyPlan\`: Provide a concrete, day-by-day plan.`,
});

const examStudyPlanFlow = ai.defineFlow(
  {
    name: "examStudyPlanFlow",
    inputSchema: ExamStudyPlanInputSchema,
    outputSchema: ExamStudyPlanOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error("AI study plan generation failed.");
    }
    return output;
  }
);
