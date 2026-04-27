// Movement commands
export type CommandType = 'FWD' | 'BACK' | 'LEFT' | 'RIGHT';

export interface Command {
  id: string;
  type: CommandType;
}

export interface LoopBlock {
  commands: CommandType[];
  repeat: number; // 2-5
}

export interface SequenceSlot {
  id: string;
  command?: CommandType;
  loop?: LoopBlock;
}

export type GradeLevel = 'fundamental1' | 'fundamental2';

export interface ClassRoom {
  id: string;
  name: string;
  gradeLevel: GradeLevel;
  connectionEnabled?: boolean;
}

export interface Student {
  id: string;
  name: string;
  classId: string;
}

export interface BluetoothDevice {
  deviceId: string;
  name: string;
  rssi?: number;
}

export interface RobotPayload {
  commands: CommandType[];
  loop?: {
    commands: CommandType[];
    repeat: number;
    position: number;
  };
}

export const COMMAND_LABELS: Record<CommandType, string> = {
  FWD: 'Forward',
  BACK: 'Backward',
  LEFT: 'Left',
  RIGHT: 'Right',
};

export const COMMAND_ICONS: Record<CommandType, string> = {
  FWD: '↑',
  BACK: '↓',
  LEFT: '←',
  RIGHT: '→',
};

export const COMMAND_COLORS: Record<CommandType, string> = {
  FWD: 'bg-robot-green',
  BACK: 'bg-robot-red',
  LEFT: 'bg-robot-orange',
  RIGHT: 'bg-robot-blue',
};
