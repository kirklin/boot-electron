import React, { createContext, useCallback, useMemo, useState } from "react";

export interface PageHeaderData {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export interface PageHeaderContextValue {
  headerData: PageHeaderData;
  setHeaderData: (data: PageHeaderData) => void;
  clearHeaderData: () => void;
}

const AppHeaderContext = createContext<PageHeaderContextValue | null>(null);

export interface PageHeaderProviderProps {
  children: React.ReactNode;
}

export function PageHeaderProvider({ children }: PageHeaderProviderProps) {
  const [headerData, setHeaderDataState] = useState<PageHeaderData>({});

  const setHeaderData = useCallback((data: PageHeaderData) => {
    setHeaderDataState(data);
  }, []);

  const clearHeaderData = useCallback(() => {
    setHeaderDataState({});
  }, []);

  const value = useMemo(() => ({
    headerData,
    setHeaderData,
    clearHeaderData,
  }), [headerData, setHeaderData, clearHeaderData]);

  return (
    <AppHeaderContext value={value}>
      {children}
    </AppHeaderContext>
  );
}

export function usePageHeader() {
  const context = React.use(AppHeaderContext);
  if (!context) {
    throw new Error("usePageHeader must be used within a PageHeaderProvider");
  }
  return context;
}
