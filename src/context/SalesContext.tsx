"use client";

import { createContext, useContext, ReactNode } from "react";

import {
  CurrencyType,
  Person,
  PaymentType,
  Products,
  UnitInstitution,
} from "@/utils/interfaces";

interface SalesContextProps {
  person: Person;
  products: Products[];
  paymentTypes: PaymentType[];
  unitInstitutions: UnitInstitution[];
  currencyTypes: CurrencyType[];
}

interface SalesProviderProps extends SalesContextProps {
  children: ReactNode;
}

const SalesContext = createContext<SalesContextProps | undefined>(undefined);

SalesContext.displayName = "SalesContext";

export function SalesProvider({
  person,
  products,
  paymentTypes,
  unitInstitutions,
  currencyTypes,
  children,
}: SalesProviderProps) {
  return (
    <SalesContext.Provider
      value={{
        person,
        products,
        paymentTypes,
        unitInstitutions,
        currencyTypes,
      }}
    >
      {children}
    </SalesContext.Provider>
  );
}

export const useSales = () => {
  const context = useContext(SalesContext);

  if (!context) {
    throw new Error("useSales debe usarse dentro de un SalesProvider");
  }

  return context;
};
