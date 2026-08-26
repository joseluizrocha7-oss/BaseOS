"use client";

import { Printer, MessageCircle } from "lucide-react";

export function PrintButton() {
  function shareWhatsApp() {
    const url = window.location.href;
    const text = encodeURIComponent(`Olá! Sua cotação está pronta. Você pode acessá-la de forma segura no link abaixo:\n\n${url}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={shareWhatsApp}
        className="flex items-center gap-2 bg-emerald-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-600 transition shadow-lg shadow-emerald-500/20"
      >
        <MessageCircle size={16} />
        Enviar no WhatsApp
      </button>
      
      <button
        onClick={() => window.print()}
        className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition shadow-lg shadow-primary/20"
      >
        <Printer size={16} />
        Imprimir ou Salvar PDF
      </button>
    </div>
  );
}
