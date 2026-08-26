"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from "@hello-pangea/dnd";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  Building,
  MapPin,
  Phone,
  Users,
} from "lucide-react";

import { moverEtapa } from "@/app/actions/leads";
import { cn } from "@/lib/utils";
import { formatarTelefone } from "@/lib/telefone";
import { AcoesCard } from "./acoes-card";
import {
  COLUNAS,
  ETAPAS,
  ETAPAS_FUNIL,
  ETAPAS_IMPLANTACAO,
  MODALIDADE_LABEL,
  MOTIVOS_PERDA,
  MOTIVO_LABEL,
  diasParados,
  estaParado,
  type Etapa,
  type Modalidade,
  type MotivoPerda,
} from "@/lib/funil";

export type CardLead = {
  id: number;
  nome: string;
  telefone: string | null;
  cidade: string | null;
  razaoSocial: string | null;
  modalidade: Modalidade | null;
  vidas: number | null;
  utmCampaign: string | null;
  canal: string | null;
  etapa: Etapa;
  ultimaMovimentacao: Date | string | null;
};

type Props = {
  leadsIniciais: CardLead[];
};

export default function Kanban({ leadsIniciais }: Props) {
  const [itens, setItens] = useState<CardLead[]>(leadsIniciais);
  const [pendente, setPendente] = useState<{
    lead: CardLead;
    origem: Etapa;
  } | null>(null);
  const [motivo, setMotivo] = useState<MotivoPerda | "">("");
  const [salvando, iniciarSalvamento] = useTransition();
  const [visao, setVisao] = useState<"funil" | "implantacao">("funil");

  /**
   * Sem isto, atualizar a pagina nao muda nada no quadro: `useState` so usa o
   * valor inicial, entao os cards continuariam sendo os da primeira carga.
   *
   * A sincronizacao espera a gravacao terminar. Trocar a lista no meio de um
   * salvamento desfaria na tela o card que acabou de ser movido, e o corretor
   * veria o card voltar sozinho.
   */
  useEffect(() => {
    if (!salvando) setItens(leadsIniciais);
  }, [leadsIniciais, salvando]);

  const colunas = useMemo(() => {
    const mapa = {} as Record<Etapa, CardLead[]>;
    for (const etapa of ETAPAS) mapa[etapa] = [];
    for (const item of itens) (mapa[item.etapa] ?? mapa.novo).push(item);
    return mapa;
  }, [itens]);

  /**
   * Move o card na tela antes da resposta do servidor, mas guarda o estado
   * anterior e desfaz quando a gravacao falha. Sem isso o card fica na coluna
   * nova ate alguem recarregar a pagina e ele voltar sozinho, que e a maneira
   * mais rapida de o corretor deixar de confiar no quadro.
   */
  function aplicar(leadId: number, destino: Etapa, motivoPerda?: MotivoPerda) {
    const anterior = itens;
    setItens((atual) =>
      atual.map((i) =>
        i.id === leadId
          ? { ...i, etapa: destino, ultimaMovimentacao: new Date() }
          : i,
      ),
    );

    iniciarSalvamento(async () => {
      try {
        await moverEtapa(leadId, destino, motivoPerda);
      } catch (erro) {
        setItens(anterior);
        toast.error(
          erro instanceof Error ? erro.message : "Não foi possível mover o card.",
        );
      }
    });
  }

  function aoSoltar(resultado: DropResult) {
    const { source, destination, draggableId } = resultado;
    if (!destination) return;
    if (source.droppableId === destination.droppableId) return;

    const destino = destination.droppableId as Etapa;
    const lead = itens.find((i) => String(i.id) === draggableId);
    if (!lead) return;

    // Perda sem motivo nao entra. Sem esse campo o funil nao responde por que
    // a campanha nao converte, e a decisao de verba vira chute.
    if (destino === "perdido") {
      setPendente({ lead, origem: source.droppableId as Etapa });
      setMotivo("");
      return;
    }

    aplicar(lead.id, destino);
  }

  /**
   * Duas visoes em vez de onze colunas numa tela so.
   *
   * "Funil" tem exatamente as sete etapas da planilha que a corretora ja usa.
   * "Implantacao" tem o que vem depois de Fechado Ganho, que e onde a comissao
   * ainda pode ser perdida e a planilha nao acompanha. Arrastar continua
   * funcionando entre as colunas visiveis; para levar um card de uma visao a
   * outra, troca-se a visao e arrasta-se la.
   */
  const etapasVisiveis = visao === "funil" ? ETAPAS_FUNIL : ETAPAS_IMPLANTACAO;
  const totalImplantacao = ETAPAS_IMPLANTACAO.reduce(
    (soma, etapa) => soma + (colunas[etapa]?.length ?? 0),
    0,
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-3 flex flex-shrink-0 flex-wrap items-center gap-2 px-1">
        {(
          [
            ["funil", "Funil", ETAPAS_FUNIL.reduce((s2, e) => s2 + (colunas[e]?.length ?? 0), 0)],
            ["implantacao", "Implantação", totalImplantacao],
          ] as const
        ).map(([chave, rotulo, total]) => (
          <button
            key={chave}
            type="button"
            onClick={() => setVisao(chave)}
            className={cn(
              "rounded-xl px-3.5 py-2 text-sm font-semibold transition",
              visao === chave
                ? "bg-[#032B6B] text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:text-[#032B6B]",
            )}
          >
            {rotulo}
            <span
              className={cn(
                "ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                visao === chave ? "bg-white/20" : "bg-slate-100 text-slate-500",
              )}
            >
              {total}
            </span>
          </button>
        ))}
        <p className="ml-2 text-xs text-slate-400">
          {visao === "funil"
            ? "As mesmas etapas da planilha."
            : "Depois do Fechado Ganho: a venda só está garantida na vigência e na primeira mensalidade."}
        </p>
      </div>

      <DragDropContext
        onDragStart={() => {
          document.body.dataset.arrastando = "1";
        }}
        onDragEnd={(resultado) => {
          delete document.body.dataset.arrastando;
          aoSoltar(resultado);
        }}
      >
        {/*
          Aqui mora a rolagem do quadro. Em notebook de 1366px cabem quatro
          colunas e meia das sete, entao a lateral tem que rolar de verdade,
          e cada coluna rola sozinha na vertical quando enche de card.
        */}
        <div className="custom-scrollbar flex h-full min-h-0 gap-4 overflow-x-auto overflow-y-hidden px-1 pb-4 pt-1">
          {etapasVisiveis.map((etapa) => {
            const coluna = COLUNAS[etapa];
            const cards = colunas[etapa] ?? [];

            return (
              <div
                key={etapa}
                className="flex w-[268px] flex-shrink-0 flex-col xl:w-[292px]"
              >
                <div className="mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <h3
                      className={cn(
                        "text-[13px] font-bold uppercase tracking-tight",
                        coluna.tom,
                      )}
                    >
                      {coluna.titulo}
                    </h3>
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                      {cards.length}
                    </span>
                  </div>
                  <p
                    className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-400"
                    title={coluna.criterio}
                  >
                    {coluna.criterio}
                  </p>
                </div>

                <Droppable droppableId={etapa}>
                  {(provided, snapshot) => (
                    <div
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                      className={cn(
                        "custom-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto rounded-2xl border-2 border-transparent p-2 transition-all",
                        snapshot.isDraggingOver &&
                          "border-dashed border-sky-200 bg-sky-50/40",
                      )}
                    >
                      {cards.map((item, indice) => {
                        const parado = estaParado(etapa, item.ultimaMovimentacao);
                        const dias = diasParados(item.ultimaMovimentacao);

                        return (
                          <Draggable
                            key={item.id}
                            draggableId={String(item.id)}
                            index={indice}
                          >
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className={cn(
                                  "group relative select-none rounded-2xl border bg-white p-4 shadow-sm transition-all",
                                  snapshot.isDragging
                                    ? "rotate-1 border-sky-400 shadow-2xl ring-2 ring-sky-200"
                                    : "border-slate-200 hover:-translate-y-0.5 hover:shadow-lg",
                                  parado && !snapshot.isDragging &&
                                    "border-amber-300 bg-amber-50/40",
                                )}
                              >
                                <Link
                                  href={`/leads/${item.id}`}
                                  className="block space-y-3"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <h4 className="flex-1 text-sm font-bold leading-tight text-[#032B6B] transition-colors group-hover:text-sky-600">
                                      {item.nome}
                                    </h4>
                                    <ArrowRight className="h-3.5 w-3.5 -translate-x-2 text-slate-300 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                                  </div>

                                  {parado && (
                                    <p className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700">
                                      <AlertTriangle size={11} />
                                      Parado há {dias} {dias === 1 ? "dia" : "dias"}
                                    </p>
                                  )}

                                  <div className="flex flex-wrap gap-1.5">
                                    {item.modalidade && (
                                      <span className="rounded-lg border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                        {MODALIDADE_LABEL[item.modalidade]}
                                      </span>
                                    )}
                                    {item.vidas != null && (
                                      <span className="flex items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                                        <Users size={10} />
                                        {item.vidas}{" "}
                                        {item.vidas === 1 ? "vida" : "vidas"}
                                      </span>
                                    )}
                                    {item.cidade && (
                                      <span className="flex items-center gap-1 rounded-lg border border-sky-100 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                                        <MapPin size={10} />
                                        {item.cidade}
                                      </span>
                                    )}
                                    {item.razaoSocial && (
                                      <span className="flex items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                                        <Building size={10} />
                                        {item.razaoSocial.slice(0, 18)}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                                      <Phone className="h-3 w-3" />
                                      {formatarTelefone(item.telefone) ||
                                        "sem telefone"}
                                    </span>
                                    {item.utmCampaign && (
                                      <span
                                        className="max-w-[110px] truncate text-[10px] font-bold text-slate-400"
                                        title={item.utmCampaign}
                                      >
                                        {item.utmCampaign}
                                      </span>
                                    )}
                                  </div>
                                </Link>

                                <AcoesCard
                                  leadId={item.id}
                                  nome={item.nome}
                                  telefone={item.telefone}
                                  etapa={etapa}
                                />
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>

      {pendente && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-perda"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2
              id="titulo-perda"
              className="text-base font-bold text-[#032B6B]"
            >
              Por que {pendente.lead.nome} foi perdido?
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              O motivo é o que permite saber depois se a campanha traz lead
              ruim, se o preço não fecha ou se a rede não atende.
            </p>

            <select
              value={motivo}
              onChange={(e) => setMotivo(e.target.value as MotivoPerda)}
              className="mt-4 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#032B6B]"
            >
              <option value="">Selecione o motivo</option>
              {MOTIVOS_PERDA.map((m) => (
                <option key={m} value={m}>
                  {MOTIVO_LABEL[m]}
                </option>
              ))}
            </select>

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setPendente(null)}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                disabled={!motivo || salvando}
                onClick={() => {
                  if (!motivo) return;
                  aplicar(pendente.lead.id, "perdido", motivo);
                  setPendente(null);
                }}
                className="flex-1 rounded-xl bg-[#032B6B] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#04357f] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {salvando ? "Salvando" : "Confirmar perda"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
