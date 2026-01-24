"use server";
/**
 * @fileOverview An AI flow to predict attendance requirements.
 *
 * - predictAttendance - A function that predicts how many classes a student needs to attend.
 * - AttendancePredictorInput - The input type for the predictAttendance function.
 * - AttendancePredictorOutput - The return type for the predictAttendance function.
 */

import { ai } from "@/ai/genkit";
import { z } from "genkit";

// Let's assume a semester has a total of 40 lectures for a course for this prediction.
const TOTAL_SEMESTER_CLASSES = 40;

export const AttendancePredictorInputSchema = z.object({
  course: z.string().describe("The name of the course."),
  present: z
    .number()
    .describe("The number of classes the student has attended so far."),
  total: z
    .number()
    .describe("The total number of classes that have occurred so far."),
});
export type AttendancePredictorInput = z.infer<
  typeof AttendancePredictorInputSchema
>;

export const AttendancePredictorOutputSchema = z.object({
  classesToAttend: z
    .number()
    .describe(
      "The minimum number of the remaining classes the student must attend."
    ),
  explanation: z
    .string()
    .describe("A friendly and encouraging explanation for the student."),
  newPercentage: z
    .number()
    .describe(
      "The new attendance percentage if the student attends the recommended number of classes."
    ),
});
export type AttendancePredictorOutput = z.infer<
  typeof AttendancePredictorOutputSchema
>;

export async function predictAttendance(
  input: AttendancePredictorInput
): Promise<AttendancePredictorOutput> {
  return attendancePredictorFlow(input);
}

const prompt = ai.definePrompt({
  name: "attendancePredictorPrompt",
  input: { schema: AttendancePredictorInputSchema },
  output: { schema: AttendancePredictorOutputSchema },
  prompt: `You are a helpful and encouraging academic advisor.
      A student needs advice on their attendance for the course: '{{course}}'.

      Current attendance:
      - Attended classes: {{present}}
      - Total classes conducted so far: {{total}}

      The college requires a minimum of 75% attendance.
      Assume a total of ${TOTAL_SEMESTER_CLASSES} classes for the entire semester.

      Your task is to:
      1. Calculate the number of classes remaining in the semester.
      2. Calculate the minimum number of these REMAINING classes the student must attend to achieve an overall attendance of AT LEAST 75% by the end of the semester. The final attendance can be more than 75%, but not less.
      3. Calculate the final attendance percentage the student will have if they follow your advice.
      4. Formulate a short, clear, and encouraging explanation for the student. Start by stating the number of classes they need to attend.

      For example, if the student must attend 15 of the remaining 20 classes, the explanation could be: "You need to attend at least 15 of the remaining 20 classes to reach your goal. You can do it!"

      If it's impossible to reach 75%, set classesToAttend to the total number of remaining classes and write an explanation that gently informs the student it's no longer possible to meet the requirement, but they should still attend all remaining classes to maximize their learning.

      Return the result in the specified JSON format.
      `,
});

const attendancePredictorFlow = ai.defineFlow(
  {
    name: "attendancePredictorFlow",
    inputSchema: AttendancePredictorInputSchema,
    outputSchema: AttendancePredictorOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error("AI prediction failed.");
    }
    return output;
  }
);
