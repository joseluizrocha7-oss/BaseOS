export type TarefaFundo = { id: string; worktree: string }

declare module 'claude-code' {
  interface PluginState {
    frentes: { tarefas: Shaped<TarefaFundo[]> }
  }
}
