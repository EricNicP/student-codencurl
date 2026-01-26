
"use server";
/**
 * @fileOverview An AI flow to generate a student's professional portfolio as an HTML document.
 *
 * - generatePortfolio - A function that creates the portfolio.
 * - PortfolioGeneratorInput - The input type for the generatePortfolio function.
 * - PortfolioGeneratorOutput - The return type for the generatePortfolio function.
 */

import { ai } from "@/ai/genkit";
import { z } from "genkit";

const PortfolioGeneratorInputSchema = z.object({
  profile: z.any().describe("The student's user profile object."),
  activities: z
    .any()
    .describe("An array of the student's submitted activities."),
  gpaRecords: z.any().describe("An array of the student's GPA records."),
  skills: z.string().describe("A comma-separated list of the student's skills."),
  competitions: z.string().describe("A summary of competitions the student has participated in."),
  internships: z.string().describe("A summary of internships the student has completed."),
});
export type PortfolioGeneratorInput = z.infer<
  typeof PortfolioGeneratorInputSchema
>;

const PortfolioGeneratorOutputSchema = z.object({
  portfolioHtml: z
    .string()
    .describe("The fully-formed HTML content of the generated portfolio."),
});
export type PortfolioGeneratorOutput = z.infer<
  typeof PortfolioGeneratorOutputSchema
>;

export async function generatePortfolio(
  input: PortfolioGeneratorInput
): Promise<PortfolioGeneratorOutput> {
  return portfolioGeneratorFlow(input);
}

const prompt = ai.definePrompt({
  name: "portfolioGeneratorPrompt",
  input: { schema: PortfolioGeneratorInputSchema },
  output: { schema: PortfolioGeneratorOutputSchema },
  prompt: `You are an expert web designer and career coach. Your task is to generate a complete, professional, and visually appealing single-page HTML portfolio for a student.

      Use Tailwind CSS for styling. The portfolio should be a single HTML string, including all necessary HTML tags, a head section with a title and Tailwind CDN link, and a body.

      The portfolio should have the following sections:
      1.  **Header:** Student's Name ({{profile.fullName}}), Email ({{profile.email}}), and Phone ({{profile.phone}}).
      2.  **About Me:** A brief, engaging summary. Use the student's interests ({{profile.interests}}) to make it personal.
      3.  **Skills:** A section listing the provided skills ({{skills}}).
      4.  **Academic Achievements:** A summary of their GPA records ({{{json gpaRecords}}}) and a list of key verified activities ({{{json activities}}}). Highlight achievements from their activities.
      5.  **Competitions:** A section detailing their participation in competitions ({{competitions}}).
      6.  **Internships:** A section detailing their internship experiences ({{internships}}).
      7.  **Footer:** A simple footer with the current year.

      **Instructions:**
      - Generate a complete, valid HTML document as a single string.
      - Use Tailwind CSS classes for styling. Make it look clean, modern, and professional. Use cards, sections, and good typography.
      - The entire output MUST be a single HTML string enclosed in the 'portfolioHtml' field.
      - Include this in the <head>: <script src="https://cdn.tailwindcss.com"></script>
      - Use a professional and encouraging tone throughout the portfolio content.

      Student Data:
      - Profile: \`\`\`json {{{json profile}}} \`\`\`
      - Activities: \`\`\`json {{{json activities}}} \`\`\`
      - GPA Records: \`\`\`json {{{json gpaRecords}}} \`\`\`
      - Skills: {{skills}}
      - Competitions: {{competitions}}
      - Internships: {{internships}}
      `,
});

const portfolioGeneratorFlow = ai.defineFlow(
  {
    name: "portfolioGeneratorFlow",
    inputSchema: PortfolioGeneratorInputSchema,
    outputSchema: PortfolioGeneratorOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error("AI portfolio generation failed.");
    }
    return output;
  }
);
