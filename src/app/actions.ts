'use server';

import { revalidatePath } from 'next/cache';

export interface ViolationInput {
  imageUri: string;
}

export async function handleViolation(
  input: ViolationInput
) {
  console.log('Forwarding violation to Python backend...');

  try {
    const response = await fetch('http://127.0.0.1:5001/detect', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ imageUri: input.imageUri }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Backend error: ${response.status} ${errorText}`);
    }

    const result = await response.json();
    console.log('Python backend assessment result:', result);

    revalidatePath('/'); // This would refresh data if we were displaying it from a DB

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Error handling violation:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    
    // Provide a more helpful error message for network errors
    if (errorMessage.includes('fetch failed')) {
        return {
          success: false,
          error: `Failed to connect to the Python backend. Is it running? (Error: ${errorMessage})`,
        };
    }

    return {
      success: false,
      error: `Failed to process violation: ${errorMessage}`,
    };
  }
}

    