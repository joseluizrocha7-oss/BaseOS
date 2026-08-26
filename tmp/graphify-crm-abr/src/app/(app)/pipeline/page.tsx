import { listarPipeline } from "@/app/actions/leads";
import { exigirSessao } from "@/lib/dal";
import Kanban, { type CardLead } from "./kanban";
import AtualizacaoAutomatica from "@/components/AtualizacaoAutomatica";

export const dynamic = "force-dynamic";

export default async function PipelinePage() {
  // Server Component tambem passa pela DAL: a pagina nao pode renderizar dado
  // de carteira antes de saber de quem e a sessao.
  const usuario = await exigirSessao();
  const linhas = await listarPipeline();

  // So o que o card precisa desenhar sai do servidor. Mandar a linha inteira
  // colocaria CNPJ, plano anterior e datas de proposta no HTML de uma tela que
  // nao mostra nada disso.
  const cards: CardLead[] = linhas.map(({ lead }) => ({
    id: lead.id,
    nome: lead.nome,
    telefone: lead.telefone,
    cidade: lead.cidade,
    razaoSocial: lead.razaoSocial,
    modalidade: lead.modalidade,
    vidas: lead.vidas,
    utmCampaign: lead.utmCampaign,
    canal: lead.canal,
    etapa: lead.etapa,
    ultimaMovimentacao: lead.ultimaMovimentacao,
  }));

  return (
    <div className="flex h-screen min-w-0 flex-col p-4 md:p-6">
      <AtualizacaoAutomatica segundos={30} />

      <div className="mb-4 flex flex-shrink-0 flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#032B6B]">
            Funil de vendas
          </h1>
          <p className="text-sm text-muted-foreground">
            {usuario.papel === "gestor"
              ? "Carteira inteira da corretora."
              : "Sua carteira."}{" "}
            Arraste o card para mudar de etapa. Cada coluna traz o critério
            objetivo de saída.
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-500">
          {cards.length} {cards.length === 1 ? "lead" : "leads"}
        </span>
      </div>

      {/* `min-h-0` deixa o quadro ocupar o resto da altura sem estourar. */}
      <div className="min-h-0 min-w-0 flex-1">
        <Kanban leadsIniciais={cards} />
      </div>
    </div>
  );
}
