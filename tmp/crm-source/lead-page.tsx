import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldAlert, Trash2 } from "lucide-react";

import { adicionarEvento, detalheLead, salvarQualificacao } from "@/app/actions/leads";
import {
  atribuirResponsavel,
  atualizarDocumento,
  carregarOperacaoLead,
  excluirBeneficiario,
  excluirDocumento,
  salvarBeneficiario,
  salvarContatoAgenda,
  salvarCotacao,
  salvarDocumento,
  salvarImplantacao,
} from "@/app/actions/lead-operacional";
import { SeletorEtapa } from "@/components/SeletorEtapa";
import { SubmitButton } from "@/components/SubmitButton";
import { formatarTelefone } from "@/lib/telefone";
import { COLUNAS, MODALIDADES, MODALIDADE_LABEL, MOTIVO_LABEL } from "@/lib/funil";

export const dynamic = "force-dynamic";

function data(valor: Date | string | null) {
  return valor ? new Date(valor).toLocaleDateString("pt-BR") : "--";
}

function dataHora(valor: Date | string | null) {
  return valor ? new Date(valor).toLocaleString("pt-BR") : "--";
}

function dataInput(valor: Date | string | null) {
  if (!valor) return "";
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

const campo =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#17181c] focus:ring-2 focus:ring-[#fec810]/40";
const botao =
  "rounded-xl bg-[#17181c] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-60";
const card = "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";

export default async function LeadDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const leadId = Number(id);
  const [dados, apoio] = await Promise.all([
    detalheLead(leadId),
    carregarOperacaoLead(leadId),
  ]);
  if (!dados) notFound();

  const { lead, beneficiarios, eventos } = dados;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <Link href="/leads" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-[#17181c]">
        <ArrowLeft size={15} /> Voltar para os leads
      </Link>

      <header className={card}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8a6d00]">Cadastro #{lead.id}</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-[#17181c]">{lead.nome}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {formatarTelefone(lead.telefone) || "sem telefone"}
              {lead.email ? ` · ${lead.email}` : ""}
              {lead.cidade ? ` · ${lead.cidade}` : ""}
            </p>
          </div>
          <div className="text-right">
            <span className="rounded-lg bg-[#fec810]/20 px-3 py-1.5 text-xs font-bold text-[#17181c]">
              {COLUNAS[lead.etapa]?.titulo ?? lead.etapa}
            </span>
            {lead.motivoPerda && <p className="mt-1 text-xs text-slate-500">{MOTIVO_LABEL[lead.motivoPerda]}</p>}
          </div>
        </div>
        <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-4">
          <div><dt className="text-xs font-semibold text-slate-500">Origem</dt><dd className="mt-0.5 text-slate-800">{lead.utmCampaign || lead.canal || "--"}</dd></div>
          <div><dt className="text-xs font-semibold text-slate-500">Ultimo contato</dt><dd className="mt-0.5 text-slate-800">{dataHora(lead.ultimoContato)}</dd></div>
          <div><dt className="text-xs font-semibold text-slate-500">Proximo follow-up</dt><dd className="mt-0.5 text-slate-800">{data(lead.proximoFollowUp)}</dd></div>
          <div><dt className="text-xs font-semibold text-slate-500">Entrada</dt><dd className="mt-0.5 text-slate-800">{dataHora(lead.criadoEm)}</dd></div>
        </dl>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="text-base font-bold text-[#17181c]">Contato e agenda</h2>
          <form action={salvarContatoAgenda} className="mt-4 grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="leadId" value={lead.id} />
            <label className="space-y-1.5 sm:col-span-2"><span className="text-xs font-semibold text-slate-600">Nome</span><input name="nome" required defaultValue={lead.nome} className={campo} /></label>
            <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">WhatsApp</span><input name="telefone" defaultValue={lead.telefone ?? ""} className={campo} /></label>
            <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">E-mail</span><input name="email" type="email" defaultValue={lead.email ?? ""} className={campo} /></label>
            <label className="space-y-1.5 sm:col-span-2"><span className="text-xs font-semibold text-slate-600">Proximo follow-up</span><input name="proximoFollowUp" type="date" defaultValue={dataInput(lead.proximoFollowUp)} className={campo} /></label>
            <label className="space-y-1.5 sm:col-span-2"><span className="text-xs font-semibold text-slate-600">Observacoes internas</span><textarea name="observacoes" rows={3} defaultValue={lead.observacoes ?? ""} className={campo} /></label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 sm:col-span-2"><input name="registrarContato" type="checkbox" /> Registrar contato realizado agora</label>
            <div className="sm:col-span-2"><SubmitButton className={botao}>Salvar contato e agenda</SubmitButton></div>
          </form>
        </section>

        <section className={card}>
          <h2 className="text-base font-bold text-[#17181c]">Responsavel e etapa</h2>
          {apoio.usuario.papel === "gestor" && (
            <form action={atribuirResponsavel} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input type="hidden" name="leadId" value={lead.id} />
              <label className="flex-1 space-y-1.5"><span className="text-xs font-semibold text-slate-600">Corretor responsavel</span><select name="responsavelId" required defaultValue={lead.corretorId ?? ""} className={campo}><option value="">Selecione</option>{apoio.equipe.map((pessoa) => <option key={pessoa.id} value={pessoa.id}>{pessoa.nome}</option>)}</select></label>
              <SubmitButton pendingText="Atribuindo..." className={`${botao} self-end`}>Atribuir</SubmitButton>
            </form>
          )}
          <div className="mt-5 border-t border-slate-100 pt-5"><SeletorEtapa leadId={lead.id} etapaAtual={lead.etapa} /></div>
        </section>
      </div>

      <section className={card}>
        <h2 className="text-base font-bold text-[#17181c]">Qualificacao</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">Preencha os dados usados na elegibilidade e cotacao. Para PME, confira a situacao cadastral do CNPJ antes de avancar.</p>
        <form action={salvarQualificacao} className="mt-5 grid gap-4 sm:grid-cols-3">
          <input type="hidden" name="leadId" value={lead.id} />
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Cidade</span><input name="cidade" defaultValue={lead.cidade ?? ""} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">CEP</span><input name="cep" defaultValue={lead.cep ?? ""} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Modalidade</span><select name="modalidade" defaultValue={lead.modalidade ?? ""} className={campo}><option value="">Nao definida</option>{MODALIDADES.map((m) => <option key={m} value={m}>{MODALIDADE_LABEL[m]}</option>)}</select></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Vidas</span><input name="vidas" type="number" min={1} defaultValue={lead.vidas ?? ""} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">CNPJ</span><input name="cnpj" defaultValue={lead.cnpj ?? ""} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Situacao na Receita</span><input name="cnpjSituacao" defaultValue={lead.cnpjSituacao ?? ""} className={campo} /></label>
          <label className="space-y-1.5 sm:col-span-2"><span className="text-xs font-semibold text-slate-600">Plano anterior</span><input name="planoAnteriorOperadora" defaultValue={lead.planoAnteriorOperadora ?? ""} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Estrategia de carencia</span><select name="estrategiaCarencia" defaultValue={lead.estrategiaCarencia ?? ""} className={campo}><option value="">Nao definida</option><option value="reducao">Reducao</option><option value="portabilidade">Portabilidade</option><option value="carencia_integral">Carencia integral</option></select></label>
          <div className="sm:col-span-3"><SubmitButton className={botao}>Salvar qualificacao</SubmitButton></div>
        </form>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="text-base font-bold text-[#17181c]">Beneficiarios ({beneficiarios.length})</h2>
          <form action={salvarBeneficiario} className="mt-4 grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="leadId" value={lead.id} />
            <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Nome</span><input name="nome" required className={campo} /></label>
            <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Nascimento</span><input name="dataNascimento" type="date" required className={campo} /></label>
            <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Parentesco</span><input name="parentesco" placeholder="Titular, conjuge..." className={campo} /></label>
            <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Vinculo</span><input name="vinculo" placeholder="Socio, empregado..." className={campo} /></label>
            <div className="sm:col-span-2"><SubmitButton className={botao}>Adicionar beneficiario</SubmitButton></div>
          </form>
          <ul className="mt-5 divide-y divide-slate-100">
            {beneficiarios.map((b) => <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm"><div><p className="font-semibold text-slate-800">{b.nome}</p><p className="text-xs text-slate-500">{b.parentesco || "titular"} · {data(b.dataNascimento)} · {b.vinculo || "vinculo nao informado"}</p></div><form action={excluirBeneficiario}><input type="hidden" name="leadId" value={lead.id} /><input type="hidden" name="beneficiarioId" value={b.id} /><button type="submit" aria-label={`Excluir beneficiario ${b.nome ?? "sem nome"}`} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button></form></li>)}
            {beneficiarios.length === 0 && <li className="py-4 text-sm text-slate-500">Nenhum beneficiario cadastrado.</li>}
          </ul>
        </section>

        <section className={card}>
          <h2 className="text-base font-bold text-[#17181c]">Cotacao e escolha</h2>
          <form action={salvarCotacao} className="mt-4 grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="leadId" value={lead.id} />
            <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Operadora</span><select name="operadoraId" defaultValue={lead.operadoraId ?? ""} className={campo}><option value="">Selecione</option>{apoio.operadoras.map((op) => <option key={op.id} value={op.id}>{op.nome}</option>)}</select></label>
            <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Plano cotado</span><input name="planoCotado" defaultValue={lead.planoCotado ?? ""} className={campo} /></label>
            <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Acomodacao</span><input name="acomodacao" defaultValue={lead.acomodacao ?? ""} className={campo} /></label>
            <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Mensalidade</span><input name="mensalidade" type="number" min="0.01" step="0.01" defaultValue={lead.mensalidade ?? ""} className={campo} /></label>
            <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Cotacao enviada</span><input name="cotacaoEnviadaEm" type="date" defaultValue={dataInput(lead.cotacaoEnviadaEm)} className={campo} /></label>
            <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Vigencia prevista</span><input name="vigenciaPrevista" type="date" defaultValue={dataInput(lead.vigenciaPrevista)} className={campo} /></label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 sm:col-span-2"><input name="coparticipacao" type="checkbox" defaultChecked={lead.coparticipacao ?? false} /> Plano com coparticipacao</label>
            <div className="sm:col-span-2"><SubmitButton className={botao}>Salvar cotacao</SubmitButton></div>
          </form>
        </section>
      </div>

      <section className={card}>
        <h2 className="text-base font-bold text-[#17181c]">Checklist de documentos</h2>
        <p className="mt-1 text-xs text-slate-500">Registre somente status e validade. Arquivos e conteudo clinico permanecem no sistema da operadora.</p>
        <form action={salvarDocumento} className="mt-4 grid gap-3 sm:grid-cols-4">
          <input type="hidden" name="leadId" value={lead.id} />
          <label className="space-y-1.5 sm:col-span-2"><span className="text-xs font-semibold text-slate-600">Documento</span><input name="tipo" required placeholder="RG, comprovante, cartao CNPJ..." className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Status</span><select name="status" className={campo}><option value="pendente">Pendente</option><option value="recebido">Recebido</option><option value="aprovado">Aprovado</option><option value="recusado">Recusado</option></select></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Valido ate</span><input name="validoAte" type="date" className={campo} /></label>
          <label className="space-y-1.5 sm:col-span-3"><span className="text-xs font-semibold text-slate-600">Observacao</span><input name="observacao" className={campo} /></label>
          <SubmitButton className={`${botao} self-end`}>Adicionar</SubmitButton>
        </form>
        <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[620px] text-sm"><thead className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><tr><th className="py-2">Documento</th><th>Validade</th><th>Status</th><th><span className="sr-only">Acoes</span></th></tr></thead><tbody>{apoio.documentos.map((doc) => <tr key={doc.id} className="border-b border-slate-100"><td className="py-3 font-semibold text-slate-800">{doc.tipo}<p className="text-xs font-normal text-slate-500">{doc.observacao}</p></td><td>{data(doc.validoAte)}</td><td><form action={atualizarDocumento} className="flex gap-2"><input type="hidden" name="leadId" value={lead.id} /><input type="hidden" name="documentoId" value={doc.id} /><select name="status" defaultValue={doc.status} className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs"><option value="pendente">Pendente</option><option value="recebido">Recebido</option><option value="aprovado">Aprovado</option><option value="recusado">Recusado</option></select><button className="text-xs font-bold text-[#17181c]">Salvar</button></form></td><td className="text-right"><form action={excluirDocumento}><input type="hidden" name="leadId" value={lead.id} /><input type="hidden" name="documentoId" value={doc.id} /><button type="submit" aria-label={`Excluir documento ${doc.tipo}`} className="rounded-lg p-2 text-slate-400 hover:text-red-600"><Trash2 size={15} /></button></form></td></tr>)}</tbody></table>{apoio.documentos.length === 0 && <p className="py-5 text-sm text-slate-500">Checklist ainda vazio.</p>}</div>
      </section>

      <section className={card}>
        <h2 className="text-base font-bold text-[#17181c]">Proposta, implantacao e vigencia</h2>
        <form action={salvarImplantacao} className="mt-4 grid gap-4 sm:grid-cols-3">
          <input type="hidden" name="leadId" value={lead.id} />
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Numero da proposta</span><input name="numeroProposta" defaultValue={lead.numeroProposta ?? ""} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Protocolo operadora</span><input name="protocoloOperadora" defaultValue={lead.protocoloOperadora ?? ""} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Transmitida em</span><input name="transmitidaEm" type="date" defaultValue={dataInput(lead.transmitidaEm)} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">DPS assinada em</span><input name="dpsAssinadaEm" type="date" defaultValue={dataInput(lead.dpsAssinadaEm)} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Prazo da pendencia</span><input name="pendenciaPrazo" type="date" defaultValue={dataInput(lead.pendenciaPrazo)} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Inicio da vigencia</span><input name="vigenciaInicio" type="date" defaultValue={dataInput(lead.vigenciaInicio)} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Primeira mensalidade paga</span><input name="primeiraMensalidadePagaEm" type="date" defaultValue={dataInput(lead.primeiraMensalidadePagaEm)} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Data de aniversario</span><input name="dataAniversario" type="date" defaultValue={dataInput(lead.dataAniversario)} className={campo} /></label>
          <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-600">Dia de vencimento</span><input name="diaVencimento" type="number" min={1} max={31} defaultValue={lead.diaVencimento ?? ""} className={campo} /></label>
          <label className="space-y-1.5 sm:col-span-3"><span className="text-xs font-semibold text-slate-600">Pendencia da operadora</span><textarea name="pendenciaTexto" rows={2} defaultValue={lead.pendenciaTexto ?? ""} className={campo} /></label>
          <div className="sm:col-span-3"><SubmitButton className={botao}>Salvar implantacao</SubmitButton></div>
        </form>
        <p className="mt-5 flex items-start gap-2 rounded-xl bg-[#fec810]/10 px-4 py-3 text-xs leading-relaxed text-slate-600"><ShieldAlert size={14} className="mt-0.5 flex-shrink-0" /><span>A Declaracao Pessoal de Saude e preenchida na operadora. O CRM guarda apenas a data de assinatura. Base legal atual: <strong>{lead.baseLegal}</strong>.</span></p>
      </section>

      <section className={card}>
        <h2 className="text-base font-bold text-[#17181c]">Historico</h2>
        <form action={adicionarEvento} className="mt-4 flex flex-col gap-2 sm:flex-row"><input type="hidden" name="leadId" value={lead.id} /><input name="descricao" required placeholder="O que aconteceu no atendimento" className={campo} /><SubmitButton className={`${botao} flex-shrink-0`}>Adicionar nota</SubmitButton></form>
        <ol className="mt-5 space-y-3">{eventos.map((evento) => <li key={evento.id} className="border-l-2 border-[#fec810] pl-4"><p className="text-sm text-slate-800">{evento.descricao}</p><p className="mt-0.5 text-xs text-slate-500">{evento.tipo} · {dataHora(evento.criadoEm)}</p></li>)}{eventos.length === 0 && <li className="text-sm text-slate-500">Nenhum evento registrado.</li>}</ol>
      </section>
    </div>
  );
}
