const state = { completed: 2, issues: 1, evidence: 5, confidence: 84 };
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
let toastTimer;

function showToast(message) {
  $('#toastText').textContent = message;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2800);
}

function updateMetrics() {
  const pct = Math.round((state.completed / 3) * 100);
  $('#progressValue').textContent = pct;
  $('#progressBar').style.width = `${pct}%`;
  $('#progressValue').parentElement.nextElementSibling.nextElementSibling.innerHTML = `<span class="green">${state.completed} completed</span> of 3 checklist steps`;
  $('#issueValue').textContent = state.issues;
  $('#linkedCount').textContent = state.evidence;
  $('#confidenceValue').textContent = state.confidence;
}

function toggleStep(step) {
  const item = step.closest('.check-step');
  if (item.classList.contains('done')) return;
  item.classList.add('done');
  item.classList.remove('active-step');
  item.querySelector('.check-box').innerHTML = '<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>';
  item.querySelector('.step-state').textContent = 'Complete';
  item.querySelector('.step-state').classList.remove('current');
  state.completed = Math.min(3, state.completed + 1);
  state.confidence = Math.min(99, state.confidence + 9);
  updateMetrics();
  showToast('Step complete. Evidence linked to the task dossier.');
}

$$('.check-box').forEach((button) => button.addEventListener('click', () => toggleStep(button)));

$('#captureBtn').addEventListener('click', () => {
  $('#fileInput').click();
});

$('#addEvidence').addEventListener('click', () => $('#fileInput').click());

$('#fileInput').addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (!file) return;
  state.evidence += 1;
  state.confidence = Math.min(99, state.confidence + 4);
  const active = $('.active-step');
  if (active) {
    active.classList.add('done');
    active.classList.remove('active-step');
    active.querySelector('.check-box').innerHTML = '<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>';
    active.querySelector('.step-state').textContent = 'Complete';
    active.querySelector('.step-state').classList.remove('current');
    state.completed = Math.min(3, state.completed + 1);
  }
  updateMetrics();
  showToast(`${file.name} linked to “Safety signage”.`);
  event.target.value = '';
});

$('#skipBtn').addEventListener('click', () => {
  state.issues = Math.max(1, state.issues + 1);
  $('#issueJump').firstChild.textContent = 'View missing evidence ';
  updateMetrics();
  showToast('Missing evidence flagged for expert review.');
});

function openModal() {
  $('#modal').classList.add('open');
  $('#modal').setAttribute('aria-hidden', 'false');
}
function closeModal() {
  $('#modal').classList.remove('open');
  $('#modal').setAttribute('aria-hidden', 'true');
}

$('#generateTop').addEventListener('click', openModal);
$('#reviewBtn').addEventListener('click', () => {
  $('#contradictionRow').scrollIntoView({ behavior: 'smooth', block: 'center' });
  $('#contradictionRow').animate([{ backgroundColor: '#fff' }, { backgroundColor: '#fff4df' }, { backgroundColor: '#fff' }], { duration: 950 });
  showToast('Unresolved safety date is highlighted below.');
});
$('#issueJump').addEventListener('click', () => $('#reviewBtn').click());
$('#resolveBtn').addEventListener('click', () => {
  state.issues = 0;
  state.confidence = Math.min(99, state.confidence + 7);
  $('#contradictionRow').classList.remove('review-row-warning');
  $('#contradictionRow').querySelector('.review-dot').className = 'review-dot good';
  $('#contradictionRow').querySelector('span:nth-child(2)').textContent = 'Safety date is readable';
  $('#contradictionRow').querySelector('b').textContent = 'Pass';
  $('#contradictionRow').querySelector('b').style.color = 'var(--green)';
  updateMetrics();
  showToast('Issue resolved. The dossier is now consistent.');
});
$('#closeModal').addEventListener('click', closeModal);
$('#cancelModal').addEventListener('click', closeModal);
$('#modal').addEventListener('click', (event) => { if (event.target === $('#modal')) closeModal(); });
$('#downloadBtn').addEventListener('click', () => {
  const report = `REALITY CHECK / FIELD TASK DOSSIER\n\nTask: Retail kiosk installation\nLocation: Shivaji Market, Pune\nCompletion: ${Math.round((state.completed / 3) * 100)}%\nLinked evidence: ${state.evidence}\nConfidence: ${state.confidence}%\nOpen issues: ${state.issues}\n\nValidation: mandatory fields, evidence links, contradiction scan and authority boundary applied.\n\nThis prototype does not make professional, safety, medical, engineering, legal or financial decisions. Escalate conclusions outside worker authority to a qualified reviewer.`;
  const blob = new Blob([report], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = 'reality-check-task-dossier.txt'; link.click();
  URL.revokeObjectURL(url);
  showToast('Dossier downloaded to your device.');
});

$('#resetBtn').addEventListener('click', () => window.location.reload());
$('#viewAll').addEventListener('click', () => $('#evidenceGrid').scrollIntoView({ behavior: 'smooth', block: 'center' }));

$$('.side-nav a').forEach((link) => link.addEventListener('click', () => {
  $$('.side-nav a').forEach((item) => item.classList.remove('active'));
  link.classList.add('active');
}));

const copilotInput = $('#copilotInput');
const askCopilot = $('#askCopilot');
const copilotHint = $('.copilot-copy small');

async function runCopilot(prompt) {
  const question = (prompt || copilotInput.value).trim();
  if (!question) {
    copilotInput.focus();
    return;
  }
  askCopilot.disabled = true;
  askCopilot.style.opacity = '.55';
  copilotHint.textContent = 'Checking the task evidence and validation rules...';
  try {
    const response = await fetch('/api/reality-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: question,
        context: {
          task: 'Retail kiosk installation',
          location: 'Shivaji Market, Pune',
          completion: Math.round((state.completed / 3) * 100),
          confidence: state.confidence,
          openIssues: state.issues,
          evidence: state.evidence,
        },
      }),
    });
    const data = await response.json();
    copilotHint.textContent = data.reply || 'The current blocker is Photo 03: recapture the safety label in daylight.';
    showToast(data.source === 'vercel-ai' ? 'Copilot answered using the secured Vercel AI gateway.' : 'Copilot answered from the task rules.');
  } catch (error) {
    copilotHint.textContent = 'The current blocker is Photo 03: recapture the safety label in daylight.';
    showToast('Copilot is in safe offline mode.');
  } finally {
    askCopilot.disabled = false;
    askCopilot.style.opacity = '1';
  }
}

askCopilot.addEventListener('click', () => runCopilot());
copilotInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') runCopilot();
});
$$('.copilot-chips button').forEach((chip) => chip.addEventListener('click', () => {
  copilotInput.value = chip.dataset.prompt;
  runCopilot(chip.dataset.prompt);
}));
$('#startAction').addEventListener('click', () => {
  $('#captureBtn').click();
  showToast('Capture mode opened for the safety label.');
});

