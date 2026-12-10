import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface CompanyContextType {
  selectedCompanyId: string | null;
  setSelectedCompanyId: (companyId: string) => void;
  refreshKey: number; 
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

export function CompanyProvider({ children }: { children: React.ReactNode }) {
  const [selectedCompanyId, setSelectedCompanyIdState] = useState<string | null>(() => {
    return localStorage.getItem('selected_company_id');
  });

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        if (user.role === 'employer' && user.company_id) {
          setSelectedCompanyIdState(user.company_id);
          localStorage.setItem('selected_company_id', user.company_id);
        }
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
  }, []);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'selected_company_id' && e.newValue) {
        setSelectedCompanyIdState(e.newValue);
        setRefreshKey(prev => prev + 1); 
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const setSelectedCompanyId = useCallback((companyId: string) => {
    localStorage.setItem('selected_company_id', companyId);
    setSelectedCompanyIdState(companyId);
    setRefreshKey(prev => prev + 1); 
  }, []);

  return (
    <CompanyContext.Provider value={{ selectedCompanyId, setSelectedCompanyId, refreshKey }}>
      {children}
    </CompanyContext.Provider>
  );
}

export function useCompany() {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error('useCompany must be used within CompanyProvider');
  }
  return context;
}
