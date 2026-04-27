import { useState, useCallback } from 'react';
import { bluetoothService } from '@/services/bluetooth';
import { RobotPayload } from '@/types';
import { ScanResult } from '@capacitor-community/bluetooth-le';

export function useBluetooth() {
  const [devices, setDevices] = useState<ScanResult[]>([]);
  const [connectedDeviceId, setConnectedDeviceId] = useState<string | null>(null);
  const [connectedDeviceName, setConnectedDeviceName] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initialize = useCallback(async () => {
    try {
      await bluetoothService.initialize();
    } catch (e: any) {
      setError(e.message || 'Failed to initialize Bluetooth');
    }
  }, []);

  const scan = useCallback(async () => {
    setScanning(true);
    setError(null);
    try {
      await bluetoothService.initialize();
      const results = await bluetoothService.scan();
      setDevices(results);
    } catch (e: any) {
      setError(e.message || 'Scan failed');
    } finally {
      setScanning(false);
    }
  }, []);

  const connect = useCallback(async (deviceId: string, deviceName: string) => {
    setConnecting(true);
    setError(null);
    try {
      await bluetoothService.connect(deviceId);
      setConnectedDeviceId(deviceId);
      setConnectedDeviceName(deviceName);
    } catch (e: any) {
      setError(e.message || 'Connection failed');
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    if (!connectedDeviceId) return;
    try {
      await bluetoothService.disconnect(connectedDeviceId);
    } catch (e: any) {
      console.error('Disconnect error:', e);
    }
    setConnectedDeviceId(null);
    setConnectedDeviceName(null);
  }, [connectedDeviceId]);

  const sendSequence = useCallback(async (payload: RobotPayload) => {
    if (!connectedDeviceId) {
      setError('No robot connected');
      return false;
    }
    setSending(true);
    setError(null);
    try {
      await bluetoothService.sendSequence(connectedDeviceId, payload);
      setSending(false);
      return true;
    } catch (e: any) {
      setError(e.message || 'Failed to send sequence');
      setSending(false);
      return false;
    }
  }, [connectedDeviceId]);

  return {
    devices, connectedDeviceId, connectedDeviceName,
    scanning, connecting, sending, error,
    initialize, scan, connect, disconnect, sendSequence,
  };
}
