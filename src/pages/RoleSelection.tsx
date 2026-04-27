import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import logoModozero from '@/assets/logo-modozero.png';

const RoleSelection = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-background p-6">
      <div className="text-center">
        <img src={logoModozero} alt="ModoZero Tecnologia" className="mx-auto mb-4 h-40 w-40 object-contain mix-blend-multiply" />
        <h1 className="text-3xl font-bold text-foreground">RoboCode</h1>
        <p className="mt-2 text-lg text-muted-foreground">Programe seu robô!</p>
      </div>

      <div className="flex w-full max-w-xs flex-col gap-4">
        <Button
          onClick={() => navigate('/student/select')}
          className="h-20 rounded-2xl bg-primary text-2xl font-bold text-primary-foreground hover:bg-primary/90"
        >
          🎓 Student
        </Button>
        <Button
          onClick={() => navigate('/teacher')}
          variant="outline"
          className="h-20 rounded-2xl border-2 text-2xl font-bold hover:bg-muted"
        >
          👩‍🏫 Teacher
        </Button>
      </div>
    </div>
  );
};

export default RoleSelection;
