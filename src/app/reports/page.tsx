"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Card, Input, toast } from "@heroui/react";

import { getProductSalesReport, getSalesWithCorrelatives } from "@/api";
import { ExcelIcon } from "@/components";
import { ProductSalesReport, SaleDetail } from "@/utils/interfaces";
import { usePermissions } from "@/utils/context/PermissionContext";

function csvCell(value: unknown) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function downloadCsv(filename: string, content: string) {
  const blob = new Blob(["\uFEFF" + content], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function Page() {
  const { can } = usePermissions();
  const [productReport, setProductReport] = useState<ProductSalesReport[]>([]);
  const [saleDetails, setSaleDetails] = useState<SaleDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const [productResult, detailResult] = await Promise.all([
        getProductSalesReport(),
        getSalesWithCorrelatives(),
      ]);

      if (productResult.error) {
        toast.danger(
          productResult.message || "No se pudo obtener el reporte por unidad",
        );
      }
      if (detailResult.error) {
        toast.danger(
          detailResult.message || "No se pudo obtener el detalle de ventas",
        );
      }

      setProductReport(productResult.data ?? []);
      setSaleDetails(detailResult.data ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const normalizedSearch = search.trim().toLowerCase();

  const visibleProductReport = useMemo(() => {
    if (!normalizedSearch) return productReport;

    return productReport.filter((row) =>
      [
        row.unit_institution_name,
        row.product_code,
        row.product_name,
        row.currency_shortname,
        row.gestion,
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [normalizedSearch, productReport]);

  const visibleSaleDetails = useMemo(() => {
    if (!normalizedSearch) return saleDetails;

    return saleDetails.filter((row) =>
      [
        row.sale_id,
        row.person_nup,
        row.person_identity_card,
        row.person_full_name,
        row.client_name,
        row.client_identity_card,
        row.product_code,
        row.product_name,
        row.unit_institution_name,
        row.voucher_code,
        row.state,
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [normalizedSearch, saleDetails]);

  const summary = useMemo(() => {
    const paidSales = productReport.reduce(
      (sum, row) => sum + Number(row.sales_count ?? 0),
      0,
    );
    const totalAmount = productReport.reduce(
      (sum, row) => sum + Number(row.total_amount ?? 0),
      0,
    );
    const vouchers = saleDetails.filter((row) => row.voucher_code).length;
    const pending = saleDetails.filter((row) => row.state === "PENDIENTE").length;

    return { paidSales, totalAmount, vouchers, pending };
  }, [productReport, saleDetails]);

  const exportSalesCsv = () => {
    if (!can("sales", "read")) {
      toast.danger("No tiene permiso para exportar reportes");
      return;
    }

    const headers = [
      "ID venta",
      "Estado",
      "Gestion",
      "NUP afiliado",
      "CI afiliado/relacionado",
      "Nombre afiliado/relacionado",
      "Pagador",
      "CI pagador",
      "Producto",
      "Unidad",
      "Codigo voucher",
      "Monto",
    ];

    const rows = visibleSaleDetails.map((row) => [
      row.sale_id,
      row.state,
      row.gestion,
      row.person_nup,
      row.person_identity_card,
      row.person_full_name,
      row.client_name,
      row.client_identity_card,
      `${row.product_code} - ${row.product_name}`,
      row.unit_institution_name,
      row.voucher_code,
      row.voucher_amount ?? row.product_price,
    ]);

    const content = [headers, ...rows]
      .map((row) => row.map(csvCell).join(","))
      .join("\n");

    downloadCsv("ventas.csv", content);
  };

  return (
    <div className="flex h-full w-full flex-col gap-2 overflow-y-auto">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reportes de ventas</h1>
          <p className="text-sm text-default-500">
            Resumen de folders vendidos por unidad y detalle de correlativos.
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Input
            aria-label="Buscar en reportes"
            className="sm:w-64"
            placeholder="Buscar venta, afiliado, pagador, CI, NUP..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Button
            isDisabled={loading || visibleSaleDetails.length === 0}
            variant="secondary"
            onClick={exportSalesCsv}
          >
            <ExcelIcon />
            Exportar CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Card className="border border-default-200">
          <Card.Content className="flex flex-col gap-1">
            <span className="text-xs text-default-500">Ventas pagadas</span>
            <span className="text-2xl font-bold">{summary.paidSales}</span>
          </Card.Content>
        </Card>
        <Card className="border border-default-200">
          <Card.Content className="flex flex-col gap-1">
            <span className="text-xs text-default-500">Monto recaudado</span>
            <span className="text-2xl font-bold">
              Bs {summary.totalAmount.toFixed(2)}
            </span>
          </Card.Content>
        </Card>
        <Card className="border border-default-200">
          <Card.Content className="flex flex-col gap-1">
            <span className="text-xs text-default-500">Vouchers emitidos</span>
            <span className="text-2xl font-bold">{summary.vouchers}</span>
          </Card.Content>
        </Card>
        <Card className="border border-default-200">
          <Card.Content className="flex flex-col gap-1">
            <span className="text-xs text-default-500">Ventas pendientes</span>
            <span className="text-2xl font-bold text-yellow-700">
              {summary.pending}
            </span>
          </Card.Content>
        </Card>
      </div>

      <Card className="border-2">
        <Card.Header>
          <Card.Title>Ventas por unidad y producto</Card.Title>
          <Card.Description>
            Solo ventas pagadas, agrupadas por gestión y unidad.
          </Card.Description>
        </Card.Header>
        <Card.Content className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-default-200 text-xs uppercase text-default-500">
              <tr>
                <th className="px-2 py-2">Gestión</th>
                <th className="px-2 py-2">Unidad</th>
                <th className="px-2 py-2">Producto</th>
                <th className="px-2 py-2">Código</th>
                <th className="px-2 py-2 text-right">Cantidad</th>
                <th className="px-2 py-2 text-right">Monto</th>
                <th className="px-2 py-2 text-right">Último correlativo</th>
              </tr>
            </thead>
            <tbody>
              {visibleProductReport.length === 0 ? (
                <tr>
                  <td className="px-2 py-6 text-center text-default-500" colSpan={7}>
                    No existen datos para mostrar.
                  </td>
                </tr>
              ) : (
                visibleProductReport.map((row) => (
                  <tr
                    key={`${row.gestion}-${row.unit_institution_id}-${row.product_code}-${row.currency_shortname}`}
                    className="border-b border-default-100"
                  >
                    <td className="px-2 py-2">{row.gestion}</td>
                    <td className="px-2 py-2">{row.unit_institution_name}</td>
                    <td className="px-2 py-2">{row.product_name}</td>
                    <td className="px-2 py-2">{row.product_code}</td>
                    <td className="px-2 py-2 text-right">{row.sales_count}</td>
                    <td className="px-2 py-2 text-right">
                      {row.currency_shortname} {Number(row.total_amount).toFixed(2)}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {row.last_product_correlative ?? "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card.Content>
      </Card>

      <Card className="border-2">
        <Card.Header>
          <Card.Title>Detalle de ventas y vouchers</Card.Title>
          <Card.Description>
            Incluye ventas pendientes y expiradas; los correlativos se asignan al pagar.
          </Card.Description>
        </Card.Header>
        <Card.Content className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="border-b border-default-200 text-xs uppercase text-default-500">
              <tr>
                <th className="px-2 py-2">Venta</th>
                <th className="px-2 py-2">Estado</th>
                <th className="px-2 py-2">Gestión</th>
                <th className="px-2 py-2">Afiliado / relacionado</th>
                <th className="px-2 py-2">Pagador</th>
                <th className="px-2 py-2">Producto</th>
                <th className="px-2 py-2">Unidad</th>
                <th className="px-2 py-2">Voucher</th>
                <th className="px-2 py-2 text-right">Monto</th>
              </tr>
            </thead>
            <tbody>
              {visibleSaleDetails.length === 0 ? (
                <tr>
                  <td className="px-2 py-6 text-center text-default-500" colSpan={9}>
                    No existen datos para mostrar.
                  </td>
                </tr>
              ) : (
                visibleSaleDetails.map((row) => (
                  <tr
                    key={String(row.sale_id)}
                    className="border-b border-default-100"
                  >
                    <td className="px-2 py-2 font-semibold">{row.sale_id}</td>
                    <td className="px-2 py-2">{row.state}</td>
                    <td className="px-2 py-2">{row.gestion}</td>
                    <td className="px-2 py-2">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold">
                          NUP: {row.person_nup ?? "—"}
                        </span>
                        <span>CI: {row.person_identity_card ?? "—"}</span>
                        <span>{row.person_full_name ?? "—"}</span>
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold">
                          {row.client_name ?? "—"}
                        </span>
                        <span className="text-xs">
                          CI: {row.client_identity_card ?? "—"}
                        </span>
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      {row.product_code} · {row.product_name}
                    </td>
                    <td className="px-2 py-2">{row.unit_institution_name}</td>
                    <td className="px-2 py-2">{row.voucher_code ?? "—"}</td>
                    <td className="px-2 py-2 text-right">
                      Bs {Number(row.voucher_amount ?? row.product_price).toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card.Content>
      </Card>
    </div>
  );
}
