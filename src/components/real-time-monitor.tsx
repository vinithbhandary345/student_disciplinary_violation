'use client';

import * as React from 'react';
import { useTransition } from 'react';
import { Loader2, Zap, CameraOff, Camera } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { handleViolation, type ViolationInput } from '@/app/actions';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { students } from '@/lib/data';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

export default function RealTimeMonitor() {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [isMonitoring, setIsMonitoring] = React.useState(true);
  const [status, setStatus] = React.useState('Initializing Camera...');
  const [lastViolation, setLastViolation] = React.useState<string | null>(null);
  const [hasCameraPermission, setHasCameraPermission] =
    React.useState<boolean | null>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const monitoringIntervalRef = React.useRef<NodeJS.Timeout | null>(null);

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

  const assessLiveFrame = React.useCallback(() => {
    if (isPending || !isMonitoring) return;

    const imageUri = captureFrame();
    if (!imageUri) {
      console.error('Could not capture frame from video.');
      return;
    }

    setStatus('Assessing live frame...');
    setLastViolation(null);

    const input: ViolationInput = {
      imageUri: imageUri,
    };

    startTransition(async () => {
      const result = await handleViolation(input);
      if (result.success && result.data) {
        setStatus(isMonitoring ? 'Monitoring...' : 'Paused');
        setLastViolation(result.data.assessmentResult);
        if (result.data.emailSent) {
          toast({
            title: 'Violation Detected!',
            description: `Assessment: ${result.data.assessmentResult}`,
            variant: 'destructive',
          });
        }
      } else {
        setStatus('Error during assessment.');
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        });
      }
    });
  }, [isPending, isMonitoring, toast]);

  React.useEffect(() => {
    const getCameraPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
        });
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
          description:
            'Please enable camera permissions in your browser settings to use this feature.',
        });
      }
    };

    getCameraPermission();
  }, [toast]);

  React.useEffect(() => {
    if (isMonitoring && hasCameraPermission) {
      setStatus('Monitoring...');
      monitoringIntervalRef.current = setInterval(assessLiveFrame, 10000); // every 10 seconds
    } else {
      if (monitoringIntervalRef.current) {
        clearInterval(monitoringIntervalRef.current);
      }
      if (hasCameraPermission) {
        setStatus('Paused');
      }
    }

    return () => {
      if (monitoringIntervalRef.current) {
        clearInterval(monitoringIntervalRef.current);
      }
    };
  }, [isMonitoring, hasCameraPermission, assessLiveFrame]);
  
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Live Camera Feed</CardTitle>
          <CardDescription>Main entrance hallway</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="aspect-video w-full overflow-hidden rounded-md bg-muted">
            <video
              ref={videoRef}
              className="h-full w-full object-cover"
              autoPlay
              muted
              playsInline
            />
            <canvas ref={canvasRef} className="hidden" />
          </div>
          {hasCameraPermission === false && (
            <Alert variant="destructive" className="mt-4">
              <CameraOff className="h-4 w-4" />
              <AlertTitle>Camera Access Required</AlertTitle>
              <AlertDescription>
                Please allow camera access in your browser settings to use this
                feature.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>System Status & Actions</CardTitle>
          <CardDescription>
            Live monitoring is active.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="font-medium">Status</span>
            <span className="flex items-center gap-2 text-muted-foreground">
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {status}
            </span>
          </div>
          
          {lastViolation && (
            <div className="rounded-lg border border-accent/50 bg-accent/10 p-3 text-sm">
              <p className="font-semibold text-accent-foreground/80">
                Last Assessment:
              </p>
              <p className="text-muted-foreground">{lastViolation}</p>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
          <Button
            className="w-full"
            onClick={() => setIsMonitoring(!isMonitoring)}
            disabled={!hasCameraPermission || isPending}
            variant={isMonitoring ? 'destructive' : 'default'}
          >
            {isMonitoring ? (
              <CameraOff className="mr-2 h-4 w-4" />
            ) : (
              <Camera className="mr-2 h-4 w-4" />
            )}
            {isMonitoring ? 'Pause Monitoring' : 'Resume Monitoring'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

    