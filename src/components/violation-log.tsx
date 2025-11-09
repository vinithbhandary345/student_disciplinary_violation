import Image from 'next/image';
import { formatDistanceToNow } from 'date-fns';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { violations, type Violation, students } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';

function getStudentPhoto(studentId?: string) {
  if (!studentId) return null;
  const student = students.find(s => s.id === studentId);
  return student?.photo;
}

export default function ViolationLog() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Violation History</CardTitle>
        <CardDescription>
          A log of all detected ID card and access violations.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Image</TableHead>
              <TableHead>Student</TableHead>
              <TableHead>Details</TableHead>
              <TableHead>Assessment</TableHead>
              <TableHead className="text-right">Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {violations.map((violation: Violation) => (
              <TableRow key={violation.id}>
                <TableCell>
                  <Image
                    src={violation.image.imageUrl}
                    alt={violation.image.description}
                    width={80}
                    height={60}
                    data-ai-hint={violation.image.imageHint}
                    className="rounded-md object-cover"
                  />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage
                        src={getStudentPhoto(violation.studentId)?.imageUrl}
                      />
                      <AvatarFallback>
                        {violation.studentName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="font-medium">{violation.studentName}</div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    <Badge
                      variant={
                        violation.violationType === 'No ID Card'
                          ? 'destructive'
                          : 'secondary'
                      }
                    >
                      {violation.violationType}
                    </Badge>
                    <Badge
                      variant={
                        violation.status === 'Alert Sent' ? 'default' : 'outline'
                      }
                      className="w-fit"
                    >
                      {violation.status}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell className="max-w-xs truncate text-muted-foreground">
                  {violation.assessment}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {formatDistanceToNow(new Date(violation.timestamp), {
                    addSuffix: true,
                  })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
