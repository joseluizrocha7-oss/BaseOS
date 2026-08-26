"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Mantem a tela viva sem ninguem apertar nada.
 *
 * Lead entra pela campanha enquanto a corretora esta com o painel aberto. Se a
 * tela so busca dados quando alguem navega, o card aparece minutos depois, e a
 * pessoa aprende que precisa recarregar, o que e o oposto de um painel.
 *
 * Tres cuidados que fazem diferenca:
 *
 * 1. **Aba escondida nao atualiza.** Painel esquecido aberto a noite inteira
 *    consultaria o banco milhares de vezes sem ninguem olhando.
 * 2. **Voltar para a aba atualiza na hora**, sem esperar o proximo ciclo.
 * 3. **Nao atualiza no meio de um arrasto.** Trocar os dados embaixo de um
 *    card sendo arrastado faz o card saltar ou voltar para a coluna antiga.
 *    O quadro marca `data-arrastando` no body enquanto o dedo esta no card.
 */
export default function AtualizacaoAutomatica({
  segundos = 30,
}: {
  segundos?: number;
}) {
  const router = useRouter();

  useEffect(() => {
    function podeAtualizar() {
      return (
        document.visibilityState === "visible" &&
        document.body.dataset.arrastando !== "1"
      );
    }

    const intervalo = setInterval(() => {
      if (podeAtualizar()) router.refresh();
    }, segundos * 1000);

    function aoVoltar() {
      if (podeAtualizar()) router.refresh();
    }

    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("focus", aoVoltar);

    return () => {
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("focus", aoVoltar);
    };
  }, [router, segundos]);

  return null;
}
