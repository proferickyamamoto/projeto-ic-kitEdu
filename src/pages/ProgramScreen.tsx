import { useState, useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useBluetooth } from '@/hooks/use-bluetooth';
import { CommandType, GradeLevel, LoopBlock, RobotPayload, COMMAND_ICONS } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import RobotAnimation from '@/components/RobotAnimation';
import {
  DndContext, closestCenter, PointerSensor, TouchSensor,
  useSensor, useSensors, DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext, useSortable, rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const MAX_SLOTS = 10;
const COLS = 5;

type SlotItem = { type: 'command'; command: CommandType } | { type: 'loop'; loop: LoopBlock };
type SlotWithId = { id: string; item: SlotItem | null };

let slotIdCounter = 0;
const nextId = () => `slot-${++slotIdCounter}`;

const commandShapes: Record<CommandType, { bg: string; shape: string }> = {
  FWD: { bg: 'bg-robot-green', shape: 'rounded-md rotate-45' },
  BACK: { bg: 'bg-robot-red', shape: 'rounded-md rotate-45' },
  LEFT: { bg: 'bg-robot-orange', shape: 'rounded-md rotate-45' },
  RIGHT: { bg: 'bg-robot-blue', shape: 'rounded-md rotate-45' },
};

/* ---- Reusable block icons ---- */
const CommandBlock = ({ cmd, size = 'lg' }: { cmd: CommandType; size?: 'lg' | 'sm' }) => {
  const s = size === 'lg' ? 'h-10 w-10' : 'h-7 w-7';
  const iconSize = size === 'lg' ? 'text-lg' : 'text-sm';
  return (
    <div className={`${s} ${commandShapes[cmd].bg} ${commandShapes[cmd].shape} flex items-center justify-center shadow-md`}>
      <span className={`${iconSize} font-bold text-primary-foreground -rotate-45`}>{COMMAND_ICONS[cmd]}</span>
    </div>
  );
};

const LoopBlockIcon = ({ size = 'lg' }: { size?: 'lg' | 'sm' }) => {
  const s = size === 'lg' ? 'h-10 w-10' : 'h-7 w-7';
  const iconSize = size === 'lg' ? 'text-lg' : 'text-sm';
  return (
    <div className={`${s} bg-robot-purple rounded-md rotate-45 flex items-center justify-center shadow-md`}>
      <span className={`${iconSize} font-bold text-primary-foreground -rotate-45`}>🔁</span>
    </div>
  );
};

/* ---- Sortable slot ---- */
const SortableSlot = ({ slot, onRemove }: { slot: SlotWithId; onRemove: () => void }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: slot.id, disabled: !slot.item });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    background: 'hsl(var(--board-slot))',
    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)',
  };

  return (
    <button
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => slot.item && onRemove()}
      className="relative flex h-14 w-14 items-center justify-center rounded-2xl transition-all active:scale-95 touch-none"
    >
      {slot.item ? (
        slot.item.type === 'command' ? <CommandBlock cmd={slot.item.command} /> : <LoopBlockIcon />
      ) : (
        <div className="h-3 w-3 rounded-full" style={{ background: 'hsl(var(--board-dot))' }} />
      )}
    </button>
  );
};

