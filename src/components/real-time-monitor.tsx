'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { Loader2, Zap, Camera } from 'lucide-react';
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
import { students, type Student } from '@/lib/data';
import type { AssessViolationAndSendEmailInput } from '@/ai/flows/assess-violation-and-send-email';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

export default function RealTimeMonitor() {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [selectedStudentId, setSelectedStudentId] = React.useState<string>(
    students[0].id
  );
  const [status, setStatus] = React.useState('Initializing Camera...');
  const [lastViolation, setLastViolation] = React.useState<string | null>(null);
  const [hasCameraPermission, setHasCameraPermission] = React.useState<boolean | null>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const getCameraPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        setHasCameraPermission(true);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setStatus('Monitoring...');
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        setStatus('Camera permission denied.');
        toast({
          variant: 'destructive',
          title: 'Camera Access Denied',
          description: 'Please enable camera permissions in your browser settings to use this feature.',
        });
      }
    };

    getCameraPermission();
  }, [toast]);
  
  const captureFrame = (): string | null => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg');
      }
    }
    return null;
  };


  const onSimulate = (violationType: 'no_id' | 'unknown_person' | 'live_capture') => {
    let imageUri: string | null = 'https://picsum.photos/seed/violation-sim/400/300';
    let student: Student | undefined = students.find(s => s.id === selectedStudentId);
    let finalViolationType: 'no_id' | 'unknown_person' | 'live_capture' = violationType;

    if (violationType === 'live_capture') {
        imageUri = captureFrame();
        if (!imageUri) {
            toast({
                title: 'Error',
                description: 'Could not capture frame from video.',
                variant: 'destructive',
            });
            return;
        }
        setStatus("Simulating 'Live Capture'...");
    } else {
        setStatus(`Simulating '${violationType === 'no_id' ? 'No ID' : 'Unknown Person'}'...`);
    }

    setLastViolation(null);

    const input: AssessViolationAndSendEmailInput = {
      violationType: finalViolationType,
      imageUri: imageUri,
      studentName: finalViolationType === 'no_id' ? student?.name : undefined,
      confidenceLevel: finalViolationType === 'no_id' ? 0.95 : undefined,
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
          <div className="aspect-video w-full overflow-hidden rounded-md bg-muted">
            <video ref={videoRef} className="h-full w-full object-cover" autoPlay muted playsInline />
            <canvas ref={canvasRef} className="hidden" />
          </div>
            {hasCameraPermission === false && (
                <Alert variant="destructive" className="mt-4">
                <AlertTitle>Camera Access Required</AlertTitle>
                <AlertDescription>
                    Please allow camera access in your browser settings to use this feature.
                </AlertDescription>
                </Alert>
            )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>System Status & Actions</CardTitle>
          <CardDescription>
            Simulate violations or use the live feed to test the AI system.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="font-medium">Status</span>
            <span className="text-muted-foreground">{status}</span>
          </div>

          <div className="space-y-2">
            <Label htmlFor="student-select">
              Select Student for 'No ID' Simulation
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
            onClick={() => onSimulate('live_capture')}
            disabled={isPending || !hasCameraPermission}
          >
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Camera className="mr-2 h-4 w-4" />
            )}
            Capture and Assess Violation
          </Button>
          <Button
            className="w-full"
            variant="secondary"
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
