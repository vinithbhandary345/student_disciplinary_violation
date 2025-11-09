
'use server';

import { revalidatePath } from 'next/cache';

export interface ViolationInput {
  imageUri: string;
}

export async function handleViolation(input: ViolationInput) {
  console.log('Sending frame to Python backend for assessment...');

  try {
    const response = await fetch('http://127.0.0.1:5001/detect', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ imageUri: input.imageUri }),
      cache: 'no-store', // Ensure fresh requests every time
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error from backend:', errorText);
      throw new Error(`Backend server responded with ${response.status}: ${errorText}`);
    }

    const data = await response.json();

    revalidatePath('/'); // This would refresh data if we were displaying it from a DB

    return {
      success: true,
      data: {
        emailSent: data.emailSent,
        assessmentResult: data.assessmentResult,
      },
    };
  } catch (error) {
    console.error('Error handling violation:', error);
    let errorMessage = 'Could not connect to the Python backend server. Is it running?';
    if (error instanceof Error && !error.message.includes('fetch failed')) {
      errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
}
