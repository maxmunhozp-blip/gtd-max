// ===== State =====
let inbox = [];
let tasks = {
  urgente: [],
  hoje: [],
  backlog: []
};

let wizardIndex = 0;
let wizardDecisions = {};

let heroIndex = 0;

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  renderDashboard();
  renderInbox();
  setupSidebar();
  setupInboxForm();
  setupWizard();
  lucide.createIcons();
});

// ===== LocalStorage =====
function loadData() {
  const savedInbox = localStorage.getItem('gtd-inbox');
  const savedTasks = localStorage.getItem('gtd-tasks');

  if (savedInbox) inbox = JSON.parse(savedInbox);
  if (savedTasks) tasks = JSON.parse(savedTasks);
}

function saveData() {
  localStorage.setItem('gtd-inbox', JSON.stringify(inbox));
  localStorage.setItem('gtd-tasks', JSON.stringify(tasks));
}

// ===== Sidebar Navigation =====
function setupSidebar() {
  document.querySelectorAll('.sidebar-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      document.querySelectorAll('.sidebar-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
      document.getElementById(`view-${view}`).classList.add('active');

      if (view === 'inbox') renderInbox();
      if (view === 'dashboard') renderDashboard();
    });
  });
}

function goToDashboard() {
  document.querySelectorAll('.sidebar-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('[data-view="dashboard"]').classList.add('active');
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById('view-dashboard').classList.add('active');
  renderDashboard();
}
window.goToDashboard = goToDashboard;

// ===== Dashboard GTD =====
function renderDashboard() {
  // Zona 1: Hero Task (Urgente)
  const urgentes = tasks.urgente.filter(t => !t.done);

  if (urgentes.length > 0) {
    const task = urgentes[heroIndex % urgentes.length];
    document.getElementById('hero-title').textContent = task.title;
    document.getElementById('hero-meta').textContent = task.context ? `@${task.context}` : '';
    document.getElementById('hero-actions').style.display = 'flex';

    document.getElementById('hero-done').onclick = () => {
      task.done = true;
      saveData();
      heroIndex = 0;
      renderDashboard();
    };

    document.getElementById('hero-skip').onclick = () => {
      if (urgentes.length > 1) {
        heroIndex = (heroIndex + 1) % urgentes.length;
        renderDashboard();
      }
    };
  } else {
    document.getElementById('hero-title').textContent = 'Nenhuma tarefa urgente';
    document.getElementById('hero-meta').textContent = '';
    document.getElementById('hero-actions').style.display = 'none';
  }

  // Zona 2: Próximas (Hoje)
  const hoje = tasks.hoje.filter(t => !t.done);
  const proximasContainer = document.getElementById('list-proximas');

  if (hoje.length === 0) {
    proximasContainer.innerHTML = '<div class="gtd-empty">Nenhuma tarefa pra hoje</div>';
  } else {
    proximasContainer.innerHTML = hoje.map((t, i) => `
      <div class="gtd-item">
        <div class="gtd-item-content">
          <div class="gtd-item-title">${esc(t.title)}</div>
          ${t.context ? `<div class="gtd-item-meta">@${esc(t.context)}</div>` : ''}
        </div>
        <button class="gtd-item-check" onclick="completeTask('hoje', ${i})">
          <i data-lucide="check" class="icon-sm"></i>
        </button>
      </div>
    `).join('');
  }

  // Zona 3: Futuro (Backlog)
  const backlog = tasks.backlog.filter(t => !t.done);
  const futuroContainer = document.getElementById('list-futuro');

  if (backlog.length === 0) {
    futuroContainer.innerHTML = '<div class="gtd-empty">Nenhuma tarefa pro backlog</div>';
  } else {
    futuroContainer.innerHTML = backlog.map((t, i) => `
      <div class="gtd-item">
        <div class="gtd-item-content">
          <div class="gtd-item-title">${esc(t.title)}</div>
          ${t.context ? `<div class="gtd-item-meta">@${esc(t.context)}</div>` : ''}
        </div>
        <button class="gtd-item-check" onclick="completeTask('backlog', ${i})">
          <i data-lucide="check" class="icon-sm"></i>
        </button>
      </div>
    `).join('');
  }

  lucide.createIcons();
}

function completeTask(type, index) {
  const list = tasks[type].filter(t => !t.done);
  if (list[index]) {
    list[index].done = true;
    saveData();
    renderDashboard();
  }
}
window.completeTask = completeTask;

// ===== Inbox =====
function setupInboxForm() {
  document.getElementById('inbox-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('inbox-input');
    const text = input.value.trim();

    if (text) {
      inbox.push({ text, id: Date.now() });
      input.value = '';
      saveData();
      renderInbox();
    }
  });
}

