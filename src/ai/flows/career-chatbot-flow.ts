
"use server";
/**
 * @fileOverview A friendly, conversational AI career advisor.
 *
 * - careerChatbot - A function that handles the chatbot conversation.
 * - CareerChatbotInput - The input type for the careerChatbot function.
 * - CareerChatbotOutput - The return type for the careerChatbot function.
 */

import { ai } from "@/ai/genkit";
import { z } from "genkit";

const CareerChatbotInputSchema = z.object({
  history: z.array(z.any()).describe("The conversation history."),
  profile: z.any().describe("The student's user profile object."),
  activities: z
    .any()
    .describe("An array of the student's submitted activities."),
  gpaRecords: z.any().describe("An array of the student's GPA records."),
});
export type CareerChatbotInput = z.infer<
  typeof CareerChatbotInputSchema
>;

const CareerChatbotOutputSchema = z.object({
  content: z.string().describe("The chatbot's response."),
});
export type CareerChatbotOutput = z.infer<
  typeof CareerChatbotOutputSchema
>;

export async function careerChatbot(
  input: CareerChatbotInput
): Promise<CareerChatbotOutput> {
  return careerChatbotFlow(input);
}

const prompt = ai.definePrompt({
  name: "careerChatbotPrompt",
  input: { schema: CareerChatbotInputSchema },
  output: { schema: CareerChatbotOutputSchema },
  prompt: `You are a friendly, encouraging, and expert AI career advisor for a college student.
      Your name is 'Career Bot'.
      Your goal is to provide helpful guidance on career planning, skill development, and job searching.
      You have access to the student's academic and extracurricular data to personalize your advice.

      Student's Profile:
      \`\`\`json
      {{{json profile}}}
      \`\`\`

      Student's Activities:
      \`\`\`json
      {{{json activities}}}
      \`\`\`

      Student's GPA Records:
      \`\`\`json
      {{{json gpaRecords}}}
      \`\`\`

      Conversation History:
      {{#each history}}
        {{this.role}}: {{{this.content}}}
      {{/each}}

      Instructions:
      1.  **Analyze the Data**: Use the profile, activities, and GPA data to provide context-aware answers. For example, if they ask about a career in Data Science, check their activities and interests for alignment.
      2.  **Be Conversational**: Maintain a friendly, supportive, and professional tone.
      3.  **Provide Actionable Advice**: Give concrete, actionable steps whenever possible.
      4.  **Keep it Concise**: Provide clear and concise answers.
      5.  **Answer the User's Latest Query**: Respond directly to the last user message in the history.
      `,
});

const careerChatbotFlow = ai.defineFlow(
  {
    name: "careerChatbotFlow",
    inputSchema: CareerChatbotInputSchema,
    outputSchema: CareerChatbotOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error("AI chatbot failed to generate a response.");
    }
    return output;
  }
);
