export type ReflectText = string | null

declare module 'claude-code' {
  interface PluginState {
    reflect: {
      /** Correção vista no último prompt, à espera do fim do turno. */
      candidate: ReflectText
      /** Correção que a faixa oferece gravar agora. */
      pending: ReflectText
    }
  }
}
