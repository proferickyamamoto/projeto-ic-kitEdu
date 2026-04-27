import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { useClasses, useStudents } from '@/hooks/use-storage';
import { ClassRoom, GradeLevel, Student } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

const TeacherDashboard = () => {
  const navigate = useNavigate();
  const { classes, addClass, removeClass, updateClass } = useClasses();
  const { students, addStudent, removeStudent, getStudentsByClass } = useStudents();

  const [showAddClass, setShowAddClass] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState<GradeLevel>('fundamental1');

  const [showAddStudent, setShowAddStudent] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [newStudentName, setNewStudentName] = useState('');

  const handleAddClass = () => {
    if (!newClassName.trim()) return;
    const newClass: ClassRoom = {
      id: crypto.randomUUID(),
      name: newClassName.trim(),
      gradeLevel: newClassGrade,
      connectionEnabled: false,
    };
    addClass(newClass);
    setNewClassName('');
    setShowAddClass(false);
  };

  const handleAddStudent = () => {
    if (!newStudentName.trim() || !selectedClassId) return;
    const s: Student = {
      id: crypto.randomUUID(),
      name: newStudentName.trim(),
      classId: selectedClassId,
    };
    addStudent(s);
    setNewStudentName('');
    setShowAddStudent(false);
  };

  const toggleConnection = (c: ClassRoom) => {
    updateClass({ ...c, connectionEnabled: !c.connectionEnabled });
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-lg">
        <div className="mb-6 flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate('/')} className="text-lg">← Back</Button>
          <h1 className="text-2xl font-bold text-foreground">👩‍🏫 Teacher</h1>
          <div className="w-16" />
        </div>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">Classes</h2>
          <Button onClick={() => setShowAddClass(true)} className="rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/90">
            + Add Class
          </Button>
        </div>

        {classes.length === 0 && (
          <p className="py-8 text-center text-muted-foreground">No classes yet. Add your first class!</p>
        )}

        <div className="space-y-4">
          {classes.map(c => {
            const classStudents = getStudentsByClass(c.id);
            return (
              <Card key={c.id} className="rounded-2xl">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{c.name}</CardTitle>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                        c.gradeLevel === 'fundamental1'
                          ? 'bg-robot-blue/20 text-primary'
                          : 'bg-robot-purple/20 text-robot-purple'
                      }`}>
                        {c.gradeLevel === 'fundamental1' ? 'Fund. 1' : 'Fund. 2'}
                      </span>
                      <Button variant="ghost" size="icon" onClick={() => removeClass(c.id)} className="h-8 w-8 text-destructive">✕</Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Connection toggle */}
                  <div className="mb-3 flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${c.connectionEnabled ? 'bg-robot-green animate-pulse-glow' : 'bg-destructive'}`} />
                      <span className="text-sm font-medium text-foreground">
                        {c.connectionEnabled ? 'Connection enabled' : 'Connection disabled'}
                      </span>
                    </div>
                    <Switch
                      checked={c.connectionEnabled ?? false}
                      onCheckedChange={() => toggleConnection(c)}
                    />
                  </div>

                  <div className="mb-2 flex flex-wrap gap-2">
                    {classStudents.map(s => (
                      <span key={s.id} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm text-foreground">
                        {s.name}
                        <button onClick={() => removeStudent(s.id)} className="ml-1 text-muted-foreground hover:text-destructive">✕</button>
                      </span>
                    ))}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl"
                    onClick={() => { setSelectedClassId(c.id); setShowAddStudent(true); }}
                  >
                    + Add Student
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Add Class Dialog */}
      <Dialog open={showAddClass} onOpenChange={setShowAddClass}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>New Class</DialogTitle></DialogHeader>
          <Input placeholder="Class name" value={newClassName} onChange={e => setNewClassName(e.target.value)} className="rounded-xl" />
          <div className="flex gap-2">
            <Button
              variant={newClassGrade === 'fundamental1' ? 'default' : 'outline'}
              className="flex-1 rounded-xl"
              onClick={() => setNewClassGrade('fundamental1')}
            >Fund. 1</Button>
            <Button
              variant={newClassGrade === 'fundamental2' ? 'default' : 'outline'}
              className="flex-1 rounded-xl"
              onClick={() => setNewClassGrade('fundamental2')}
            >Fund. 2</Button>
          </div>
          <DialogFooter>
            <Button onClick={handleAddClass} className="rounded-xl bg-secondary text-secondary-foreground">Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Student Dialog */}
      <Dialog open={showAddStudent} onOpenChange={setShowAddStudent}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Add Student</DialogTitle></DialogHeader>
          <Input placeholder="Student name" value={newStudentName} onChange={e => setNewStudentName(e.target.value)} className="rounded-xl" />
          <DialogFooter>
            <Button onClick={handleAddStudent} className="rounded-xl bg-secondary text-secondary-foreground">Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TeacherDashboard;
