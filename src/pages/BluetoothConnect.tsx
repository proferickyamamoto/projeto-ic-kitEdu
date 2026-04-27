import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { GradeLevel } from '@/types';

const BluetoothConnect = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { studentName, gradeLevel } = (location.state || {}) as {
    studentId?: string; studentName?: string; gradeLevel?: GradeLevel;
  };

  const {
    devices, connectedDeviceId, connectedDeviceName,
    scanning, connecting, error,
    scan, connect, disconnect,
  } = useBluetooth();

  useEffect(() => {
    if (!studentName) navigate('/student/select');
  }, [studentName, navigate]);

  const handleConnect = async (deviceId: string, name: string) => {
    await connect(deviceId, name);
  };

  useEffect(() => {
    if (connectedDeviceId) {
      const timer = setTimeout(() => {
        navigate('/program', {
          state: { ...location.state, deviceId: connectedDeviceId, deviceName: connectedDeviceName },
        });
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [connectedDeviceId, connectedDeviceName, navigate, location.state]);

  return (
    <div className="flex min-h-screen flex-col bg-background p-4">
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-6 flex items-center">
          <Button variant="ghost" onClick={() => navigate('/student/select')} className="text-lg">← Back</Button>
        </div>

        <div className="mb-6 text-center">
          <div className="mb-2 text-5xl">📡</div>
          <h1 className="text-2xl font-bold text-foreground">Connect to Robot</h1>
          <p className="text-muted-foreground">Hi {studentName}! Let's find your robot.</p>
        </div>

        <Button
          onClick={scan}
          disabled={scanning}
          className="mb-6 h-14 w-full rounded-2xl bg-accent text-lg font-bold text-accent-foreground hover:bg-accent/90"
        >
          {scanning ? '🔍 Scanning...' : '🔍 Scan for Robots'}
        </Button>

        {error && (
          <div className="mb-4 rounded-2xl bg-destructive/10 p-4 text-center text-destructive">
            <p className="font-semibold">Oops!</p>
            <p className="text-sm">{error}</p>
            <p className="mt-1 text-xs text-muted-foreground">Can't find your robot? Make sure it's turned on!</p>
          </div>
        )}

        {connectedDeviceId && (
          <div className="mb-4 flex items-center justify-between rounded-2xl bg-robot-green/10 p-4">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 animate-pulse-glow rounded-full bg-robot-green" />
              <span className="font-bold text-foreground">{connectedDeviceName}</span>
            </div>
            <Button variant="outline" size="sm" onClick={disconnect} className="rounded-xl">Disconnect</Button>
          </div>
        )}

        <div className="space-y-3">
          {devices.map(d => (
            <button
              key={d.device.deviceId}
              onClick={() => handleConnect(d.device.deviceId, d.device.name || 'Robot')}
              disabled={connecting || !!connectedDeviceId}
              className="flex w-full items-center justify-between rounded-2xl border-2 border-border bg-card p-4 transition-colors hover:bg-muted disabled:opacity-50"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">🤖</span>
                <span className="text-lg font-semibold text-foreground">{d.device.name || 'Unknown'}</span>
              </div>
              <div className="flex items-center gap-2">
                {d.rssi && (
                  <span className="text-xs text-muted-foreground">{d.rssi} dBm</span>
                )}
                {connecting ? (
                  <span className="text-sm text-muted-foreground">Connecting...</span>
                ) : (
                  <span className="text-sm font-bold text-primary">Connect</span>
                )}
              </div>
            </button>
          ))}
        </div>

        {devices.length === 0 && !scanning && (
          <p className="py-8 text-center text-muted-foreground">Tap "Scan" to find nearby robots</p>
        )}
      </div>
    </div>
  );
};

export default BluetoothConnect;
