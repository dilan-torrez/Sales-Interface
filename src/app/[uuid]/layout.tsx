import { ReactNode } from "react";

import {
  getCurrencyTypes,
  getPaymentTypes,
  getPersonDetails,
  getProducts,
  getUnitInstitutions,
} from "@/api";
import { AlertServer, BreadcrumbsState } from "@/components";
import { Options } from "@/components/sales/options";
import { SalesProvider } from "@/context";

interface ProfileLayoutProps {
  children: ReactNode;
  params: Promise<{ uuid: string }>;
}

export default async function Layout({ children, params }: ProfileLayoutProps) {
  const { uuid } = await params;

  const [personResult, productsResult, paymentTypesResult, unitsResult, currenciesResult] =
    await Promise.all([
      getPersonDetails(uuid),
      getProducts(),
      getPaymentTypes(),
      getUnitInstitutions(),
      getCurrencyTypes(),
    ]);

  if (personResult.error) {
    return (
      <AlertServer
        color="warning"
        description={personResult.message || "No se pudo obtener la persona"}
      />
    );
  }

  const catalogError = [
    productsResult,
    paymentTypesResult,
    unitsResult,
    currenciesResult,
  ].find((result) => result.error);

  if (catalogError) {
    return (
      <AlertServer
        color="danger"
        description={
          catalogError.message || "No se pudieron obtener los catálogos de ventas"
        }
      />
    );
  }

  const paymentTypes = (paymentTypesResult.data ?? []).filter(
    (paymentType: any) =>
      paymentType.isActive !== false &&
      paymentType.shortname !== "BANK_TRANSFER",
  );

  const currencyTypes = (currenciesResult.data ?? []).filter(
    (currencyType: any) => currencyType.isActive !== false,
  );

  return (
    <div className="ml-2 mr-2 my-2">
      <SalesProvider
        currencyTypes={currencyTypes}
        paymentTypes={paymentTypes}
        person={personResult.data}
        products={productsResult.data ?? []}
        unitInstitutions={unitsResult.data ?? []}
      >
        <div className="flex justify-between items-center pb-2 w-full">
          <div>
            <BreadcrumbsState />
          </div>
          <Options />
        </div>
        <section className="flex justify-center md:flex-row flex-wrap gap-1 h-[calc(100vh-135px)]">
          {children}
        </section>
      </SalesProvider>
    </div>
  );
}
