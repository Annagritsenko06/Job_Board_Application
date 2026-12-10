import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { useRealtime } from './RealtimeContext';

interface UnreadContextType {
  unreadCount: number;
  setUnreadCount: (count: number) => void;
  refreshUnreadCount: () => void;
}

const UnreadContext = createContext<UnreadContextType | undefined>(undefined);

export function UnreadProvider({ children }: { children: ReactNode }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const { user } = useAuth();
  const { socket } = useRealtime();

  const refreshUnreadCount = useCallback(async () => {
    try {
      const { api } = await import('../lib/api');
      const data = await api.get<{ count: number }>('/messages/unread/count');
      setUnreadCount(data.count ?? 0);
    } catch (error) {
      console.error('Failed to refresh unread count:', error);
    }
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message: { receiver_id: string }) => {
      if (message.receiver_id === user?.id) void refreshUnreadCount();
    };

    socket.on('message:new', handleNewMessage);
    socket.on('connect', refreshUnreadCount);
    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('connect', refreshUnreadCount);
    };
  }, [socket, user?.id, refreshUnreadCount]);

  return (
    <UnreadContext.Provider value={{ unreadCount, setUnreadCount, refreshUnreadCount }}>
      {children}
    </UnreadContext.Provider>
  );
}

export function useUnread() {
  const context = useContext(UnreadContext);
  if (context === undefined) {
    throw new Error('useUnread must be used within an UnreadProvider');
  }
  return context;
}
