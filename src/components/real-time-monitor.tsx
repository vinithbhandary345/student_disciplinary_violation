'use client';

import * as React from 'react';
import { useTransition } from 'react';
import Image from 'next/image';
import { Loader2, Zap } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { handleViolation } from '@/app/actions';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { students, type Student } from '@/lib/data';
import type { AssessViolationAndSendEmailInput } from '@/ai/flows/assess-violation-and-send-email';

const cameraFeedImage = PlaceHolderImages.find(
  img => img.id === 'camera-feed-1'
);

export default function RealTimeMonitor() {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [selectedStudentId, setSelectedStudentId] = React.useState<string>(
    students[0].id
  );
  const [status, setStatus] = React.useState('Monitoring...');
  const [lastViolation, setLastViolation] = React.useState<string | null>(null);

  const onSimulate = (violationType: 'no_id' | 'unknown_person') => {
    setStatus(
      `Simulating '${violationType === 'no_id' ? 'No ID' : 'Unknown Person'}'...`
    );
    setLastViolation(null);

    const student = students.find(s => s.id === selectedStudentId);

    const input: AssessViolationAndSendEmailInput = {
      violationType,
      // In a real app, this would be a base64 data URI from the camera feed
      imageUri: 'https://picsum.photos/seed/violation-sim/400/300',
      studentName: violationType === 'no_id' ? student?.name : undefined,
      confidenceLevel: violationType === 'no_id' ? 0.95 : undefined,
    };

    startTransition(async () => {
      const result = await handleViolation(input);
      if (result.success && result.data) {
        setStatus('Monitoring...');
        setLastViolation(result.data.assessmentResult);
        toast({
          title: 'AI Assessment Complete',
          description: result.data.emailSent
            ? `Violation assessed. Email sent to disciplinary team.`
            : `Violation assessed. AI determined it did not warrant an email.`,
          variant: result.data.emailSent ? 'default' : 'destructive',
        });
      } else {
        setStatus('Error during simulation.');
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Live Camera Feed</CardTitle>
          <CardDescription>Main entrance hallway</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="aspect-[4/3] w-full overflow-hidden rounded-md bg-muted">
            {cameraFeedImage && (
              <Image
                src={cameraFeedImage.imageUrl}
                alt={cameraFeedImage.description}
                width={800}
                height={600}
                data-ai-hint={cameraFeedImage.imageHint}
                className="h-full w-full object-cover"
                priority
              />
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>System Status & Actions</CardTitle>
          <CardDescription>
            Simulate violations to test the AI system.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="font-medium">Status</span>
            <span className="text-muted-foreground">{status}</span>
          </div>

          <div className="space-y-2">
            <Label htmlFor="student-select">
              Select Student for Simulation
            </Label>
            <Select
              value={selectedStudentId}
              onValueChange={setSelectedStudentId}
            >
              <SelectTrigger id="student-select">
                <SelectValue placeholder="Select a student" />
              </SelectTrigger>
              <SelectContent>
                {students.map((student: Student) => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {lastViolation && (
            <div className="rounded-lg border border-accent/50 bg-accent/10 p-3 text-sm">
              <p className="font-semibold text-accent-foreground/80">
                Last AI Assessment:
              </p>
              <p className="text-muted-foreground">{lastViolation}</p>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
          <Button
            className="w-full"
            onClick={() => onSimulate('no_id')}
            disabled={isPending}
          >
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Zap className="mr-2 h-4 w-4" />
            )}
            Simulate 'No ID' Violation
          </Button>
          <Button
            className="w-full"
            variant="secondary"
            onClick={() => onSimulate('unknown_person')}
            disabled={isPending}
          >
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Zap className="mr-2 h-4 w-4" />
            )}
            Simulate 'Unknown Person'
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
