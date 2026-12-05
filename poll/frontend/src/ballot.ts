import { request, subscribeResults, type Ballot } from './api';
import { mountResults, resultsMarkup } from './results';
import './ballot.css';

const title = document.querySelector('h1')!;
const form = document.querySelector('form')!;
const options = document.querySelector<HTMLElement>('[data-options]')!;
const submit = form.querySelector('button')!;
const status = document.querySelector<HTMLElement>('[data-status]')!;
const retry = document.querySelector<HTMLButtonElement>('[data-retry]')!;
const results = document.querySelector<HTMLElement>('[data-phone-results]')!;
const questions = document.querySelector<HTMLDetailsElement>('.questions')!;
const questionForm = questions.querySelector('form')!;
const questionStatus = questions.querySelector<HTMLElement>('[data-question-status]')!;
let ballot: Ballot | undefined;
let stopWaiting: (() => void) | undefined;
let loading = false;
let submitting = false;
let renderedOptions = '';

function message(text: string, error = false) {
  status.dataset.tone = error ? 'error' : '';
  if (status.textContent !== text || status.children.length) status.textContent = text;
}

function confirmed(id: string) {
  form.hidden = true;
  retry.hidden = true;
  const label = ballot?.options.find(option => option.id === id)?.label;
  const heading = document.createElement('strong');
  heading.textContent = '已投票';
  status.dataset.tone = 'confirmed';
  status.replaceChildren(heading, label ?? '');
  showResults();
}

function showResults() {
  if (!results.hidden) return;
  results.innerHTML = resultsMarkup('phone');
  results.hidden = false;
  mountResults(results);
}

function render(next: Ballot) {
  const firstLoad = !ballot;
  ballot = next;
  title.textContent = next.question;
  retry.hidden = true;
  questions.hidden = false;
  if (firstLoad && location.hash === '#question') {
    questions.open = true;
    questions.scrollIntoView({ block: 'nearest' });
  }
  if (next.voted_for) return confirmed(next.voted_for);
  form.hidden = next.state !== 'open';
  if (next.state === 'waiting') {
    message('投票尚未开始');
    stopWaiting ??= subscribeResults(snapshot => {
      if (snapshot.state === 'waiting') {
        message('投票尚未开始');
        retry.hidden = true;
      } else {
        void refresh();
      }
    }, () => {
      message('暂时连不上，检查网络后再试。', true);
      retry.hidden = false;
    });
    return;
  }
  if (next.state === 'closed') {
    message('');
    return showResults();
  }
  message('');
  const key = JSON.stringify(next.options);
  if (key === renderedOptions) return;
  renderedOptions = key;
  options.replaceChildren(...next.options.map(option => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    label.className = 'option';
    input.type = 'radio';
    input.name = 'browser';
    input.value = option.id;
    input.required = true;
    label.append(input, option.label);
    return label;
  }));
  submit.disabled = true;
}

async function refresh() {
  if (loading || submitting) return;
  stopWaiting?.();
  stopWaiting = undefined;
  loading = true;
  retry.disabled = true;
  try {
    render(await request<Ballot>('/ballot'));
  } catch {
    message('暂时连不上，检查网络后再试。', true);
    retry.hidden = false;
  } finally {
    loading = false;
    retry.disabled = false;
  }
}

form.addEventListener('change', () => { submit.disabled = false; });
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (loading || submitting) return;
  const option = new FormData(form).get('browser');
  if (typeof option !== 'string') return;
  submitting = true;
  form.querySelector('fieldset')!.disabled = true;
  submit.disabled = true;
  submit.textContent = '正在投票…';
  message('');
  try {
    const result = await request<{ voted_for: string }>('/ballot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ option_id: option }),
    });
    if (ballot) ballot.voted_for = result.voted_for;
    confirmed(result.voted_for);
  } catch (error) {
    const reason = error instanceof Error ? error.message : '';
    if (['session_required', 'already_voted', 'poll_not_open'].includes(reason)) {
      form.hidden = true;
      submitting = false;
      await refresh();
      if (reason === 'session_required' && !form.hidden) message('请再投一次。', true);
    } else {
      message('没收到确认，请再试一次。', true);
    }
  } finally {
    submitting = false;
    form.querySelector('fieldset')!.disabled = false;
    submit.disabled = !form.querySelector(':checked');
    submit.textContent = '投出这一票';
  }
});
questionForm.addEventListener('submit', async event => {
  event.preventDefault();
  const input = questionForm.querySelector('textarea')!;
  const button = questionForm.querySelector('button')!;
  const text = input.value.trim();
  if (!text || button.disabled) return;
  button.disabled = true;
  questionStatus.textContent = '正在发送…';
  try {
    await request('/questions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }),
    });
    if (input.value.trim() === text) input.value = '';
    questionStatus.textContent = '已发送';
  } catch (error) {
    questionStatus.textContent = error instanceof Error && error.message === 'question_limit' ? '已达提问上限' : '没收到确认，请再试。';
  } finally { button.disabled = false; }
});
retry.addEventListener('click', () => void refresh());
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !ballot?.voted_for) void refresh();
});
void refresh();
