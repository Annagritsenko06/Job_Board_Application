import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Socket, io } from 'socket.io-client';
import { useAuth } from './AuthContext';

interface RealtimeContextType {
  socket: Socket | null;
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setSocket(null);
      return;
    }

    const connection = io({
      withCredentials: true,
      reconnection: true,
    });
    connection.on('connect_error', (error) => {
      console.error('Realtime connection failed:', error.message);
    });
    setSocket(connection);

    return () => {
      connection.disconnect();
      setSocket(null);
    };
  }, [isAuthenticated]);

  return (
    <RealtimeContext.Provider value={{ socket }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error('useRealtime must be used within RealtimeProvider');
  }
  return context;
}
