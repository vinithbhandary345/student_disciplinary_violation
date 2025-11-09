import Image from 'next/image';
import { UserPlus, MoreVertical, Edit, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { students, type Student } from '@/lib/data';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function StudentManagement() {
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Student Database
          </h2>
          <p className="text-muted-foreground">
            Manage registered students and their information.
          </p>
        </div>
        <Button>
          <UserPlus className="mr-2 h-4 w-4" />
          Add Student
        </Button>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {students.map((student: Student) => (
          <Card key={student.id}>
            <CardHeader className="flex-row items-start justify-between">
              <CardTitle>{student.name}</CardTitle>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>
                    <Edit className="mr-2 h-4 w-4" /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                    <Trash className="mr-2 h-4 w-4" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <Image
                src={student.photo.imageUrl}
                alt={`Photo of ${student.name}`}
                width={128}
                height={128}
                data-ai-hint={student.photo.imageHint}
                className="rounded-full"
              />
              <div className="text-center">
                <p className="text-sm text-muted-foreground">{student.id}</p>
                <p className="text-sm text-muted-foreground">{student.email}</p>
              </div>
            </CardContent>
            <CardFooter>
              {student.isRegistered ? (
                <Badge className="w-full justify-center">Registered</Badge>
              ) : (
                <Badge variant="destructive" className="w-full justify-center">
                  Not Registered
                </Badge>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
