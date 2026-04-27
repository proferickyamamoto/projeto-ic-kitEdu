import { BleClient, BleDevice, ScanResult } from '@capacitor-community/bluetooth-le';
import { Capacitor } from '@capacitor/core';
import { RobotPayload } from '@/types';

const ROBOT_SERVICE_UUID = '0000ffe0-0000-1000-8000-00805f9b34fb';
const ROBOT_CHAR_UUID = '0000ffe1-0000-1000-8000-00805f9b34fb';

export interface BluetoothService {
  initialize(): Promise<void>;
  scan(duration?: number): Promise<ScanResult[]>;
  connect(deviceId: string): Promise<void>;
  disconnect(deviceId: string): Promise<void>;
  sendSequence(deviceId: string, payload: RobotPayload): Promise<void>;
  isConnected(deviceId: string): Promise<boolean>;
}

class RealBluetoothService implements BluetoothService {
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;
    await BleClient.initialize({ androidNeverForLocation: true });
    this.initialized = true;
  }

  async scan(duration = 5000): Promise<ScanResult[]> {
    const devices: ScanResult[] = [];
    await BleClient.requestLEScan({}, (result) => {
      if (result.device.name) {
        const existing = devices.findIndex(d => d.device.deviceId === result.device.deviceId);
        if (existing === -1) devices.push(result);
      }
    });
    await new Promise(resolve => setTimeout(resolve, duration));
    await BleClient.stopLEScan();
    return devices;
  }

  async connect(deviceId: string): Promise<void> {
    await BleClient.connect(deviceId, () => {
      console.log('Device disconnected:', deviceId);
    });
  }

  async disconnect(deviceId: string): Promise<void> {
    await BleClient.disconnect(deviceId);
  }

  async sendSequence(deviceId: string, payload: RobotPayload): Promise<void> {
    const data = JSON.stringify(payload);
    const encoder = new TextEncoder();
    const encoded = encoder.encode(data);
    const dataView = new DataView(encoded.buffer);
    await BleClient.write(deviceId, ROBOT_SERVICE_UUID, ROBOT_CHAR_UUID, dataView);
  }

  async isConnected(_deviceId: string): Promise<boolean> {
    // BLE plugin doesn't have a direct isConnected check; 
    // we track state in the hook instead
    return true;
  }
}

// Fallback for browser/web preview where BLE isn't available
class MockBluetoothService implements BluetoothService {
  async initialize(): Promise<void> {
    console.log('[Mock BT] Initialized');
  }

  async scan(): Promise<ScanResult[]> {
    console.log('[Mock BT] Scanning...');
    await new Promise(r => setTimeout(r, 2000));
    return [
      { device: { deviceId: 'mock-robot-1', name: 'EduBot-001' } as BleDevice, rssi: -45, localName: 'EduBot-001' },
      { device: { deviceId: 'mock-robot-2', name: 'EduBot-002' } as BleDevice, rssi: -62, localName: 'EduBot-002' },
    ] as ScanResult[];
  }

  async connect(deviceId: string): Promise<void> {
    console.log('[Mock BT] Connected to', deviceId);
    await new Promise(r => setTimeout(r, 1000));
  }

  async disconnect(deviceId: string): Promise<void> {
    console.log('[Mock BT] Disconnected from', deviceId);
  }

  async sendSequence(_deviceId: string, payload: RobotPayload): Promise<void> {
    console.log('[Mock BT] Sending:', JSON.stringify(payload));
    await new Promise(r => setTimeout(r, 1500));
  }

  async isConnected(): Promise<boolean> {
    return true;
  }
}

// Use real BLE only inside the native Android/iOS app.
// In local browser/Vite, Capacitor can exist but Web Bluetooth LE scan is not fully supported,
// causing: navigator.bluetooth.requestLEScan is not a function.
// Therefore, local web runs use the mock service for development/testing.
const isNative = Capacitor.isNativePlatform();

export const bluetoothService: BluetoothService = isNative
  ? new RealBluetoothService()
  : new MockBluetoothService();
