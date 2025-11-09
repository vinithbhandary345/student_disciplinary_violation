'use server';

import { revalidatePath } from 'next/cache';
import * as nodemailer from 'nodemailer';
import { violations as allViolations } from '@/lib/data';
import { datetime } from 'zod';

export interface ViolationInput {
  imageUri: string;
}

async function sendViolationEmail(
  studentInfo: { name?: string; reg_no?: string } | null,
  timestamp: string,
  image_data_uri: string
): Promise<boolean> {
  const {
    EMAIL_HOST,
    EMAIL_PORT,
    EMAIL_SENDER,
    EMAIL_PASSWORD,
    EMAIL_RECEIVER,
  } = process.env;

  if (!EMAIL_SENDER || !EMAIL_PASSWORD || !EMAIL_RECEIVER || !EMAIL_HOST) {
    console.log('[email] SMTP not configured. Skip sending email.');
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: EMAIL_HOST,
    port: parseInt(EMAIL_PORT || '587', 10),
    secure: parseInt(EMAIL_PORT || '587', 10) === 465, // true for 465, false for other ports
    auth: {
      user: EMAIL_SENDER,
      pass: EMAIL_PASSWORD,
    },
  });

  const name = studentInfo?.name ?? 'Unidentified Student';
  const reg = studentInfo?.reg_no ?? 'Unknown';

  const subject = `Disciplinary Alert – Student without ID Card (${name})`;
  const body = `Disciplinary Alert - Missing ID Card

Name: ${name}
Reg No: ${reg}
Time: ${timestamp}
Violation: No ID Card

This is an automated alert (prototype).
`;

  try {
    await transporter.sendMail({
      from: `"${EMAIL_SENDER}" <${EMAIL_SENDER}>`,
      to: EMAIL_RECEIVER,
      subject: subject,
      text: body,
      attachments: [
        {
          filename: 'violation.jpg',
          path: image_data_uri,
        },
      ],
    });
    console.log(`[email] Sent alert for ${name}`);
    return true;
  } catch (error) {
    console.error('[email] Failed to send email:', error);
    return false;
  }
}

// A simplified, placeholder version of the Python ID detection logic
function detectIdInChest(imageUri: string): boolean {
  // This is a placeholder. In a real application, you would use a
  // library like OpenCV.js to perform the image analysis.
  // For this prototype, we'll "detect" a violation if the image is
  // the specific one from our data file.
  const VIOLATION_IMAGE_URL = 'https://images.unsplash.com/photo-1635467392233-21404af988ce?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHw3fHxwZXJzb24lMjB3YWxraW5nfGVufDB8fHx8MTc2MjY5NzQ3MXww&ixlib=rb-4.1.0&q=80&w=1080';
  
  // A real implementation wouldn't compare URIs. This is a stand-in for real image processing.
  // We're simulating a "no ID found" scenario.
  return imageUri !== VIOLATION_IMAGE_URL; 
}


export async function handleViolation(input: ViolationInput) {
  console.log('Assessing violation with Node.js backend...');

  try {
    const idFound = detectIdInChest(input.imageUri);
    let assessmentResult = '';
    let emailSent = false;

    if (!idFound) {
      assessmentResult = 'Violation detected: No ID card found in chest region.';
      const studentInfo = null; // Placeholder for student identification
      const timestamp = new Date().toISOString();

      // We aren't writing to violations.json anymore as it was part of the Python server
      // You can add database logic here to persist violations.
      
      console.log('Violation detected, sending email...');
      emailSent = await sendViolationEmail(studentInfo, timestamp, input.imageUri);
    } else {
      assessmentResult = 'No violation detected: ID card-like object found.';
    }

    revalidatePath('/'); // This would refresh data if we were displaying it from a DB

    return {
      success: true,
      data: {
        emailSent: emailSent,
        assessmentResult: assessmentResult,
      },
    };
  } catch (error) {
    console.error('Error handling violation:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'An unknown error occurred';

    return {
      success: false,
      error: `Failed to process violation: ${errorMessage}`,
    };
  }
}
