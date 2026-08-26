import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";

import { formatarTelefone } from "@/lib/telefone";

import {
  adicionarEvento,
  detalheLead,
  salvarQualificacao,
} from "@/app/actions/leads";
import {
  COLUNAS,
  MODALIDADES,
  MODALIDADE_LABEL,
  MOTIVO_LABEL,
} from "@/lib/funil";

export const dynamic = "force-dynamic";

function data(valor: Date | string | null) {
  if (!valor) return "--";
  return new Date(valor).toLocaleDateString("pt-BR");
}

function dataHora(valor: Date | string | null) {
  if (!valor) return "--";
  return new Date(valor).toLocaleString("pt-BR");
}

const campo =
  "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#032B6B]";

export default async function LeadDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const dados = await detalheLead(Number(id));
  if (!dados) notFound();

  const { lead, beneficiarios, eventos } = dados;

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <Link
        href="/leads"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 transition-colors hover:text-[#032B6B]"
      >
        <ArrowLeft size={15} />
        Voltar para os leads
      </Link>

      <header className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#032B6B]">
              {lead.nome}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {formatarTelefone(lead.telefone) || "sem telefone"}
              {lead.email ? ` · ${lead.email}` : ""}
              {lead.cidade ? ` · ${lead.cidade}` : ""}
            </p>
          </div>
          <div className="text-right">
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600">
              {COLUNAS[lead.etapa]?.titulo ?? lead.etapa}
            </span>
            {lead.motivoPerda && (
              <p className="mt-1 text-xs text-slate-400">
                {MOTIVO_LABEL[lead.motivoPerda]}
              </p>
            )}
          </div>
        </div>

        <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs font-semibold text-slate-400">Origem</dt>
            <dd className="mt-0.5 text-slate-700">
              {lead.utmCampaign || lead.canal || "--"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-slate-400">
              Termo de busca
            </dt>
            <dd className="mt-0.5 text-slate-700">{lead.utmTerm || "--"}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-slate-400">gclid</dt>
            <dd
              className="mt-0.5 truncate text-slate-700"
              title={lead.gclid ?? undefined}
            >
              {lead.gclid || "--"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-slate-400">Entrada</dt>
            <dd className="mt-0.5 text-slate-700">{dataHora(lead.criadoEm)}</dd>
          </div>
        </dl>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-[#032B6B]">Qualificação</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          É aqui que se separa curioso de comprador, antes de gastar tempo com
          cotação. No PME, empresário individual precisa de pelo menos 6 meses
          de regularidade na Receita: a reprovação só aparece semanas depois se
          ninguém conferir agora.
        </p>

        <form
          action={salvarQualificacao}
          className="mt-5 grid gap-4 sm:grid-cols-3"
        >
          <input type="hidden" name="leadId" value={lead.id} />

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">Cidade</span>
            <input
              name="cidade"
              defaultValue={lead.cidade ?? ""}
              className={campo}
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">CEP</span>
            <input name="cep" defaultValue={lead.cep ?? ""} className={campo} />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">
              Modalidade
            </span>
            <select
              name="modalidade"
              defaultValue={lead.modalidade ?? ""}
              className={campo}
            >
              <option value="">Não definida</option>
              {MODALIDADES.map((m) => (
                <option key={m} value={m}>
                  {MODALIDADE_LABEL[m]}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">Vidas</span>
            <input
              name="vidas"
              type="number"
              min={1}
              defaultValue={lead.vidas ?? ""}
              className={campo}
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">CNPJ</span>
            <input
              name="cnpj"
              defaultValue={lead.cnpj ?? ""}
              className={campo}
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">
              Situação na Receita
            </span>
            <input
              name="cnpjSituacao"
              defaultValue={lead.cnpjSituacao ?? ""}
              placeholder="Ativa desde 03/2019"
              className={campo}
            />
          </label>

          <label className="space-y-1.5 sm:col-span-2">
            <span className="text-xs font-semibold text-slate-600">
              Plano anterior (operadora)
            </span>
            <input
              name="planoAnteriorOperadora"
              defaultValue={lead.planoAnteriorOperadora ?? ""}
              className={campo}
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">
              Estratégia de carência
            </span>
            <select
              name="estrategiaCarencia"
              defaultValue={lead.estrategiaCarencia ?? ""}
              className={campo}
            >
              <option value="">Não definida</option>
              <option value="reducao">Redução de carência</option>
              <option value="portabilidade">Portabilidade</option>
              <option value="carencia_integral">Carência integral</option>
            </select>
          </label>

          <div className="sm:col-span-3">
            <button
              type="submit"
              className="rounded-xl bg-[#032B6B] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#04357f]"
            >
              Salvar qualificação
            </button>
          </div>
        </form>

        <p className="mt-5 flex items-start gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500">
          <ShieldAlert size={14} className="mt-0.5 flex-shrink-0" />
          <span>
            A Declaração Pessoal de Saúde é preenchida e assinada no sistema da
            operadora. Aqui fica só a data. Nenhuma norma da ANS cria dever de
            guarda desses dados pelo corretor, então guardar seria passivo sem
            contrapartida. Base legal atual deste cadastro:{" "}
            <strong>{lead.baseLegal}</strong>.
          </span>
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-[#032B6B]">
          Beneficiários ({beneficiarios.length})
        </h2>
        {beneficiarios.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">
            Nenhum beneficiário cadastrado.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {beneficiarios.map((b) => (
              <li key={b.id} className="flex justify-between py-2.5 text-sm">
                <span className="text-slate-700">{b.nome || "Sem nome"}</span>
                <span className="text-slate-400">
                  {b.parentesco || "titular"} · {data(b.dataNascimento)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-[#032B6B]">Histórico</h2>

        <form action={adicionarEvento} className="mt-4 flex gap-2">
          <input type="hidden" name="leadId" value={lead.id} />
          <input
            name="descricao"
            required
            placeholder="O que aconteceu no atendimento"
            className={campo}
          />
          <button
            type="submit"
            className="flex-shrink-0 rounded-xl bg-[#032B6B] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#04357f]"
          >
            Registrar
          </button>
        </form>

        <ul className="mt-5 space-y-3">
          {eventos.length === 0 && (
            <li className="text-sm text-slate-400">Sem registros ainda.</li>
          )}
          {eventos.map((e) => (
            <li
              key={e.id}
              className="border-l-2 border-slate-200 pl-4 text-sm text-slate-700"
            >
              <p>{e.descricao}</p>
              <p className="mt-0.5 text-xs text-slate-400">
                {dataHora(e.criadoEm)}
                {e.tipo ? ` · ${e.tipo}` : ""}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
