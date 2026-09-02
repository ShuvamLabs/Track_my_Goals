const STORAGE_KEY = 'study-profile-tracker';

const emptyState = {
  profileName: '',
  profileFocus: '',
  objectives: []
};

const state = loadState();

const els = {
  profileName: document.getElementById('profileName'),
  profileNameDisplay: document.getElementById('profileNameDisplay'),
  profileFocus: document.getElementById('profileFocus'),
  profileAvatar: document.getElementById('profileAvatar'),
  objectivesContainer: document.getElementById('objectivesContainer'),
  objectiveForm: document.getElementById('objectiveForm'),
  totalObjectives: document.getElementById('totalObjectives'),
  completedObjectives: document.getElementById('completedObjectives'),
  totalTopics: document.getElementById('totalTopics'),
  doneTopics: document.getElementById('doneTopics'),
  profileObjectiveTotal: document.getElementById('profileObjectiveTotal'),
  profileTopicTotal: document.getElementById('profileTopicTotal'),
  profileCompletionTotal: document.getElementById('profileCompletionTotal'),
  upcomingGoals: document.getElementById('upcomingGoals'),
  resetData: document.getElementById('resetData')
};

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return structuredClone(emptyState);
  }

  try {
    return JSON.parse(saved);
  } catch (error) {
    return structuredClone(emptyState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDateTime(value) {
  if (!value) return 'No goal set';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No goal set';

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

function getObjectiveProgress(objective) {
  if (!objective.topics || objective.topics.length === 0) {
    return { percent: 0, done: 0, total: 0 };
  }

  const total = objective.topics.length;
  const done = objective.topics.filter((topic) => topic.done).length;
  const percent = Math.round((done / total) * 100);

  return { percent, done, total };
}

function updateProfile() {
  const nameValue = state.profileName?.trim();
  const focusValue = state.profileFocus?.trim();

  if (els.profileName) els.profileName.value = nameValue || '';
  if (els.profileFocus) els.profileFocus.value = focusValue || '';
  
  if (els.profileNameDisplay) {
    els.profileNameDisplay.textContent = nameValue || 'Study Profile';
  }

  if (els.profileAvatar) {
    els.profileAvatar.textContent = nameValue
      ? nameValue
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part.charAt(0).toUpperCase())
          .join('')
      : '--';
  }

  const totalTopics = state.objectives.reduce((sum, obj) => sum + (obj.topics?.length || 0), 0);
  const doneTopics = state.objectives.reduce((sum, obj) => {
    return sum + (obj.topics?.filter((topic) => topic.done).length || 0);
  }, 0);
  const totalObjectives = state.objectives.length;
  const completedObjectives = state.objectives.filter((obj) => {
    const progress = getObjectiveProgress(obj);
    return progress.total > 0 && progress.done === progress.total;
  }).length;

  const overallPercentage = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0;

  if (els.totalObjectives) els.totalObjectives.textContent = String(totalObjectives);
  if (els.completedObjectives) els.completedObjectives.textContent = String(completedObjectives);
  if (els.totalTopics) els.totalTopics.textContent = String(totalTopics);
  if (els.doneTopics) els.doneTopics.textContent = String(doneTopics);
  if (els.profileObjectiveTotal) els.profileObjectiveTotal.textContent = String(totalObjectives);
  if (els.profileTopicTotal) els.profileTopicTotal.textContent = String(totalTopics);
  if (els.profileCompletionTotal) els.profileCompletionTotal.textContent = `${overallPercentage}%`;
}

function renderUpcomingGoals() {
  if (!els.upcomingGoals) return;

  const upcomingItems = [];

  state.objectives.forEach((obj) => {
    if (obj.goalDateTime) {
      upcomingItems.push({
        type: 'Objective',
        name: obj.name,
        date: obj.goalDateTime
      });
    }

    if (obj.topics && Array.isArray(obj.topics)) {
      obj.topics.forEach((topic) => {
        if (topic.goalDateTime) {
          upcomingItems.push({
            type: 'Topic',
            name: topic.name,
            date: topic.goalDateTime
          });
        }
      });
    }
  });

  upcomingItems.sort((a, b) => new Date(a.date) - new Date(b.date));

  if (upcomingItems.length === 0) {
    els.upcomingGoals.innerHTML = '<div class="goal-item"><strong>No goals set</strong><span>Add target completion dates to your objectives or topics to track them here.</span></div>';
    return;
  }

  const topItems = upcomingItems.slice(0, 4);
  els.upcomingGoals.innerHTML = topItems
    .map(
      (item) => `
        <div class="goal-item">
          <strong>${escapeHtml(item.type)}: ${escapeHtml(item.name)}</strong>
          <span>${escapeHtml(formatDateTime(item.date))}</span>
        </div>
      `
    )
    .join('');
}

function renderObjectives() {
  if (!els.objectivesContainer) return;

  if (!state.objectives.length) {
    els.objectivesContainer.innerHTML = '<div class="empty-state">No objectives added yet. Use the form above to create one.</div>';
    return;
  }

  els.objectivesContainer.innerHTML = state.objectives
    .map((objective) => {
      const progress = getObjectiveProgress(objective);
      const topics = objective.topics || [];
      const topicMarkup = topics && topics.length
        ? topics
            .map(
              (topic) => `
                <label class="topic-item ${topic.done ? 'checked' : ''}">
                  <input type="checkbox" data-objective-id="${objective.id}" data-topic-id="${topic.id}" ${topic.done ? 'checked' : ''} />
                  <span class="topic-title">${escapeHtml(topic.name)}</span>
                  <span class="topic-date">${escapeHtml(formatDateTime(topic.goalDateTime))}</span>
                </label>
              `
            )
            .join('')
        : '<div class="empty-state">No topics added yet.</div>';

      return `
        <article class="objective-card">
          <div class="objective-header">
            <div>
              <h3>${escapeHtml(objective.name)}</h3>
              <p>${escapeHtml(objective.notes || 'No notes added')}</p>
            </div>
            <button class="delete-btn" type="button" data-objective-id="${objective.id}">Delete</button>
          </div>

          <div class="objective-goal">
            <span>🎯 Goal:</span>
            <strong>${escapeHtml(formatDateTime(objective.goalDateTime))}</strong>
          </div>

          <div class="progress-block">
            <div class="progress-meta">
              <span>${progress.percent}% complete</span>
              <span>${progress.done}/${progress.total} topics</span>
            </div>
            <div class="progress-bar">
              <div style="width: ${progress.percent}%"></div>
            </div>
          </div>

          <div class="topics-list">${topicMarkup}</div>

          <form class="topic-form" data-objective-id="${objective.id}">
            <label>
              <span>Topic name</span>
              <input name="topicName" type="text" placeholder="Enter topic name" required />
            </label>
            <label>
              <span>Goal date & time</span>
              <input name="topicGoal" type="datetime-local" />
            </label>
            <button type="submit">Add topic</button>
          </form>
        </article>
      `;
    })
    .join('');
}

function handleObjectiveSubmit(event) {
  event.preventDefault();

  const formData = new FormData(event.currentTarget);
  const objectiveName = (formData.get('objectiveName') || '').toString().trim();
  const notes = (formData.get('objectiveNotes') || '').toString().trim();
  const goalDateTime = (formData.get('objectiveGoal') || '').toString().trim();

  if (!objectiveName) return;

  state.objectives.push({
    id: createId('objective'),
    name: objectiveName,
    notes: notes || '',
    goalDateTime: goalDateTime || '',
    topics: []
  });

  event.currentTarget.reset();
  render();
}

function handleTopicSubmit(event) {
  event.preventDefault();

  const objectiveId = event.currentTarget.dataset.objectiveId;
  const formData = new FormData(event.currentTarget);
  const topicName = (formData.get('topicName') || '').toString().trim();
  const goalDateTime = (formData.get('topicGoal') || '').toString().trim();

  if (!topicName) return;

  const objective = state.objectives.find((item) => item.id === objectiveId);
  if (!objective) return;

  if (!objective.topics) {
    objective.topics = [];
  }

  objective.topics.push({
    id: createId('topic'),
    name: topicName,
    done: false,
    goalDateTime: goalDateTime || ''
  });

  event.currentTarget.reset();
  render();
}

function handleCheckboxToggle(event) {
  if (!event.target.matches('input[type="checkbox"]')) return;

  const objectiveId = event.target.dataset.objectiveId;
  const topicId = event.target.dataset.topicId;

  const objective = state.objectives.find((item) => item.id === objectiveId);
  if (!objective || !objective.topics) return;

  const topic = objective.topics.find((item) => item.id === topicId);
  if (!topic) return;

  topic.done = event.target.checked;
  render();
}

function handleDeleteObjective(event) {
  const button = event.target.closest('[data-objective-id]');
  if (!button || !button.dataset.objectiveId) return;

  const objectiveId = button.dataset.objectiveId;
  state.objectives = state.objectives.filter((obj) => obj.id !== objectiveId);
  render();
}

function handleProfileChange() {
  if (els.profileName) state.profileName = els.profileName.value;
  if (els.profileFocus) state.profileFocus = els.profileFocus.value;
  render();
}

function render() {
  saveState();
  updateProfile();
  renderUpcomingGoals();
  renderObjectives();
}

// Event Listeners
if (els.profileName) els.profileName.addEventListener('input', handleProfileChange);
if (els.profileFocus) els.profileFocus.addEventListener('input', handleProfileChange);
if (els.objectiveForm) els.objectiveForm.addEventListener('submit', handleObjectiveSubmit);

if (els.objectivesContainer) {
  els.objectivesContainer.addEventListener('submit', (event) => {
    if (event.target.matches('.topic-form')) {
      handleTopicSubmit(event);
    }
  });

  els.objectivesContainer.addEventListener('change', handleCheckboxToggle);

  els.objectivesContainer.addEventListener('click', (event) => {
    if (event.target.matches('.delete-btn')) {
      handleDeleteObjective(event);
    }
  });
}

if (els.resetData) {
  els.resetData.addEventListener('click', () => {
    const shouldReset = window.confirm('This will clear all profile details, objectives, and topics. Continue?');
    if (!shouldReset) return;

    state.profileName = '';
    state.profileFocus = '';
    state.objectives = [];

    if (els.profileName) els.profileName.value = '';
    if (els.profileFocus) els.profileFocus.value = '';
    if (els.objectiveForm) els.objectiveForm.reset();

    localStorage.removeItem(STORAGE_KEY);
    render();
  });
}

render();