/* ---- Main screen ---- */
const ProgramScreen = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { gradeLevel, studentName, connectionEnabled } = (location.state || {}) as {
    deviceId?: string; deviceName?: string; gradeLevel?: GradeLevel; studentName?: string; connectionEnabled?: boolean;
  };

  const {
    devices, connectedDeviceId, connectedDeviceName,
    scanning, connecting, sending, error: btError,
    scan, connect, disconnect, sendSequence,
  } = useBluetooth();

  const makeEmptySlots = (): SlotWithId[] => Array.from({ length: MAX_SLOTS }, () => ({ id: nextId(), item: null }));

  const [slots, setSlots] = useState<SlotWithId[]>(makeEmptySlots);
  const [showPreview, setShowPreview] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showBluetooth, setShowBluetooth] = useState(false);
  const [showLoopConfig, setShowLoopConfig] = useState(false);
  const [loopCommands, setLoopCommands] = useState<CommandType[]>([]);
  const [loopRepeat, setLoopRepeat] = useState(2);

  const isFundamental2 = gradeLevel === 'fundamental2';
  const filledCount = slots.filter(s => s.item).length;
  const isConnected = !!connectedDeviceId;

  /* DnD sensors */
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
  );

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setSlots(prev => {
      const oldIdx = prev.findIndex(s => s.id === active.id);
      const newIdx = prev.findIndex(s => s.id === over.id);
      if (oldIdx === -1 || newIdx === -1) return prev;
      const next = [...prev];
      // Swap items (not ids) to preserve slot positions
      const temp = next[oldIdx].item;
      next[oldIdx] = { ...next[oldIdx], item: next[newIdx].item };
      next[newIdx] = { ...next[newIdx], item: temp };
      return next;
    });
  }, []);

  const addCommand = useCallback((cmd: CommandType) => {
    setSlots(prev => {
      const idx = prev.findIndex(s => s.item === null);
      if (idx === -1) return prev;
      const next = [...prev];
      next[idx] = { ...next[idx], item: { type: 'command', command: cmd } };
      return next;
    });
  }, []);

  const removeSlot = useCallback((idx: number) => {
    setSlots(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], item: null };
      // Compact: move filled items to front
      const items = next.map(s => s.item).filter(Boolean);
      return next.map((s, i) => ({ ...s, item: items[i] || null }));
    });
  }, []);

  const resetAll = useCallback(() => {
    setSlots(makeEmptySlots());
    setLoopCommands([]);
    setLoopRepeat(2);
  }, []);

  const insertLoop = useCallback(() => {
    if (loopCommands.length === 0) return;
    const loop: LoopBlock = { commands: [...loopCommands], repeat: loopRepeat };
    setSlots(prev => {
      const idx = prev.findIndex(s => s.item === null);
      if (idx === -1) return prev;
      const next = [...prev];
      next[idx] = { ...next[idx], item: { type: 'loop', loop } };
      return next;
    });
    setLoopCommands([]);
    setLoopRepeat(2);
    setShowLoopConfig(false);
  }, [loopCommands, loopRepeat]);

  const buildPayload = (): RobotPayload => {
    const commands: CommandType[] = [];
    let loopPayload: RobotPayload['loop'] = undefined;
    slots.forEach((slot, i) => {
      if (!slot.item) return;
      if (slot.item.type === 'command') {
        commands.push(slot.item.command);
      } else if (slot.item.type === 'loop') {
        loopPayload = { commands: slot.item.loop.commands, repeat: slot.item.loop.repeat, position: i };
        for (let r = 0; r < slot.item.loop.repeat; r++) commands.push(...slot.item.loop.commands);
      }
    });
    return { commands, loop: loopPayload };
  };

  const expandedSteps = useMemo((): { icon: string; label: string; command: CommandType }[] => {
    const steps: { icon: string; label: string; command: CommandType }[] = [];
    slots.forEach(slot => {
      if (!slot.item) return;
      if (slot.item.type === 'command') {
        steps.push({ icon: COMMAND_ICONS[slot.item.command], label: slot.item.command, command: slot.item.command });
      } else {
        for (let r = 0; r < slot.item.loop.repeat; r++) {
          slot.item.loop.commands.forEach(c => steps.push({ icon: COMMAND_ICONS[c], label: `${c} (loop)`, command: c }));
        }
      }
    });
    return steps;
  }, [slots]);

  const handleSend = async () => {
    setShowConfirm(false);
    if (!isConnected) { setShowBluetooth(true); return; }
    const payload = buildPayload();
    const ok = await sendSequence(payload);
    if (ok) toast({ title: '✅ Sent!', description: 'Your robot received the sequence.' });
    else toast({ title: '❌ Error', description: 'Could not send. Check connection.', variant: 'destructive' });
  };

  const handleConnectAndSend = async (deviceId: string, name: string) => {
    await connect(deviceId, name);
    setShowBluetooth(false);
    const payload = buildPayload();
    const ok = await sendSequence(payload);
    if (ok) toast({ title: '✅ Sent!', description: 'Your robot received the sequence.' });
    else toast({ title: '❌ Error', description: 'Could not send. Check connection.', variant: 'destructive' });
  };

  const isEmpty = filledCount === 0;
  const row1 = slots.slice(0, COLS);
  const row2 = slots.slice(COLS, MAX_SLOTS);

  return (
    <div className="flex min-h-screen flex-col" style={{ background: 'hsl(var(--board-bg))' }}>
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-3" style={{ background: 'hsl(var(--board-border) / 0.3)' }}>
        <Button variant="ghost" onClick={() => { disconnect(); navigate('/student/select'); }} className="text-sm text-foreground">← Back</Button>
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${isConnected ? 'bg-robot-green animate-pulse-glow' : 'bg-destructive'}`} />
          <span className="text-sm font-medium text-foreground">{isConnected ? connectedDeviceName : 'Not connected'}</span>
        </div>
        <span className="text-xs font-semibold text-foreground/70">{studentName}</span>
      </div>

      <div className="flex-1 overflow-auto p-4">
        <div className="mx-auto max-w-md">
          {/* === MAIN BOARD === */}
          <div className="rounded-3xl border-4 p-5 shadow-xl" style={{
            borderColor: 'hsl(var(--board-border))',
            background: 'hsl(var(--board-bg))',
          }}>
            <h3 className="mb-3 text-center text-sm font-bold text-foreground/60 uppercase tracking-wider">Sequence</h3>

            {/* Drag-and-drop sequence grid */}
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={slots.map(s => s.id)} strategy={rectSortingStrategy}>
                {/* Row 1 */}
                <div className="mb-2 flex justify-center gap-3">
                  {row1.map((slot, i) => (
                    <SortableSlot key={slot.id} slot={slot} onRemove={() => removeSlot(i)} />
                  ))}
                </div>

                {/* Connector between rows */}
                <div className="mx-auto mb-2 flex w-3/4 items-center justify-center">
                  <div className="h-4 w-0.5 rounded-full" style={{ background: 'hsl(var(--board-dot) / 0.3)' }} />
                </div>

                {/* Row 2 */}
                <div className="mb-5 flex justify-center gap-3">
                  {row2.map((slot, i) => (
                    <SortableSlot key={slot.id} slot={slot} onRemove={() => removeSlot(i + COLS)} />
                  ))}
                </div>
              </SortableContext>
            </DndContext>

            {/* Connector line */}
            <div className="mx-auto mb-5 h-0.5 w-3/4 rounded-full" style={{ background: 'hsl(var(--board-dot) / 0.3)' }} />

            {/* Command buttons */}
            <div className={`mb-4 grid ${isFundamental2 ? 'grid-cols-5' : 'grid-cols-4'} gap-3`}>
              {(['FWD', 'BACK', 'LEFT', 'RIGHT'] as CommandType[]).map(cmd => (
                <button
                  key={cmd}
                  onClick={() => addCommand(cmd)}
                  disabled={filledCount >= MAX_SLOTS}
                  className="flex h-16 flex-col items-center justify-center rounded-2xl transition-all active:scale-95 disabled:opacity-30"
                  style={{ background: 'hsl(var(--board-slot))', boxShadow: '0 3px 6px rgba(0,0,0,0.1)' }}
                >
                  <CommandBlock cmd={cmd} />
                </button>
              ))}
              {isFundamental2 && (
                <button
                  onClick={() => setShowLoopConfig(true)}
                  disabled={filledCount >= MAX_SLOTS}
                  className="flex h-16 flex-col items-center justify-center rounded-2xl transition-all active:scale-95 disabled:opacity-30"
                  style={{ background: 'hsl(var(--board-slot))', boxShadow: '0 3px 6px rgba(0,0,0,0.1)' }}
                >
                  <LoopBlockIcon />
                </button>
              )}
            </div>

            {/* Labels */}
            <div className={`mb-2 grid ${isFundamental2 ? 'grid-cols-5' : 'grid-cols-4'} gap-3`}>
              {(['Forward', 'Back', 'Left', 'Right']).map(label => (
                <span key={label} className="text-center text-xs font-semibold text-foreground/50">{label}</span>
              ))}
              {isFundamental2 && <span className="text-center text-xs font-semibold text-foreground/50">Loop</span>}
            </div>

            {!isFundamental2 && (
              <p className="mt-2 text-center text-xs text-foreground/40">🔒 Loop available for Fundamental 2</p>
            )}
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-4 py-3" style={{ background: 'hsl(var(--board-border) / 0.2)' }}>
        <div className="mx-auto flex max-w-md gap-3">
          <Button variant="outline" onClick={resetAll} className="flex-1 rounded-xl border-foreground/20 text-foreground/70">🗑 Reset</Button>
          <Button variant="outline" onClick={() => setShowPreview(true)} disabled={isEmpty} className="flex-1 rounded-xl border-foreground/20 text-foreground/70">👁 Preview</Button>
          {connectionEnabled ? (
            <Button
              onClick={() => !isConnected ? setShowBluetooth(true) : setShowConfirm(true)}
              disabled={isEmpty || sending}
              className="flex-1 rounded-xl bg-robot-green text-primary-foreground hover:bg-robot-green/90"
            >
              {sending ? '📡...' : isConnected ? '📤 Send' : '📡 Connect'}
            </Button>
          ) : (
            <Button disabled className="flex-1 rounded-xl opacity-40">🔒 Locked</Button>
          )}
        </div>
      </div>

      {/* Loop Config Dialog */}
      <Dialog open={showLoopConfig} onOpenChange={setShowLoopConfig}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>🔁 Configure Loop</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-2">
              {loopCommands.map((c, i) => (
                <button key={i} onClick={() => setLoopCommands(prev => prev.filter((_, j) => j !== i))}
                  className="flex h-12 w-12 items-center justify-center rounded-xl" style={{ background: 'hsl(var(--board-slot))' }}>
                  <CommandBlock cmd={c} size="sm" />
                </button>
              ))}
              {loopCommands.length < 3 && (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl" style={{ background: 'hsl(var(--board-slot))' }}>
                  <div className="h-2.5 w-2.5 rounded-full" style={{ background: 'hsl(var(--board-dot))' }} />
                </div>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {(['FWD', 'BACK', 'LEFT', 'RIGHT'] as CommandType[]).map(cmd => (
                <button
                  key={cmd}
                  onClick={() => loopCommands.length < 3 && setLoopCommands(prev => [...prev, cmd])}
                  disabled={loopCommands.length >= 3}
                  className="flex h-12 items-center justify-center rounded-xl transition-all active:scale-95 disabled:opacity-30"
                  style={{ background: 'hsl(var(--board-slot))' }}
                >
                  <CommandBlock cmd={cmd} size="sm" />
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground/70">Repeat:</span>
              <div className="flex items-center gap-3">
                <button onClick={() => setLoopRepeat(r => Math.max(2, r - 1))} className="flex h-9 w-9 items-center justify-center rounded-full text-lg font-bold text-foreground/60 transition-all active:scale-90" style={{ background: 'hsl(var(--board-slot))' }}>−</button>
                <span className="w-6 text-center text-xl font-bold text-foreground">{loopRepeat}</span>
                <button onClick={() => setLoopRepeat(r => Math.min(5, r + 1))} className="flex h-9 w-9 items-center justify-center rounded-full text-lg font-bold text-foreground/60 transition-all active:scale-90" style={{ background: 'hsl(var(--board-slot))' }}>+</button>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => { setLoopCommands([]); setShowLoopConfig(false); }} className="rounded-xl text-foreground/50">Cancel</Button>
            <Button onClick={insertLoop} disabled={loopCommands.length === 0} className="rounded-xl bg-robot-purple text-primary-foreground hover:bg-robot-purple/90">
              Insert Loop
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bluetooth Dialog */}
      <Dialog open={showBluetooth} onOpenChange={setShowBluetooth}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>📡 Connect to Robot</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Button onClick={scan} disabled={scanning} className="h-12 w-full rounded-xl bg-accent text-accent-foreground hover:bg-accent/90">
              {scanning ? '🔍 Scanning...' : '🔍 Scan for Robots'}
            </Button>
            {btError && <div className="rounded-xl bg-destructive/10 p-3 text-center text-sm text-destructive">{btError}</div>}
            {devices.map(d => (
              <button key={d.device.deviceId} onClick={() => handleConnectAndSend(d.device.deviceId, d.device.name || 'Robot')} disabled={connecting}
                className="flex w-full items-center justify-between rounded-xl border-2 border-border bg-card p-3 transition-colors hover:bg-muted disabled:opacity-50">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🤖</span>
                  <span className="font-semibold text-foreground">{d.device.name || 'Unknown'}</span>
                </div>
                <span className="text-sm font-bold text-primary">{connecting ? 'Connecting...' : 'Connect'}</span>
              </button>
            ))}
            {devices.length === 0 && !scanning && <p className="py-4 text-center text-sm text-muted-foreground">Tap "Scan" to find nearby robots</p>}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setShowBluetooth(false)} className="rounded-xl">Cancel</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Modal with Robot Animation */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="rounded-2xl max-w-sm">
          <DialogHeader><DialogTitle>🎬 Sequence Preview</DialogTitle></DialogHeader>
          <div className="py-2">
            {/* Animated robot */}
            <RobotAnimation steps={expandedSteps} />

            {/* Step list */}
            <div className="mt-4 flex flex-wrap gap-2 justify-center">
              {expandedSteps.map((step, i) => (
                <div key={i} className="flex flex-col items-center gap-0.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ background: 'hsl(var(--board-slot))' }}>
                    <CommandBlock cmd={step.command} size="sm" />
                  </div>
                  <span className="text-[10px] font-semibold text-muted-foreground">{i + 1}</span>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setShowPreview(false)} className="rounded-xl">Back to Edit</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send Confirm */}
      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Send to Robot?</DialogTitle></DialogHeader>
          <p className="text-center text-muted-foreground">Your robot will execute {expandedSteps.length} steps.</p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowConfirm(false)} className="rounded-xl">Cancel</Button>
            <Button onClick={handleSend} className="rounded-xl bg-robot-green text-primary-foreground">🚀 Send!</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProgramScreen;
