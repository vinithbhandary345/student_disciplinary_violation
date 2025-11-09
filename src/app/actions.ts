'use server';

import {
  assessViolationAndSendEmail,
  type AssessViolationAndSendEmailInput,
} from '@/ai/flows/assess-violation-and-send-email';
import { revalidatePath } from 'next/cache';

export async function handleViolation(
  input: AssessViolationAndSendEmailInput
) {
  console.log('Handling violation with input:', input);

  try {
    const result = await assessViolationAndSendEmail(input);
    console.log('AI assessment result:', result);

    // In a real app, you would save this violation and its assessment to your database.
    // For this demo, we can just log that it happened.
    // Revalidating the path would refresh the data if it were coming from a database.
    revalidatePath('/');

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Error handling violation:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return {
      success: false,
      error: `Failed to process violation: ${errorMessage}`,
    };
  }
}
