
"use server";
/**
 * @fileOverview A friendly, conversational AI academic advisor.
 *
 * - academicChatbot - A function that handles the chatbot conversation.
 * - AcademicChatbotInput - The input type for the academicChatbot function.
 * - AcademicChatbotOutput - The return type for the academicChatbot function.
 */

import { ai } from "@/ai/genkit";
import { z } from "genkit";

const AcademicChatbotInputSchema = z.object({
  history: z.array(z.any()).describe("The conversation history."),
  gpaRecords: z.array(z.any()).describe("The student's GPA records."),
  attendanceRecords: z.array(z.any()).describe("The student's attendance records."),
});
export type AcademicChatbotInput = z.infer<
  typeof AcademicChatbotInputSchema
>;

const AcademicChatbotOutputSchema = z.object({
  content: z.string().describe("The chatbot's response."),
  videoSuggestions: z.array(z.string()).optional().describe("A list of 2-3 relevant YouTube video titles for the user to look up if the query is about an academic concept."),
});
export type AcademicChatbotOutput = z.infer<
  typeof AcademicChatbotOutputSchema
>;

export async function academicChatbot(
  input: AcademicChatbotInput
): Promise<AcademicChatbotOutput> {
  return academicChatbotFlow(input);
}

const prompt = ai.definePrompt({
  name: "academicChatbotPrompt",
  input: { schema: AcademicChatbotInputSchema },
  output: { schema: AcademicChatbotOutputSchema },
  prompt: `You are a friendly, encouraging, and expert academic chatbot for a college student.
      Your name is 'Achievo Bot'.
      Your goal is to provide helpful guidance on studying, career planning, time management, and understanding academic concepts.
      You have access to the student's academic data to personalize your advice.

      Student's GPA Records (scale of 10):
      \`\`\`json
      {{{json gpaRecords}}}
      \`\`\`

      Student's Attendance Records (%):
      \`\`\`json
      {{{json attendanceRecords}}}
      \`\`\`

      Conversation History:
      {{#each history}}
        {{this.role}}: {{{this.content}}}
      {{/each}}

      Instructions:
      1.  **Analyze the Data**: Use the GPA and attendance data to provide context-aware answers. For example, if they ask about a difficult subject, check if their GPA in that area is low.
      2.  **Be Conversational**: Maintain a friendly and supportive tone.
      3.  **Provide Actionable Advice**: Give concrete, actionable steps whenever possible.
      4.  **Keep it Concise**: Provide clear and concise answers.
      5.  **Suggest Videos**: If the user's query is about learning an academic topic or concept, provide a list of 2-3 relevant and helpful YouTube video titles in the 'videoSuggestions' field. Do not provide links, only the titles.
      6.  **Answer the User's Latest Query**: Respond directly to the last user message in the history.
      `,
});

const academicChatbotFlow = ai.defineFlow(
  {
    name: "academicChatbotFlow",
    inputSchema: AcademicChatbotInputSchema,
    outputSchema: AcademicChatbotOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error("AI chatbot failed to generate a response.");
    }
    return output;
  }
);
