import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { areNativeNotificationsAllowed } from '@/lib/reminderSettings';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { AlertTriangle, Bell, BellOff, Calendar, Clock, Loader2, Play } from 'lucide-react';
import { 
  format, differenceInHours, differenceInMinutes, differenceInSeconds, 
  parseISO, subDays, isSameDay, addDays
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { ShiftRuler } from '@/components/landing/ShiftRuler';
import { TEAM_COLORS, type TeamKey } from '@/lib/teamColors';
import { getShiftBounds, isShiftActive } from '@/lib/shiftTime';

interface ProfessionalShiftTimerProps {
  agentId: string;
  compact?: boolean;
  team?: string | null;
}

interface Shift {
  id: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  status: string;
  notes: string | null;
  is_vacation: boolean;
}

export function ProfessionalShiftTimer({ agentId, compact = false, team: teamName }: ProfessionalShiftTimerProps) {
  const team = ((teamName ?? '').toUpperCase() in TEAM_COLORS ? teamName!.toUpperCase() : 'ALFA') as TeamKey;
  const [currentShift, setCurrentShift] = useState<Shift | null>(null);
  const [nextShift, setNextShift] = useState<Shift | null>(null);
  const [timeRemaining, setTimeRemaining] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [timeElapsed, setTimeElapsed] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [progress, setProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isOnDuty, setIsOnDuty] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [upcomingShifts, setUpcomingShifts] = useState<Shift[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const { isSupported: pushSupported, isEnabled: pushEnabled, requestPermission } = usePushNotifications();

  // Check if shift is coming soon (within 24 hours)
  const isShiftSoon = useCallback((shiftDate: string): boolean => {
    const today = new Date();
    const shiftDay = parseISO(shiftDate);
    return isSameDay(today, shiftDay) || isSameDay(addDays(today, 1), shiftDay);
  }, []);

  // Update current time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Load reminder settings
  useEffect(() => {
    const savedReminder = localStorage.getItem(`shift_reminder_enabled_${agentId}`);
    setReminderEnabled(savedReminder === 'true');
  }, [agentId]);

  useEffect(() => {
    fetchShiftData();
  }, [agentId]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (currentShift && isOnDuty) {
        if (!isShiftActive(currentShift)) {
          setIsOnDuty(false);
          toast.success('Plantão encerrado', {
            description: 'Bom descanso.',
            duration: 8000,
          });
          try {
            window.dispatchEvent(new CustomEvent('shift:ended', { detail: { agentId, shiftId: currentShift.id } }));
          } catch { /* ignore */ }
          fetchShiftData();
          return;
        }
        updateTimeRemaining(currentShift);
      }
      checkShiftReminder();
    }, 1000);
    return () => clearInterval(interval);
  }, [currentShift, isOnDuty, nextShift, reminderEnabled, agentId]);

  const checkShiftReminder = useCallback(() => {
    if (!reminderEnabled || !nextShift) return;
    
    const now = new Date();
    const shiftDate = parseISO(nextShift.shift_date);
    const [startHour, startMin] = nextShift.start_time.split(':').map(Number);
    const shiftStart = new Date(shiftDate);
    shiftStart.setHours(startHour, startMin, 0);
    
    const minutesUntilShift = differenceInMinutes(shiftStart, now);
    const shiftKey = `${nextShift.shift_date}_${nextShift.start_time}`;
    const shownReminder = localStorage.getItem(`shift_reminder_shown_${agentId}`);
    
    if (minutesUntilShift > 0 && minutesUntilShift <= 60 && shownReminder !== shiftKey) {
      const message = `Seu plantão começa em ${minutesUntilShift} minuto${minutesUntilShift > 1 ? 's' : ''}.`;
      
      toast.info(message, {
        duration: 10000,
        icon: <Bell className="h-5 w-5 text-primary" />,
      });
      
      if (pushEnabled && areNativeNotificationsAllowed() && Notification.permission === 'granted') {
        new Notification('Plantão próximo', {
          body: message,
          icon: '/icon-192.png',
          tag: 'shift-reminder',
        });
      }
      
      localStorage.setItem(`shift_reminder_shown_${agentId}`, shiftKey);
    }
  }, [reminderEnabled, nextShift, pushEnabled, agentId]);

  const toggleReminder = async () => {
    if (!reminderEnabled && pushSupported && !pushEnabled) {
      await requestPermission();
    }
    const newValue = !reminderEnabled;
    setReminderEnabled(newValue);
    localStorage.setItem(`shift_reminder_enabled_${agentId}`, String(newValue));
    
    if (newValue) {
      toast.success('Lembrete de plantão ativado.');
    } else {
      toast.info('Lembrete desativado.');
    }
  };

  const fetchShiftData = async () => {
    try {
      setIsLoading(true);
      const today = new Date().toISOString().split('T')[0];
      const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
      
      const { data: shifts, error } = await supabase
        .from('agent_shifts')
        .select('*')
        .eq('agent_id', agentId)
        .gte('shift_date', yesterday)
        .neq('status', 'vacation')
        .order('shift_date', { ascending: true })
        .limit(10);

      if (error) throw error;

      const shiftList = (shifts || []) as Shift[];

      if (shiftList.length > 0) {
        const yesterdayShift = shiftList.find(s => s.shift_date === yesterday);
        const todayShift = shiftList.find(s => s.shift_date === today);
        
        if (yesterdayShift) {
          const stillOnDuty = checkIfStillOnDuty(yesterdayShift);
          if (stillOnDuty) {
            setCurrentShift(yesterdayShift);
            setIsOnDuty(true);
            updateTimeRemaining(yesterdayShift);
            const futureShifts = shiftList.filter(s => s.shift_date > yesterday);
            setUpcomingShifts(futureShifts.slice(0, 5));
            if (futureShifts.length > 0) setNextShift(futureShifts[0]);
            return;
          }
        }
        
        if (todayShift) {
          setCurrentShift(todayShift);
          const onDuty = checkIfOnDuty(todayShift);
          setIsOnDuty(onDuty);
          if (onDuty) updateTimeRemaining(todayShift);
          
          const futureShifts = shiftList.filter(s => s.shift_date > today);
          setUpcomingShifts(futureShifts.slice(0, 5));
          if (futureShifts.length > 0) setNextShift(futureShifts[0]);
        } else {
          const futureShifts = shiftList.filter(s => s.shift_date >= today);
          setUpcomingShifts(futureShifts.slice(0, 5));
          if (futureShifts.length > 0) setNextShift(futureShifts[0]);
        }
      }
    } catch (error) {
      console.error('Error fetching shift data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkIfStillOnDuty = (shift: Shift): boolean => {
    return isShiftActive(shift);
  };

  const checkIfOnDuty = (shift: Shift): boolean => {
    return isShiftActive(shift);
  };

  const updateTimeRemaining = (shift: Shift) => {
    const now = new Date();
    const { start: shiftStart, end: shiftEnd } = getShiftBounds(shift);

    const hoursRemaining = Math.max(0, differenceInHours(shiftEnd, now));
    const minutesRemaining = Math.max(0, differenceInMinutes(shiftEnd, now) % 60);
    const secondsRemaining = Math.max(0, differenceInSeconds(shiftEnd, now) % 60);

    const hoursElapsed = Math.max(0, differenceInHours(now, shiftStart));
    const minutesElapsed = Math.max(0, differenceInMinutes(now, shiftStart) % 60);
    const secondsElapsed = Math.max(0, differenceInSeconds(now, shiftStart) % 60);

    const totalMinutes = Math.max(1, differenceInMinutes(shiftEnd, shiftStart));
    const elapsedMinutes = differenceInMinutes(now, shiftStart);
    const progressPercent = Math.min(100, Math.max(0, (elapsedMinutes / totalMinutes) * 100));

    setProgress(progressPercent);
    setTimeRemaining({ hours: hoursRemaining, minutes: minutesRemaining, seconds: secondsRemaining });
    setTimeElapsed({ hours: hoursElapsed, minutes: minutesElapsed, seconds: secondsElapsed });
  };

  const formatUnit = (value: number) => value.toString().padStart(2, '0');

  const getShiftEndDateTime = (shift: Shift) => {
    return getShiftBounds(shift).end;
  };

  if (isLoading) {
    return (
      <Card className="bg-gradient-to-br from-slate-800/90 to-slate-900/90 border-2 border-slate-700/60 shadow-xl">
        <CardContent className="flex items-center justify-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  // COMPACT VERSION - Para a linha de stats
  if (compact) {
    return (
      <Card className="card-night-amber bg-gradient-to-br from-[hsl(222,60%,4%)] via-[hsl(222,55%,6%)] to-[hsl(38,40%,8%)] border-2 border-primary/40 overflow-hidden transition-all duration-300 hover:border-primary/60">
        <CardContent className="p-3 md:p-4">
          <div className="flex items-center gap-3">
            <div className={`relative p-2.5 md:p-3 rounded-xl transition-all duration-300 ${
              isOnDuty 
                ? timeRemaining.hours < 2 
                  ? 'bg-amber-500/20 ring-2 ring-amber-500/40'
                  : 'bg-emerald-500/20 ring-2 ring-emerald-500/40' 
                : nextShift && isShiftSoon(nextShift.shift_date)
                  ? 'bg-amber-500/20 ring-2 ring-amber-500/40'
                  : 'bg-slate-700/50'
            }`}>
              {isOnDuty ? (
                <Play className={`h-5 w-5 md:h-6 md:w-6 ${timeRemaining.hours < 2 ? 'text-amber-400' : 'text-emerald-400'}`} />
              ) : nextShift && isShiftSoon(nextShift.shift_date) ? (
                <AlertTriangle className="h-5 w-5 md:h-6 md:w-6 text-amber-400" />
              ) : (
                <Clock className="h-5 w-5 md:h-6 md:w-6 text-slate-400" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] md:text-xs text-slate-400 uppercase tracking-wider font-bold">Plantão</p>
              {isOnDuty ? (
                <p className={`text-xl md:text-2xl font-black font-mono leading-tight ${
                  timeRemaining.hours < 2 ? 'text-amber-400' : 'text-emerald-400'
                }`}>
                  {formatUnit(timeRemaining.hours)}:{formatUnit(timeRemaining.minutes)}:{formatUnit(timeRemaining.seconds)}
                </p>
              ) : nextShift ? (
                <div className="flex items-center gap-1.5">
                  <Calendar className={`h-4 w-4 ${isShiftSoon(nextShift.shift_date) ? 'text-primary' : 'text-primary/70'}`} />
                  <p className={`text-base md:text-lg font-bold ${isShiftSoon(nextShift.shift_date) ? 'text-primary' : 'text-slate-200'}`}>
                    {format(parseISO(nextShift.shift_date), "dd/MM", { locale: ptBR })} • {nextShift.start_time}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-slate-500">Sem escalas</p>
              )}
            </div>
            {isOnDuty && (
              <div className={`text-right px-3 py-1.5 rounded-xl border ${
                timeRemaining.hours < 2 
                  ? 'bg-amber-500/15 border-amber-500/30'
                  : 'bg-emerald-500/15 border-emerald-500/30'
              }`}>
                <p className="text-[10px] text-slate-400 font-medium">Progresso</p>
                <p className={`text-lg font-black ${timeRemaining.hours < 2 ? 'text-amber-400' : 'text-emerald-400'}`}>{progress.toFixed(0)}%</p>
              </div>
            )}
          </div>
          {isOnDuty && (
            <div className="mt-3 h-2 bg-slate-700/60 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-[width] duration-300 rounded-full"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  const next = upcomingShifts.length ? upcomingShifts : nextShift ? [nextShift] : [];
  const dayOf = (shift: Shift) => format(parseISO(shift.shift_date), "EEEE, d 'de' MMMM", { locale: ptBR }).replace('-feira', '');
  const soon = next[0] && !isOnDuty ? getShiftBounds(next[0]).start.getTime() - currentTime.getTime() : 0;
  const bounds = currentShift && getShiftBounds(currentShift);

  return (
    <section className="dt" aria-label="Plantão">
      {isOnDuty && currentShift && bounds ? (
        <>
          <p className="dt-k">Você está de plantão desde {dayOf(currentShift)}, {currentShift.start_time.slice(0, 5)}</p>
          <p className="dt-big" role="timer" aria-live="off"><b>{timeRemaining.hours}</b>h<b>{formatUnit(timeRemaining.minutes)}</b>min<b>{formatUnit(timeRemaining.seconds)}</b>s<em>para a rendição</em></p>
          <ShiftRuler
            team={team} msToChange={bounds.end.getTime() - currentTime.getTime()}
            start={bounds.start.getHours() * 60 + bounds.start.getMinutes()} length={differenceInMinutes(bounds.end, bounds.start)}
          />
          <p className="dt-done">Cumpridas {timeElapsed.hours}h{formatUnit(timeElapsed.minutes)} de {Math.round(differenceInMinutes(bounds.end, bounds.start) / 60)}h, {progress.toFixed(0)}%.</p>
        </>
      ) : next[0] ? (
        <>
          <p className="dt-k">Seu próximo plantão</p>
          <p className="dt-date">{dayOf(next[0])}, às {next[0].start_time.slice(0, 5)}</p>
          <p className="dt-big" role="timer" aria-live="off">
            {soon >= 86_400_000 && <><b>{Math.floor(soon / 86_400_000)}</b>{soon < 172_800_000 ? 'dia' : 'dias'}</>}
            <b>{Math.max(0, Math.floor(soon / 3_600_000) % 24)}</b>h<b>{formatUnit(Math.max(0, Math.floor(soon / 60_000) % 60))}</b>min<em>para assumir</em>
          </p>
        </>
      ) : (
        <>
          <p className="dt-date">Nenhum plantão marcado</p>
          <p className="dt-k">Abra “Lista e edição” para montar a sua escala.</p>
        </>
      )}

      {next.length > 0 && (
        <ol className="dt-next" aria-label="Próximos plantões">
          {next.slice(isOnDuty ? 0 : 1, 5).map((shift) => <li key={shift.id}><span>{format(parseISO(shift.shift_date), 'EEE', { locale: ptBR })}</span><b>{format(parseISO(shift.shift_date), 'd')}</b><span>{format(parseISO(shift.shift_date), 'MMM', { locale: ptBR })}</span></li>)}
        </ol>
      )}
      {next[0] && (
        <label className="dt-bell">
          {reminderEnabled ? <Bell size={19} aria-hidden /> : <BellOff size={19} aria-hidden />}
          <span>Avisar 1 hora antes de assumir</span>
          <Switch checked={reminderEnabled} onCheckedChange={toggleReminder} />
        </label>
      )}
    </section>
  );
}
