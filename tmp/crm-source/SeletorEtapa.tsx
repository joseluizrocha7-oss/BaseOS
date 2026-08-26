"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { moverEtapa } from "@/app/actions/leads";
import {
  COLUNAS,
  ETAPAS,
  MOTIVOS_PERDA,
  MOTIVO_LABEL,
  type Etapa,
  type MotivoPerda,
} from "@/lib/funil";

export function SeletorEtapa({ leadId, etapaAtual }: { leadId: number; etapaAtual: Etapa }) {
  const [etapa, setEtapa] = useState<Etapa>(etapaAtual);
  const [motivo, setMotivo] = useState<MotivoPerda | "">("");
  const [pendente, iniciar] = useTransition();

  function salvar() {
    iniciar(async () => {
      try {
        await moverEtapa(leadId, etapa, motivo || undefined);
        toast.success("Etapa atualizada.");
      } catch (erro) {
        setEtapa(etapaAtual);
        toast.error(erro instanceof Error ? erro.message : "Nao foi possivel atualizar a etapa.");
      }
    });
  }

  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
      <label className="space-y-1.5">
        <span className="text-xs font-semibold text-slate-600">Etapa do funil</span>
        <select
          value={etapa}
          onChange={(evento) => setEtapa(evento.target.value as Etapa)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#17181c] focus:ring-2 focus:ring-[#fec810]/40"
        >
          {ETAPAS.map((opcao) => (
            <option key={opcao} value={opcao}>{COLUNAS[opcao].titulo}</option>
          ))}
        </select>
      </label>
      <button
        type="button"
        onClick={salvar}
        disabled={pendente || etapa === etapaAtual || (etapa === "perdido" && !motivo)}
        className="self-end rounded-xl bg-[#17181c] px-4 py-2.5 text-sm font-bold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pendente ? "Atualizando..." : "Atualizar etapa"}
      </button>
      {etapa === "perdido" && (
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-xs font-semibold text-slate-600">Motivo da perda</span>
          <select
            value={motivo}
            onChange={(evento) => setMotivo(evento.target.value as MotivoPerda)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
          >
            <option value="">Selecione</option>
            {MOTIVOS_PERDA.map((opcao) => (
              <option key={opcao} value={opcao}>{MOTIVO_LABEL[opcao]}</option>
            ))}
          </select>
        </label>
      )}
      <p className="text-xs text-slate-500 sm:col-span-2">
        Para acessibilidade, este controle oferece a mesma movimentacao do arrastar e soltar.
      </p>
    </div>
  );
}
