import Image from "next/image";

import { SearchFocusButton } from "@/components/searchFocusButton";

export default function Page() {
  return (
    <div
      className="h-full overflow-hidden bg-slate-50 bg-contain bg-center bg-fixed bg-no-repeat dark:bg-neutral-950"
      style={{ backgroundImage: "url('/images/buildingMuserpol.jpg')" }}
    >
      <div className="h-full bg-gradient-to-r from-white/95 via-white/85 to-white/50 dark:from-neutral-950/95 dark:via-neutral-950/85 dark:to-neutral-950/55">
        <div className="mx-auto flex h-full max-w-6xl flex-col justify-center gap-8 px-6 py-8 lg:flex-row lg:items-center lg:gap-14 lg:px-10">
        <section className="w-full max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
            MUSERPOL
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white lg:text-4xl">
            Venta de folders
          </h1>

          <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-400">
            Busca al afiliado por NUP o CI, selecciona el folder y registra el
            pago. El voucher se emite al confirmar la venta.
          </p>

          <SearchFocusButton />

          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
            <span>
              <strong className="text-slate-900 dark:text-white">1.</strong>{" "}
              Busca
            </span>
            <span>
              <strong className="text-slate-900 dark:text-white">2.</strong>{" "}
              Selecciona
            </span>
            <span>
              <strong className="text-slate-900 dark:text-white">3.</strong>{" "}
              Registra
            </span>
          </div>
        </section>

        <section className="flex w-full items-center justify-center lg:flex-1">
          <Image
            alt="Paco, mascota policial de MUSERPOL"
            className="h-[360px] w-auto object-contain drop-shadow-2xl sm:h-[460px] lg:h-[560px]"
            height={1024}
            priority
            src="/images/paco.png"
            width={682}
          />
        </section>
        </div>
      </div>
    </div>
  );
}
