import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useClasses, useStudents } from '@/hooks/use-storage';

const StudentSelect = () => {
  const navigate = useNavigate();
  const { classes } = useClasses();
  const { getStudentsByClass } = useStudents();
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);

  const selectedClass = classes.find(c => c.id === selectedClassId);
  const studentList = selectedClassId ? getStudentsByClass(selectedClassId) : [];

  const handleStudentSelect = (studentId: string) => {
    const student = studentList.find(s => s.id === studentId);
    if (!student || !selectedClass) return;
    navigate('/program', {
      state: {
        studentId: student.id,
        studentName: student.name,
        gradeLevel: selectedClass.gradeLevel,
        connectionEnabled: selectedClass.connectionEnabled ?? false,
      },
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-background p-4">
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-6 flex items-center">
          <Button variant="ghost" onClick={() => navigate('/')} className="text-lg">← Back</Button>
        </div>

        {!selectedClassId ? (
          <>
            <div className="mb-6 text-center">
              <div className="mb-2 text-5xl">📚</div>
              <h1 className="text-2xl font-bold text-foreground">Choose your class</h1>
            </div>
            {classes.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">No classes available. Ask your teacher to set up a class!</p>
            ) : (
              <div className="space-y-3">
                {classes.map(c => (
                  <Button
                    key={c.id}
                    onClick={() => setSelectedClassId(c.id)}
                    variant="outline"
                    className="h-16 w-full rounded-2xl border-2 text-xl font-semibold hover:bg-muted"
                  >
                    {c.name}
                  </Button>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="mb-6 text-center">
              <div className="mb-2 text-5xl">👋</div>
              <h1 className="text-2xl font-bold text-foreground">Who are you?</h1>
              <p className="text-muted-foreground">{selectedClass?.name}</p>
            </div>
            <Button variant="ghost" onClick={() => setSelectedClassId(null)} className="mb-4">← Change class</Button>
            {studentList.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">No students in this class yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {studentList.map(s => (
                  <Button
                    key={s.id}
                    onClick={() => handleStudentSelect(s.id)}
                    className="h-16 rounded-2xl bg-primary text-lg font-bold text-primary-foreground hover:bg-primary/90"
                  >
                    {s.name}
                  </Button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default StudentSelect;
