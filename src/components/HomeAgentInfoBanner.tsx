import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useAgentProfile } from '@/hooks/useAgentProfile';
import { supabase } from '@/integrations/supabase/client';
import { useBannerCache } from '@/hooks/useBannerCache';
import { 
  Clock, 
  Calendar, 
  AlertCircle, 
  Bell, 
  TrendingUp, 
  Users, 
  ChevronRight,
  Sparkles,
  Timer,
  CalendarCheck,
  Shield,
  Sword,
  Target,
  Zap,
  Crown,
  Building2,
  Play
} from 'lucide-react';
import { format, differenceInDays, differenceInHours, differenceInMinutes, differenceInSeconds, isToday, isTomorrow, parseISO, setHours, setMinutes } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface AgentInfoItem {
  id: string;
  type: 'shift' | 'bh' | 'announcement' | 'leave' | 'event' | 'countdown';
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  accentColor: string;
  priority: number;
  shiftDateTime?: Date; // For countdown calculation
}

interface CachedBannerData {
  items: Omit<AgentInfoItem, 'icon'>[];
  nextShiftDateTime?: number; // timestamp
}

export function HomeAgentInfoBanner() {
  const { user } = useAuth();
  const { agent } = useAgentProfile();
  const [infoItems, setInfoItems] = useState<AgentInfoItem[]>([]);
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [nextShiftDate, setNextShiftDate] = useState<Date | null>(null);
  
  // Cache for 30 seconds to reduce repeated queries
  const cacheKey = `banner-${agent?.id || 'none'}`;
  const { getCachedData, setCachedData, isCacheValid, getCacheAge } = useBannerCache<CachedBannerData>(cacheKey);
  const lastFetchRef = useRef<number>(0);

  // Countdown timer effect
  useEffect(() => {
    if (!nextShiftDate) return;

    const updateCountdown = () => {
      const now = new Date();
      if (nextShiftDate <= now) {
        setCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const totalSeconds = Math.floor((nextShiftDate.getTime() - now.getTime()) / 1000);
      const days = Math.floor(totalSeconds / (24 * 60 * 60));
      const hours = Math.floor((totalSeconds % (24 * 60 * 60)) / (60 * 60));
      const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
      const seconds = totalSeconds % 60;

      setCountdown({ days, hours, minutes, seconds });
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [nextShiftDate]);

  // Helper to add icon to cached item
  const addIconToItem = useCallback((item: Omit<AgentInfoItem, 'icon'>): AgentInfoItem => {
    const iconMap: Record<string, React.ReactNode> = {
      'countdown': <Play className="h-4 w-4" />,
      'shift': <CalendarCheck className="h-4 w-4" />,
      'bh': <TrendingUp className="h-4 w-4" />,
      'event': <Bell className="h-4 w-4" />,
      'leave': <Timer className="h-4 w-4" />,
      'announcement': <AlertCircle className="h-4 w-4" />,
    };
    return { ...item, icon: iconMap[item.type] || <Shield className="h-4 w-4" /> };
  }, []);

  const fetchAgentInfo = useCallback(async (forceRefresh = false) => {
    if (!agent?.id) return;
    
    // Check cache first (unless force refresh)
    if (!forceRefresh && isCacheValid()) {
      const cached = getCachedData();
      if (cached) {
        const itemsWithIcons = cached.items.map(addIconToItem);
        setInfoItems(itemsWithIcons);
        if (cached.nextShiftDateTime) {
          setNextShiftDate(new Date(cached.nextShiftDateTime));
        }
        return;
      }
    }

    const items: Omit<AgentInfoItem, 'icon'>[] = [];
    const today = format(new Date(), 'yyyy-MM-dd');
    let nextShiftDateTime: number | undefined;

    try {
      // 1. Next Shift with countdown
      const { data: shifts } = await supabase
        .from('agent_shifts')
        .select('shift_date, start_time, end_time, shift_type')
        .eq('agent_id', agent.id)
        .gte('shift_date', today)
        .order('shift_date', { ascending: true })
        .limit(1);

      if (shifts?.[0]) {
        const shiftDate = parseISO(shifts[0].shift_date);
        const startTime = shifts[0].start_time?.slice(0, 5) || '07:00';
        const [startHour, startMinute] = startTime.split(':').map(Number);
        
        // Create full datetime for countdown
        const shiftDateTime = setMinutes(setHours(shiftDate, startHour), startMinute);
        setNextShiftDate(shiftDateTime);
        nextShiftDateTime = shiftDateTime.getTime();

        const daysUntil = differenceInDays(shiftDate, new Date());
        let dateLabel = format(shiftDate, "EEEE, dd 'de' MMM", { locale: ptBR });
        
        if (isToday(shiftDate)) {
          dateLabel = 'HOJE';
        } else if (isTomorrow(shiftDate)) {
          dateLabel = 'AMANHÃ';
        }

        // Add countdown item as highest priority
        items.push({
          id: 'countdown',
          type: 'countdown',
          title: `Contagem Regressiva`,
          subtitle: dateLabel,
          accentColor: isToday(shiftDate) ? 'text-red-400' : isTomorrow(shiftDate) ? 'text-amber-400' : 'text-emerald-400',
          priority: 110,
        });

        items.push({
          id: 'shift',
          type: 'shift',
          title: `Próximo Plantão: ${dateLabel}`,
          subtitle: `${startTime} - ${shifts[0].end_time?.slice(0, 5) || '19:00'}`,
          accentColor: isToday(shiftDate) ? 'text-red-400' : isTomorrow(shiftDate) ? 'text-amber-400' : 'text-primary',
          priority: isToday(shiftDate) ? 100 : isTomorrow(shiftDate) ? 90 : 50,
        });
      }

      // 2. BH Balance
      const { data: bhData } = await supabase
        .from('overtime_bank')
        .select('hours, operation_type')
        .eq('agent_id', agent.id);

      if (bhData) {
        const balance = bhData.reduce((acc, entry) => {
          return entry.operation_type === 'credit' ? acc + (entry.hours || 0) : acc - (entry.hours || 0);
        }, 0);

        items.push({
          id: 'bh',
          type: 'bh',
          title: `Banco de Horas: ${balance >= 0 ? '+' : ''}${balance.toFixed(0)}h`,
          subtitle: balance >= 0 ? 'Saldo positivo' : 'Saldo a compensar',
          accentColor: balance >= 0 ? 'text-emerald-400' : 'text-amber-400',
          priority: 40,
        });
      }

      // 3. Upcoming Events
      const { data: events } = await supabase
        .from('agent_events')
        .select('title, event_date, event_type')
        .eq('agent_id', agent.id)
        .gte('event_date', today)
        .order('event_date', { ascending: true })
        .limit(1);

      if (events?.[0]) {
        const eventDate = parseISO(events[0].event_date);
        const daysUntil = differenceInDays(eventDate, new Date());

        items.push({
          id: 'event',
          type: 'event',
          title: events[0].title,
          subtitle: daysUntil === 0 ? 'Hoje' : daysUntil === 1 ? 'Amanhã' : `Em ${daysUntil} dias`,
          accentColor: 'text-violet-400',
          priority: 60,
        });
      }

      // 4. Active Leaves
      const { data: leaves } = await supabase
        .from('agent_leaves')
        .select('leave_type, start_date, end_date, status')
        .eq('agent_id', agent.id)
        .eq('status', 'approved')
        .or(`start_date.lte.${today},end_date.gte.${today}`)
        .limit(1);

      if (leaves?.[0]) {
        const leaveTypes: Record<string, string> = {
          vacation: 'Férias',
          sick: 'Licença Médica',
          personal: 'Licença Pessoal',
          training: 'Treinamento',
        };

        items.push({
          id: 'leave',
          type: 'leave',
          title: leaveTypes[leaves[0].leave_type] || 'Afastamento',
          subtitle: `Até ${format(parseISO(leaves[0].end_date), "dd 'de' MMM", { locale: ptBR })}`,
          accentColor: 'text-cyan-400',
          priority: 80,
        });
      }

      // 5. Admin Announcements
      const { data: announcements } = await supabase
        .from('admin_announcements')
        .select('title, priority')
        .eq('is_active', true)
        .lte('starts_at', new Date().toISOString())
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
        .order('priority', { ascending: false })
        .limit(1);

      if (announcements?.[0]) {
        items.push({
          id: 'announcement',
          type: 'announcement',
          title: announcements[0].title,
          subtitle: 'Comunicado oficial',
          accentColor: announcements[0].priority === 'urgent' ? 'text-red-400' : 'text-amber-400',
          priority: announcements[0].priority === 'urgent' ? 95 : 70,
        });
      }

      // Sort by priority
      items.sort((a, b) => b.priority - a.priority);
      
      // Cache the data (without icons, they're added on read)
      setCachedData({ items, nextShiftDateTime });
      lastFetchRef.current = Date.now();
      
      // Add icons and set state
      const itemsWithIcons = items.map(addIconToItem);
      setInfoItems(itemsWithIcons);
    } catch (error) {
      console.error('Error fetching agent info:', error);
    }
  }, [agent?.id, isCacheValid, getCachedData, setCachedData, addIconToItem]);

  useEffect(() => {
    fetchAgentInfo();
    // Refresh every 5 minutes (cache handles short-term duplicates)
    const interval = setInterval(() => fetchAgentInfo(true), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchAgentInfo]);

  // Hide banner entirely for visitors (not logged in) — keeps home compact
  if (!user || !agent) {
    return null;
  }


  const items = infoItems.filter((i) => i.type !== 'countdown');
  if (items.length === 0) return null;

  const left = nextShiftDate
    ? [countdown.days && `${countdown.days}d`, `${countdown.hours}h`, `${String(countdown.minutes).padStart(2, '0')}min`].filter(Boolean).join(' ')
    : null;

  return (
    <dl className="ph-mine">
      {items.map((item) => (
        <div key={item.id}>
          <dt>{item.type === 'shift' && left ? `${item.subtitle}, faltam ${left}` : item.subtitle}</dt>
          <dd>{item.title}</dd>
        </div>
      ))}
    </dl>
  );
}
