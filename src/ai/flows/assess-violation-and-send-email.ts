'use server';

/**
 * @fileOverview This file defines a Genkit flow for assessing ID card violations and sending email notifications.
 *
 * - assessViolationAndSendEmail -  A function that assesses the severity of a potential ID card violation using AI and sends an email notification to the disciplinary team if necessary.
 * - AssessViolationAndSendEmailInput - The input type for the assessViolationAndSendEmail function.
 * - AssessViolationAndSendEmailOutput - The return type for the assessViolationAndSendEmail function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {sendEmail} from '@/services/email-service';

const AssessViolationAndSendEmailInputSchema = z.object({
  violationType: z.enum(['no_id', 'unknown_person', 'live_capture']).describe('The type of violation detected: no_id, unknown_person, or live_capture.'),
  imageUri: z.string().describe('The data URI of the image containing the potential violation.'),
  studentName: z.string().optional().describe('The name of the student, if recognized.'),
  confidenceLevel: z.number().optional().describe('The confidence level of the face recognition, if available.'),
});
export type AssessViolationAndSendEmailInput = z.infer<typeof AssessViolationAndSendEmailInputSchema>;

const AssessViolationAndSendEmailOutputSchema = z.object({
  emailSent: z.boolean().describe('Whether or not an email was sent to the disciplinary team.'),
  assessmentResult: z.string().describe('The AI assessment of the violation severity.'),
});
export type AssessViolationAndSendEmailOutput = z.infer<typeof AssessViolationAndSendEmailOutputSchema>;

export async function assessViolationAndSendEmail(
  input: AssessViolationAndSendEmailInput
): Promise<AssessViolationAndSendEmailOutput> {
  return assessViolationAndSendEmailFlow(input);
}

const assessViolationPrompt = ai.definePrompt({
  name: 'assessViolationPrompt',
  input: {
    schema: AssessViolationAndSendEmailInputSchema,
  },
  output: {
    schema: z.object({
      shouldSendEmail: z
        .boolean()
        .describe(
          'Whether an email should be sent to the disciplinary team based on the violation assessment.'
        ),
      assessmentExplanation: z
        .string()
        .describe('The explanation for the decision to send or not send an email.'),
    }),
  },
  prompt: `You are an AI assistant tasked with assessing the severity of potential ID card violations in a college campus setting. Your goal is to minimize false positives by considering factors like image quality, clarity, and the likelihood of an actual violation.

For 'live_capture' violation types, analyze the image to determine if a violation (like no ID card or an unrecognized person) is occurring.

You are provided with the following information:
- Violation Type: {{{violationType}}}
- Image: {{media url=imageUri}}
{{#if studentName}}
- Student Name: {{{studentName}}}
{{/if}}
{{#if confidenceLevel}}
- Face Recognition Confidence: {{{confidenceLevel}}}
{{/if}}

Based on this information, determine if the violation warrants sending an email notification to the disciplinary team. Consider the following:
- Image Quality: Is the image clear and well-lit?
- Violation Likelihood: How likely is it that an actual violation occurred?

Respond with whether an email should be sent and a brief explanation of your reasoning.

Output your reasoning and decision in JSON format.
`,
});

const assessViolationAndSendEmailFlow = ai.defineFlow(
  {
    name: 'assessViolationAndSendEmailFlow',
    inputSchema: AssessViolationAndSendEmailInputSchema,
    outputSchema: AssessViolationAndSendEmailOutputSchema,
  },
  async input => {
    const {output} = await assessViolationPrompt(input);

    let emailSent = false;
    if (output!.shouldSendEmail) {
      try {
        await sendEmail({
          to: 'vinithbhandary253@gmail.com',
          subject: `ID Card Violation Alert: ${input.violationType}`,
          html: `An ID card violation has been detected.\n\nViolation Type: ${input.violationType}\n${input.studentName ? `Student Name: ${input.studentName}\n` : ''}${input.confidenceLevel ? `Face Recognition Confidence: ${input.confidenceLevel}\n` : ''}Assessment Result: ${output!.assessmentExplanation}\nImage: <img src="${input.imageUri}" alt="Violation Image">`,
        });
        emailSent = true;
      } catch (error) {
        console.error('Error sending email:', error);
        // Consider a fallback mechanism here, such as logging the violation for later review.
      }
    }

    return {
      emailSent: emailSent,
      assessmentResult: output!.assessmentExplanation,
    };
  }
);
