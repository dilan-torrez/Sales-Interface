"use client";

export function SearchFocusButton() {
  const focusSearch = () => {
    const input = document.getElementById(
      "global-search-input",
    ) as HTMLInputElement | null;

    if (!input) return;

    input.focus({ preventScroll: true });
    input.select();
  };

  return (
    <button
      className="mt-6 inline-flex items-center justify-center rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800"
      type="button"
      onClick={focusSearch}
    >
      Buscar afiliado
    </button>
  );
}