function renderInbox() {
  const container = document.getElementById('inbox-list');
  const badge = document.getElementById('inbox-badge');
  const meta = document.getElementById('inbox-meta');

  // Update badge
  if (inbox.length > 0) {
    badge.textContent = inbox.length > 99 ? '99+' : inbox.length;
    badge.hidden = false;
  } else {
    badge.hidden = true;
  }

  // Update meta
  meta.textContent = `${inbox.length} ${inbox.length === 1 ? 'item' : 'itens'}`;

  // Render list
  if (inbox.length === 0) {
    container.innerHTML = '<div class="inbox-empty">Inbox vazio. Adicione itens abaixo.</div>';
  } else {
    container.innerHTML = inbox.map((item, i) => `
      <div class="inbox-item">
        <span class="inbox-item-text">${esc(item.text)}</span>
        <button class="inbox-item-delete" onclick="deleteInboxItem(${i})">
          <i data-lucide="trash-2" class="icon-sm"></i>
        </button>
      </div>
    `).join('');
  }

  lucide.createIcons();
}

function deleteInboxItem(index) {
  inbox.splice(index, 1);
  saveData();
  renderInbox();
}
window.deleteInboxItem = deleteInboxItem;

// ===== Wizard GTD =====
const WIZARD_QUESTIONS = {
  actionable: {
    icon: 'check-circle',
    text: 'Dá pra fazer isso?',
    options: [
      { label: 'Dá pra fazer', value: 'yes', color: 'primary', next: 'duration' },
      { label: 'Só ideia', value: 'no', color: 'secondary', next: 'someday' }
    ]
  },
  duration: {
    icon: 'zap',
    text: 'Leva menos de 2 minutos?',
    options: [
      { label: 'Sim, rápido', value: 'yes', color: 'primary', next: 'do-now' },
      { label: 'Não, demora', value: 'no', color: 'secondary', next: 'complexity' }
    ]
  },
  complexity: {
    icon: 'list',
    text: 'É uma coisa só ou várias etapas?',
    options: [
      { label: 'Uma coisa só', value: 'single', color: 'primary', next: 'when' },
      { label: 'Várias etapas (projeto)', value: 'project', color: 'accent', next: 'project' }
    ]
  },
  when: {
    icon: 'calendar',
    text: 'Quando?',
    options: [
      { label: 'Hoje', value: 'hoje', color: 'primary', next: 'context' },
      { label: 'Esta semana', value: 'semana', color: 'accent', next: 'context' },
      { label: 'Algum dia', value: 'algumdia', color: 'secondary', next: 'someday' },
      { label: 'Recorrente', value: 'recorrente', color: 'success', next: 'context' }
    ]
  },
  context: {
    icon: 'map-pin',
    text: 'Onde/como você faz isso?',
    options: [
      { label: '@agencia', value: 'agencia', icon: 'briefcase', color: 'primary', next: 'done' },
      { label: '@casa', value: 'casa', icon: 'home', color: 'primary', next: 'done' },
      { label: '@pessoal', value: 'pessoal', icon: 'user', color: 'primary', next: 'done' },
      { label: '@computador', value: 'computador', icon: 'monitor', color: 'primary', next: 'done' }
    ]
  }
};

