import type { ImagePlaceholder } from './placeholder-images';
import { PlaceHolderImages } from './placeholder-images';

const getImage = (id: string): ImagePlaceholder => {
  const image = PlaceHolderImages.find(img => img.id === id);
  if (!image) {
    // Fallback to a default image if not found, to prevent crashes
    return {
      id: 'not-found',
      description: 'Image not found',
      imageUrl: 'https://picsum.photos/seed/error/200/200',
      imageHint: 'placeholder',
    };
  }
  return image;
};

export interface Student {
  id: string;
  name: string;
  email: string;
  photo: ImagePlaceholder;
  isRegistered: boolean;
}

export const students: Student[] = [
  {
    id: 'S001',
    name: 'Jane Doe',
    email: 'jane.doe@example.com',
    photo: getImage('student-1'),
    isRegistered: true,
  },
  {
    id: 'S002',
    name: 'John Smith',
    email: 'john.smith@example.com',
    photo: getImage('student-2'),
    isRegistered: true,
  },
  {
    id: 'S003',
    name: 'Emily Jones',
    email: 'emily.jones@example.com',
    photo: getImage('student-3'),
    isRegistered: true,
  },
];

export type ViolationStatus = 'Alert Sent' | 'Dismissed by AI' | 'Pending Review';
export type ViolationType = 'No ID Card' | 'Unknown Person';

export interface Violation {
  id: string;
  studentId?: string;
  studentName: string;
  violationType: ViolationType;
  timestamp: string;
  image: ImagePlaceholder;
  status: ViolationStatus;
  assessment: string;
}

export const violations: Violation[] = [
  {
    id: 'V001',
    studentId: 'S001',
    studentName: 'Jane Doe',
    violationType: 'No ID Card',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    image: getImage('violation-1'),
    status: 'Alert Sent',
    assessment:
      'High confidence detection of a student without a visible ID card. Email sent to the disciplinary team.',
  },
  {
    id: 'V002',
    studentName: 'Unknown',
    violationType: 'Unknown Person',
    timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    image: getImage('violation-2'),
    status: 'Alert Sent',
    assessment:
      'An unrecognized individual was detected in a restricted area. Escalated for manual review.',
  },
  {
    id: 'V003',
    studentId: 'S002',
    studentName: 'John Smith',
    violationType: 'No ID Card',
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    image: getImage('violation-1'),
    status: 'Dismissed by AI',
    assessment:
      'Low confidence detection. The object identified as a person might not be clear enough to confirm a violation.',
  },
];
