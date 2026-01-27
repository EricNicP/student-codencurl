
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
import wav from "wav";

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
  audio: z.string().optional().describe("The base64 encoded WAV audio of the response as a data URI."),
});
export type CareerChatbotOutput = z.infer<
  typeof CareerChatbotOutputSchema
>;

export async function careerChatbot(
  input: CareerChatbotInput
): Promise<CareerChatbotOutput> {
  return careerChatbotFlow(input);
}

const TextContentSchema = z.object({
    content: z.string().describe("The chatbot's response."),
});

const prompt = ai.definePrompt({
  name: "careerChatbotPrompt",
  input: { schema: CareerChatbotInputSchema },
  output: { schema: TextContentSchema },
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

async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    const bufs: Buffer[] = [];
    writer.on('error', reject);
    writer.on('data', (d) => bufs.push(d));
    writer.on('end', () => resolve(Buffer.concat(bufs).toString('base64')));

    writer.write(pcmData);
    writer.end();
  });
}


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
    const { content } = output;

    try {
        const { media: audioMedia } = await ai.generate({
            model: 'googleai/gemini-2.5-flash-preview-tts',
            config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
                voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Algenib' },
                },
            },
            },
            prompt: content,
        });

        if (audioMedia?.url) {
            const audioBuffer = Buffer.from(
            audioMedia.url.substring(audioMedia.url.indexOf(',') + 1),
            'base64'
            );
            
            const wavBase64 = await toWav(audioBuffer);
            
            return {
                content,
                audio: 'data:audio/wav;base64,' + wavBase64
            };
        }
    } catch (e) {
        console.error("TTS generation failed, returning text only.", e);
    }
    
    return { content };
  }
);
