import { criarTarefa } from './model.mjs';

const form = document.querySelector('#nova-tarefa');
const input = document.querySelector('#texto');
const list = document.querySelector('#tarefas');
const status = document.querySelector('#status');
form.addEventListener('submit', event => {
  event.preventDefault();
  try {
    const tarefa = criarTarefa(input.value);
    const item = document.createElement('li');
    const label = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    const text = document.createElement('span');
    text.textContent = tarefa.texto;
    check.addEventListener('change', () => {
      item.classList.toggle('concluida', check.checked);
      status.textContent = check.checked ? 'Tarefa concluída.' : 'Tarefa reaberta.';
    });
    label.append(check, text);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remover';
    remove.setAttribute('aria-label', `Remover tarefa: ${tarefa.texto}`);
    remove.addEventListener('click', () => { item.remove(); status.textContent = 'Tarefa removida.'; input.focus(); });
    item.append(label, remove);
    list.append(item);
    input.value = '';
    input.focus();
    status.textContent = 'Tarefa adicionada.';
  } catch (error) { status.textContent = error.message; input.focus(); }
});
