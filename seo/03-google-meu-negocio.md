# 03 · Diretrizes Google Perfil da Empresa (GMB) e Local SEO

> **Empresa:** ABR Corretora  
> **SUSEP:** 232146144 · **CNPJ:** 28.708.864/0001-81  
> **Endereço Matriz:** Av. Mal. Floriano Peixoto, 20 – Sala 22, Gonzaga – Santos/SP

---

## 1. Configuração Recomendada do Perfil

- **Categoria Primária:** `Corretora de Seguros` (Fator isolado mais pesado no pacote local).
- **Categorias Secundárias:**
  - `Consultoria de Saúde`
  - `Plano de Saúde`
  - `Agência de Seguros de Saúde`
- **Nome da Empresa:** `ABR Corretora - Planos de Saúde e Empresariais`
- **Áreas de Cobertura Adicionadas:**
  - Baixada Santista (Santos, São Vicente, Praia Grande, Guarujá, Cubatão)
  - Grande ABC (Santo André, São Bernardo do Campo, São Caetano do Sul, Diadema, Mauá)
  - Região Metropolitana de Campinas (Campinas, Valinhos, Vinhedo, Sumaré, Indaiatuba)
  - Região de Sorocaba (Sorocaba, Votorantim, Itu, Salto)
  - São Paulo Capital

---

## 2. Consistência de NAP (Name, Address, Phone)

O trio NAP **passou a estar** alinhado em 26/08/2026. Até então o JSON-LD publicava
`+55-13-98850-9532` e o rodapé visível publicava `(11) 92612-0656`: dois telefones
diferentes no mesmo documento, que é justamente o que derruba a confiança do NAP.
O número correto é o **(11) 92612-0656**.

Onde precisa bater:
1. **HTML visível do rodapé:** `Av. Mal. Floriano Peixoto, 20 – Sala 22, Gonzaga – Santos/SP`
2. **JSON-LD Schema.org:** `streetAddress`, `postalCode: 11060-300`, `telephone: +55-11-92612-0656`
3. **Perfil do Google e Bing Places:** Cadastro unificado.
