"use client";

import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { MessageCircle, Sparkles, X } from "lucide-react";

import { analisarAbordagem, type Analise } from "@/app/actions/ia";
import { COLUNAS } from "@/lib/funil";
import { linkWhatsApp, mensagemPorEtapa } from "@/lib/telefone";

const botao =
  "inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition";

/**
 * Acoes rapidas do card, fora do <Link> de proposito: dentro dele, qualquer
 * clique navegaria para o lead em vez de abrir o WhatsApp. O `stopPropagation`
 * evita que o arrastar do kanban engula o clique.
 */
export function AcoesCard({
  leadId,
  nome,
  telefone,
  etapa,
}: {
  leadId: number;
  nome: string;
  telefone: string | null;
  etapa: string;
}) {
  const [analise, setAnalise] = useState<Analise | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aberto, setAberto] = useState(false);
  const [carregando, iniciar] = useTransition();

  const zap = linkWhatsApp(telefone, mensagemPorEtapa(etapa, nome));

  function analisar(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    // Clique repetido nao dispara chamada nova: cada uma custa e demora.
    if (carregando) return;
    setAberto(true);
    setErro(null);
    setAnalise(null);
    iniciar(async () => {
      const r = await analisarAbordagem(leadId);
      if (r.ok) setAnalise(r.analise);
      else setErro(r.erro);
    });
  }

  /**
   * O modal vai para o body por portal, e nao fica onde o card esta.
   *
   * O @hello-pangea/dnd aplica `transform` nos elementos arrastaveis, e
   * qualquer ancestral com transform vira o bloco de referencia do
   * `position: fixed`. Sem o portal, a janela se ancora no card em vez da
   * tela, e aparece espremida dentro da coluna.
   */
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  return (
    <>
      <div className="mt-2 flex gap-1.5 border-t border-slate-100 pt-2">
        {zap ? (
          <a
            href={zap}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className={
              botao +
              " border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            }
          >
            <MessageCircle size={12} />
            Responder
          </a>
        ) : (
          <span
            className={botao + " cursor-not-allowed border-slate-200 text-slate-400"}
            title="Telefone fora do padrão brasileiro"
          >
            <MessageCircle size={12} />
            Sem número
          </span>
        )}

        <button
          type="button"
          disabled={carregando}
          onClick={analisar}
          className={
            botao +
            " border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100"
          }
        >
          <Sparkles size={12} />
          Analisar
        </button>
      </div>

      {aberto && montado && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setAberto(false);
          }}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#032B6B]">
                  Análise da abordagem
                </h3>
                <p className="text-xs text-slate-500">
                  {nome} · {COLUNAS[etapa as keyof typeof COLUNAS]?.titulo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAberto(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            {carregando && (
              <p className="py-8 text-center text-sm text-slate-500">
                Lendo o histórico e montando a abordagem...
              </p>
            )}

            {erro && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
                {erro}
              </p>
            )}

            {analise && !carregando && (
              <div className="space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      Diagnóstico
                    </span>
                    <span
                      className={
                        "rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase " +
                        (analise.risco === "alto"
                          ? "bg-red-100 text-red-700"
                          : analise.risco === "medio"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-emerald-100 text-emerald-700")
                      }
                    >
                      risco {analise.risco}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700">
                    {analise.diagnostico}
                  </p>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    Mensagem sugerida
                  </p>
                  <p className="whitespace-pre-wrap rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm leading-relaxed text-slate-800">
                    {analise.mensagem_sugerida}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        navigator.clipboard
                          .writeText(analise.mensagem_sugerida)
                          .catch(() => {})
                      }
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-[#032B6B]"
                    >
                      Copiar
                    </button>
                    {telefone && (
                      <a
                        href={
                          linkWhatsApp(telefone, analise.mensagem_sugerida) ?? "#"
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Enviar no WhatsApp
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    Próximo passo
                  </p>
                  <p className="text-sm text-slate-700">{analise.proximo_passo}</p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-600">
                    Etapa sugerida:{" "}
                    <strong className="text-[#032B6B]">
                      {COLUNAS[analise.etapa_sugerida].titulo}
                    </strong>
                    {analise.etapa_sugerida !== etapa &&
                      " (diferente da atual, arraste o card se concordar)"}
                  </p>
                </div>

                <p className="text-[11px] leading-relaxed text-slate-400">
                  Sugestão de abordagem, não de preço ou cobertura. Valor,
                  carência e rede saem da tabela da operadora, sempre.
                </p>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
