const frame = document.querySelector('iframe');
const output = document.querySelector('#baseos-e2e-result');
const run = () => {
  try {
    const doc = frame.contentDocument;
    const input = doc.querySelector('#texto');
    if (!input || !doc.querySelector('label[for="texto"]') || !doc.querySelector('[role="status"]')) throw new Error('labels');
    input.value = '<img src=x onerror=alert(1)>';
    doc.querySelector('#nova-tarefa button').click();
    const item = doc.querySelector('#tarefas li');
    if (!item || item.querySelector('span').textContent !== '<img src=x onerror=alert(1)>' || item.querySelector('img')) throw new Error('text');
    item.querySelector('input').click();
    if (!item.classList.contains('concluida')) throw new Error('complete');
    item.querySelector('button').click();
    if (doc.querySelectorAll('#tarefas li').length !== 0) throw new Error('delete');
    output.textContent = 'PASS:form,complete,delete,text,labels';
  } catch (error) { output.textContent = `FAIL:${error.message}`; }
};
if (frame.contentDocument?.URL !== 'about:blank' && frame.contentDocument?.readyState === 'complete') run();
else frame.addEventListener('load', run, { once: true });
