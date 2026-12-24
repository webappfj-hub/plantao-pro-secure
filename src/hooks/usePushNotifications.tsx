import { tocar } from '@/lib/som';
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { areNativeNotificationsAllowed } from '@/lib/reminderSettings';

type SoundType = 'notification' | 'alert' | 'shift' | 'urgent' | 'success';

interface NotificationPayload {
  title: string;
  body: string;
  icon?: string;
  tag?: string;
  requireInteraction?: boolean;
  playSound?: boolean;
  soundType?: SoundType;
}

/** Som do aviso, no volume calibrado da mesa. */
const playTacticalSound = (type: SoundType = 'notification') => tocar(({ notification: 'aviso', alert: 'alerta', shift: 'tatico', urgent: 'urgente', success: 'sucesso' } as const)[type] ?? 'aviso');

// Legacy function for backward compatibility
const playNotificationSound = () => playTacticalSound('notification');

export function usePushNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSupported, setIsSupported] = useState(false);
  const [serviceWorker, setServiceWorker] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    // Check if notifications are supported
    const supported = 'Notification' in window && 'serviceWorker' in navigator;
    setIsSupported(supported);

    if (!supported) return;

    setPermission(Notification.permission);

    // IMPORTANT:
    // Service Worker registration is handled globally (src/main.tsx) to avoid
    // multiple registrations + reload loops that can cause auth refresh storms.
    // Here we only grab the existing registration when available.
    navigator.serviceWorker.getRegistration('/').then((reg) => {
      if (reg) setServiceWorker(reg);
    });

    navigator.serviceWorker.ready
      .then((reg) => setServiceWorker(reg))
      .catch(() => {
        // ignore
      });
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!isSupported) {
      toast.error('Seu navegador não suporta notificações');
      return false;
    }

    try {
      if (!areNativeNotificationsAllowed()) {
        toast.info('Modo "somente in-app" ativo — notificações do navegador estão desativadas nas configurações.');
        return false;
      }
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result === 'granted') {
        toast.success('Alertas ativados com sucesso!');
        return true;
      } else if (result === 'denied') {
        toast.error('Permissão de notificações negada');
        return false;
      } else {
        toast.info('Permissão de notificações pendente');
        return false;
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      toast.error('Erro ao solicitar permissão de notificações');
      return false;
    }
  }, [isSupported]);

  const showNotification = useCallback(async (payload: NotificationPayload): Promise<boolean> => {
    if (!isSupported) {
      console.warn('Notifications not supported');
      return false;
    }

    if (permission !== 'granted') {
      console.warn('Notification permission not granted');
      return false;
    }

    if (!areNativeNotificationsAllowed()) {
      // Usuário optou por manter tudo in-app — não emite nenhuma push.
      return false;
    }

    try {
      // Play tactical sound based on type
      if (payload.playSound !== false) {
        playTacticalSound(payload.soundType || 'notification');
      }

      // Use service worker notification if available (works even when tab is closed)
      if (serviceWorker) {
        await serviceWorker.showNotification(payload.title, {
          body: payload.body,
          icon: payload.icon || '/icon-192.png',
          badge: '/favicon.png',
          tag: payload.tag || 'default',
          requireInteraction: payload.requireInteraction ?? true,
        } as NotificationOptions);
      } else {
        // Fallback to regular notification
        new Notification(payload.title, {
          body: payload.body,
          icon: payload.icon || '/icon-192.png',
          tag: payload.tag || 'default',
          requireInteraction: payload.requireInteraction ?? true,
        });
      }
      return true;
    } catch (error) {
      console.error('Error showing notification:', error);
      return false;
    }
  }, [isSupported, permission, serviceWorker]);

  const scheduleNotification = useCallback((payload: NotificationPayload, delayMs: number) => {
    if (permission !== 'granted') {
      console.warn('Cannot schedule notification: permission not granted');
      return null;
    }

    const timeoutId = setTimeout(() => {
      showNotification(payload);
    }, delayMs);

    return timeoutId;
  }, [permission, showNotification]);

  return {
    permission,
    isSupported,
    isEnabled: permission === 'granted',
    requestPermission,
    showNotification,
    scheduleNotification,
    playNotificationSound,
    playTacticalSound,
  };
}