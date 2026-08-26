"use client";

import { Printer } from "lucide-react";

export function ReportPrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
    >
      <Printer size={16} />
      Imprimir relatorio
    </button>
  );
}
