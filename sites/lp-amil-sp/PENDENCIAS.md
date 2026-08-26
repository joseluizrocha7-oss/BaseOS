# LP Amil SP · o que falta antes de publicar

**Status:** rascunho pronto e verificado (24 KB, arquivo único, zero requisição externa).
**Criado em:** 2026-08-22

---

## Bloqueia a publicação

| # | Item | Onde no código | Quem resolve |
|---|---|---|---|
| 1 | **Domínio definitivo** | `<link rel="canonical">` e `og:url` | Audrey |
| 2 | **Número de WhatsApp de destino** | `var ZAP` no script | Audrey |
| 3 | **Confirmar produto** · PME, adesão ou os dois | seção `#modalidades` | Audrey |
| 4 | **Autorização de uso da marca Amil** em anúncio e página | rodapé / política do Google | Audrey |
| 4b | **Código de emissão Amil** · direto ou via assessoria/master | não afeta o código | Audrey |
| 5 | **Tag de conversão** GA4 + Google Ads | `<head>`, ainda não inserida | José |
| 6 | **Rede âncora por praça** · nome de hospital só entra com confirmação | seção `#porque` | Audrey |

Os itens 1 a 4b são dele. Enquanto não chegam, a página fica em rascunho.

> **Habilitação já verificada (2026-08-22):** corretora regular, registro SUSEP nº 232146144,
> CNPJ ativo desde 2017, CNAE de corretagem de seguros e saúde. Já consta no rodapé e no
> schema da página. Isso resolve a legalidade da intermediação, **não** resolve o item 4,
> que é uso de marca em anúncio, nem o 4b, que é operacional de emissão.

---

## Decisões técnicas já tomadas (e por quê)

- **Arquivo único, CSS embutido, sem fonte externa.** Web font do Google é justamente o que
  derruba o PageSpeed mobile das páginas atuais dele. A página faz **zero** requisição de rede
  além do HTML, não tem imagem, não tem biblioteca, não tem fonte. É o caminho mais curto
  para os 90+ prometidos no contrato.
- **Cidade é campo aberto, não lista.** A operação é estadual; lista fixa de cidade limitaria
  a página e daria manutenção a cada praça nova. A escolha de praça acontece na campanha.
- **Carimbo de origem na mensagem do WhatsApp.** Ele já roda tráfego para outras páginas no
  mesmo número. Todo lead desta LP chega com `[LP-AMIL-SP]` mais `utm_*` e `gclid` no corpo da
  mensagem. **Sem isso não existe forma de provar de quem veio a venda no fim do mês**, e é
  exatamente aí que a relação com agência costuma azedar. O ideal ainda é número dedicado.
- **Formulário de 5 campos antes do WhatsApp.** Nome, cidade, CNPJ, número de vidas e idade da
  pessoa mais velha. É o que o time comercial precisa saber para responder com valor certo na
  primeira mensagem. No celular os botões levam ao formulário; no desktop abrem o WhatsApp direto.
- **Nada de preço na página.** Sem tabela confirmada, publicar valor gera lead desqualificado e
  reclamação. A FAQ explica por que o preço é caso a caso, isso qualifica em vez de afastar.
- **Nenhum hospital citado pelo nome.** Não invento rede credenciada. Entra quando Audrey confirmar.
- **Disclaimer de não-operadora no rodapé e na FAQ.** Regra de `_memoria/preferencias.md`:
  nunca se passar pela central de atendimento da operadora. Protege a conta de anúncios também.

---

## Como escolher as primeiras praças

Proposta para ele reagir (é mais fácil discordar de uma lista do que inventar uma do zero):

| Praça | Por que entra | Ressalva |
|---|---|---|
| **Grande São Paulo** | maior volume de busca do estado, disponibilidade de rede | clique mais caro, concorrência nacional |
| **Baixada Santista** | ele já opera, conhece rede e tem argumento local | volume menor |
| **Campinas / RMC** | segundo maior mercado do estado, forte em PME | precisa confirmar rede |

Abrir com duas ou três, medir por 14 dias, depois expandir. Verba pequena dividida no estado
inteiro não gera volume em praça nenhuma, e sem volume não há dado para otimizar.

---

## Mensagem pronta para mandar para Audrey

> Audrey, a página do Amil já está montada, falta o que só você pode responder:
>
> 1. Qual domínio a gente usa? Compra um novo dedicado a Amil ou aproveita algum que você já tem?
> 2. O lead cai no (13) 98850-9532 mesmo, ou você prefere um número separado só pra Amil? Recomendo
>    separado: como você já tem tráfego rodando pra outras páginas nesse número, sem separar a
>    gente não consegue provar no fim do mês qual venda veio de qual campanha.
> 3. Você vende Amil PME (a partir de 2 vidas), coletivo por adesão, ou os dois? A página muda.
> 4. Tem autorização escrita da operadora pra usar a marca Amil em anúncio e em página?
> 5. Praças: minha sugestão é começar com Grande São Paulo, Baixada e Campinas, medir 14 dias e
>    expandir. Estado inteiro de cara com verba dividida não gera volume em lugar nenhum.
>    Quais três você escolheria?
> 6. Quanto de verba de mídia por mês, e a partir de quando?
