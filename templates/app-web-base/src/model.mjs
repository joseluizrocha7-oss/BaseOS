export function criarTarefa(texto) {
  if (typeof texto !== 'string' || !texto.trim()) throw new Error('Informe o texto da tarefa.');
  if (texto.trim().length > 200) throw new Error('Use até 200 caracteres.');
  return { texto: texto.trim(), concluida: false };
}
