"use client";

import { Button } from "@heroui/react";
import { useRouter, useParams, usePathname } from "next/navigation";

import { usePermissions } from "@/utils/context/PermissionContext";

export const Options = () => {
  const { can } = usePermissions();
  const router = useRouter();
  const { uuid } = useParams();
  const pathname = usePathname();
  const isSalesHistory = pathname.endsWith("/sales");

  return (
    <div className="flex justify-end items-center gap-1">
      <div className="flex gap-1">
        {isSalesHistory ? (
          can("sales", "write") && (
            <Button
              className="border-2"
              variant="outline"
              onClick={() => router.push(`/${uuid}`)}
            >
              Nueva venta
            </Button>
          )
        ) : (
          can("sales", "read") && (
            <Button
              className="border-2"
              variant="outline"
              onClick={() => router.push(`/${uuid}/sales`)}
            >
              Ver ventas
            </Button>
          )
        )}
      </div>
    </div>
  );
};