function setupWizard() {
  document.getElementById('wizard-close').addEventListener('click', closeWizard);
  document.getElementById('wizard-skip').addEventListener('click', skipWizardItem);
}

function startWizard() {
  if (inbox.length === 0) {
    alert('Inbox vazio! Adicione itens primeiro.');
    return;
  }

  wizardIndex = 0;
  wizardDecisions = {};
  document.getElementById('wizard-overlay').classList.add('active');
  renderWizardQuestion('actionable');
}
window.startWizard = startWizard;

function closeWizard() {
  document.getElementById('wizard-overlay').classList.remove('active');
  renderInbox();
  renderDashboard();
}

function skipWizardItem() {
  wizardIndex++;
  if (wizardIndex >= inbox.length) {
    closeWizard();
    alert('Todos os itens processados!');
    return;
  }
  wizardDecisions = {};
  renderWizardQuestion('actionable');
}

function renderWizardQuestion(questionKey) {
  const item = inbox[wizardIndex];
  const question = WIZARD_QUESTIONS[questionKey];

  if (!item || !question) {
    closeWizard();
    return;
  }

  // Update progress
  const progress = ((wizardIndex + 1) / inbox.length) * 100;
  document.getElementById('wizard-progress').style.width = `${progress}%`;
  document.getElementById('wizard-counter').textContent = `Item ${wizardIndex + 1} de ${inbox.length}`;

  // Update item
  document.getElementById('wizard-item-title').textContent = item.text;

  // Update question
  const iconEl = document.getElementById('wizard-icon');
  iconEl.innerHTML = `<i data-lucide="${question.icon}"></i>`;
  document.getElementById('wizard-question-text').textContent = question.text;

  // Render options
  const optionsContainer = document.getElementById('wizard-options');
  optionsContainer.innerHTML = question.options.map(opt => `
    <button class="wizard-option wizard-option-${opt.color}" data-value="${opt.value}" data-next="${opt.next}">
      ${opt.icon ? `<i data-lucide="${opt.icon}" class="wizard-option-icon"></i>` : ''}
      <span>${opt.label}</span>
    </button>
  `).join('');

  // Bind clicks
  optionsContainer.querySelectorAll('.wizard-option').forEach(btn => {
    btn.addEventListener('click', () => handleWizardAnswer(questionKey, btn.dataset.value, btn.dataset.next));
  });

  lucide.createIcons();
}

function handleWizardAnswer(questionKey, value, next) {
  wizardDecisions[questionKey] = value;

  // Terminal states
  if (next === 'done') {
    processWizardItem();
    return;
  }

  if (next === 'someday') {
    processWizardItem('backlog');
    return;
  }

  if (next === 'do-now') {
    processWizardItem('urgente');
    return;
  }

  if (next === 'project') {
    processWizardItem('backlog');
    return;
  }

  // Continue to next question
  renderWizardQuestion(next);
}

function processWizardItem(forceType = null) {
  const item = inbox[wizardIndex];
  const decisions = wizardDecisions;

  let type = forceType;
  let context = decisions.context || null;

  if (!type) {
    // Determine type from decisions
    if (decisions.when === 'hoje') type = 'hoje';
    else if (decisions.when === 'semana') type = 'backlog';
    else if (decisions.when === 'recorrente') type = 'hoje';
    else type = 'backlog';
  }

  // Add to tasks
  tasks[type].push({
    title: item.text,
    context: context,
    done: false,
    createdAt: Date.now()
  });

  // Remove from inbox
  inbox.splice(wizardIndex, 1);
  saveData();

  // Move to next item
  if (wizardIndex >= inbox.length) {
    closeWizard();
    alert('Inbox processado! Tudo organizado.');
    return;
  }

  wizardDecisions = {};
  renderWizardQuestion('actionable');
}

// ===== Helpers =====
function esc(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
