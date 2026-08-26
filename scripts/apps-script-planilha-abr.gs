/**
 * Recebe os leads do CRM da ABR e grava na planilha "ABR leads".
 *
 * Onde colar: com a planilha aberta, Extensões > Apps Script, apagar o
 * conteúdo do Code.gs e colar isto. Depois Implantar > Nova implantação >
 * App da Web, com:
 *
 *   Executar como:        Eu
 *   Quem pode acessar:    Qualquer pessoa
 *
 * "Qualquer pessoa" é exigência do Google para receber POST de servidor. Quem
 * protege a porta é o TOKEN abaixo, não a permissão da URL. Por isso a URL
 * fica na Vercel e nunca no HTML da página, diferente da operação antiga.
 *
 * Troque o TOKEN por uma frase longa e aleatória e me passe a mesma, junto com
 * a URL terminada em /exec.
 */

var TOKEN = "TROQUE-POR-UMA-FRASE-LONGA-E-ALEATORIA";
var ABA = "Leads";

var COLUNAS = [
  "ID",
  "Data Entrada",
  "Nome do Lead",
  "Empresa",
  "WhatsApp/Telefone",
  "Email",
  "Origem",
  "Etapa",
  "Valor Proposta (R$)",
  "Responsável",
  "Último Contato",
  "Próximo Follow-up",
  "Observações",
];

function doPost(e) {
  try {
    var dados = JSON.parse(e.postData.contents);

    if (dados.token !== TOKEN) {
      return resposta({ ok: false, erro: "nao_autorizado" });
    }

    var planilha = SpreadsheetApp.getActiveSpreadsheet();
    var aba = planilha.getSheetByName(ABA) || planilha.insertSheet(ABA);

    if (aba.getLastRow() === 0) {
      aba.appendRow(COLUNAS);
    }

    // Mesmo lead chegando duas vezes não vira duas linhas: o CRM já deduplica
    // por telefone, e aqui a checagem é pelo ID, que é o do CRM.
    var ids = aba.getRange(2, 1, Math.max(aba.getLastRow() - 1, 1), 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(dados.id)) {
        return resposta({ ok: true, jaExistia: true });
      }
    }

    aba.appendRow([
      dados.id,
      formatarData(dados.dataEntrada),
      dados.nome || "",
      "", // Empresa: o formulário da landing page ainda não pergunta
      // Apóstrofo à frente para o Sheets não comer o zero nem virar número.
      dados.telefone ? "'" + dados.telefone : "",
      dados.email || "",
      dados.origem || "",
      dados.etapa || "Novo Lead",
      "", // Valor da proposta: preenchido pelo corretor
      "", // Responsável: definido no CRM
      "", // Último contato
      "", // Próximo follow-up
      dados.campanha ? "Campanha: " + dados.campanha : "",
    ]);

    return resposta({ ok: true });
  } catch (erro) {
    return resposta({ ok: false, erro: String(erro) });
  }
}

function doGet() {
  // Porta fechada para navegador: só POST com token entra.
  return resposta({ ok: false, erro: "metodo_nao_permitido" });
}

function formatarData(iso) {
  if (!iso) return "";
  var d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return Utilities.formatDate(d, "America/Sao_Paulo", "dd/MM/yyyy");
}

function resposta(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
