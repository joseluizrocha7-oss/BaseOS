export type FaixaProducaoState = {
  banner: { text: string; ends: number } | null
}

declare module 'claude-code' {
  interface PluginState {
    // banner: texto da faixa vermelha e quantos turnos já terminaram desde que ela apareceu; null = sem faixa.
    'faixa-producao': { banner: { text: string; ends: number } | null }
  }
}
