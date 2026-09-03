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
  profileTabAvatar: document.getElementById('profileTabAvatar'),
  profileTabName: document.getElementById('profileTabName'),
  objectivesContainer: document.getElementById('objectivesContainer'),
  objectiveForm: document.getElementById('objectiveForm'),
  cancelGoal: document.getElementById('cancelGoal'),
  totalObjectives: document.getElementById('totalObjectives'),
  completedObjectives: document.getElementById('completedObjectives'),
  totalTopics: document.getElementById('totalTopics'),
  doneTopics: document.getElementById('doneTopics'),
  dashboardCompletion: document.getElementById('dashboardCompletion'),
  dashboardBars: document.getElementById('dashboardBars'),
  dashboardStatus: document.getElementById('dashboardStatus'),
  profileObjectiveTotal: document.getElementById('profileObjectiveTotal'),
  profileTopicTotal: document.getElementById('profileTopicTotal'),
  profileCompletionTotal: document.getElementById('profileCompletionTotal'),
  resetData: document.getElementById('resetData')
};

const dashboardView = document.getElementById('dashboard');
const profileView = document.getElementById('profileView');

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return structuredClone(emptyState);
  }

  try {
    const loadedState = JSON.parse(saved);
    loadedState.objectives = (loadedState.objectives || []).map((objective) => ({
      ...objective,
      topics: (objective.topics || []).map((topic) => ({
        ...topic,
        subtopics: topic.subtopics || []
      }))
    }));
    return loadedState;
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

function parseManualDateTime(dateValue, timeValue) {
  if (!dateValue && !timeValue) return '';
  if (!dateValue || !timeValue || !/^\d{4}-\d{2}-\d{2}$/.test(dateValue) || !/^\d{2}:\d{2}$/.test(timeValue)) return '';

  const [year, month, day] = dateValue.split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);
  const date = new Date(year, month - 1, day, hour, minute);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) return '';

  return `${dateValue}T${timeValue}`;
}

function clearDateTimeError(event) {
  if (!event.target.matches('.date-time-fields input')) return;

  const form = event.target.form;
  form.querySelectorAll('.date-time-fields input').forEach((field) => field.setCustomValidity(''));
  const error = form.querySelector('.date-time-error');
  if (error) {
    error.textContent = '';
    error.classList.remove('visible');
  }
}

function readManualDateTime(form, fieldNames) {
  const fields = fieldNames.map((name) => form.elements[name]);
  const values = fields.map((field) => field.value.trim());
  const dateTime = parseManualDateTime(...values);
  const hasInput = values.some(Boolean);
  const message = 'Enter a valid date and time.';
  const error = form.querySelector('.date-time-error');

  fields.forEach((field) => field.setCustomValidity(hasInput && !dateTime ? message : ''));
  if (error) {
    error.textContent = hasInput && !dateTime ? message : '';
    error.classList.toggle('visible', hasInput && !dateTime);
  }
  return dateTime;
}

function getObjectiveProgress(objective) {
  if (!objective.topics || objective.topics.length === 0) {
    return { percent: 0, done: 0, total: 0 };
  }

  const items = objective.topics.flatMap((topic) => [topic, ...(topic.subtopics || [])]);
  const total = items.length;
  const done = items.filter((item) => item.done).length;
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

  if (els.profileTabName) {
    els.profileTabName.textContent = nameValue || 'Profile';
  }

  const initials = nameValue
    ? nameValue
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('')
    : '--';

  if (els.profileAvatar) els.profileAvatar.textContent = initials;
  if (els.profileTabAvatar) els.profileTabAvatar.textContent = nameValue ? initials : 'P';

  const totalTopics = state.objectives.reduce((sum, obj) => {
    return sum + (obj.topics || []).reduce((topicSum, topic) => topicSum + 1 + (topic.subtopics?.length || 0), 0);
  }, 0);
  const doneTopics = state.objectives.reduce((sum, obj) => {
    return sum + (obj.topics || []).reduce((topicSum, topic) => {
      return topicSum + (topic.done ? 1 : 0) + (topic.subtopics || []).filter((subtopic) => subtopic.done).length;
    }, 0);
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

function renderDashboardOverview() {
  const allItems = state.objectives.flatMap((objective) => (objective.topics || []).flatMap((topic) => [topic, ...(topic.subtopics || [])]));
  const completedItems = allItems.filter((item) => item.done).length;
  const completion = allItems.length ? Math.round((completedItems / allItems.length) * 100) : 0;

  if (els.dashboardCompletion) els.dashboardCompletion.textContent = `${completion}%`;
  if (els.dashboardStatus) {
    els.dashboardStatus.textContent = allItems.length
      ? `${completedItems} of ${allItems.length} items completed across ${state.objectives.length} goals.`
      : 'Add your first topic to start tracking progress.';
  }

  if (els.dashboardBars) {
    els.dashboardBars.innerHTML = state.objectives.length
      ? state.objectives.map((objective) => {
          const progress = getObjectiveProgress(objective);
          return `
            <div class="dashboard-bar-row">
              <div class="dashboard-bar-label">
                <strong>${escapeHtml(objective.name)}</strong>
                <span>${progress.done}/${progress.total} items</span>
              </div>
              <div class="dashboard-progress-bar">
                <div style="width: ${progress.percent}%"></div>
              </div>
            </div>
          `;
        }).join('')
      : '<p class="muted-copy">Your goal progress will appear here.</p>';
  }
}

function getOpenDropdowns() {
  return new Set(
    els.objectivesContainer?.querySelectorAll('details[open][data-dropdown-key]')
      ? [...els.objectivesContainer.querySelectorAll('details[open][data-dropdown-key]')]
          .map((dropdown) => dropdown.dataset.dropdownKey)
      : []
  );
}

function restoreOpenDropdowns(openDropdowns) {
  openDropdowns.forEach((key) => {
    const dropdown = els.objectivesContainer?.querySelector(`[data-dropdown-key="${key}"]`);
    if (dropdown) dropdown.open = true;
  });
}

function renderObjectives() {
  if (!els.objectivesContainer) return;

  const openDropdowns = getOpenDropdowns();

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
                <div class="topic-group">
                  <label class="topic-item ${topic.done ? 'checked' : ''}">
                    <input type="checkbox" data-objective-id="${objective.id}" data-topic-id="${topic.id}" ${topic.done ? 'checked' : ''} />
                    <span class="topic-title">${escapeHtml(topic.name)}</span>
                    <span class="topic-date">${escapeHtml(formatDateTime(topic.goalDateTime))}</span>
                  </label>
                  <details class="subtopics-dropdown" data-dropdown-key="subtopics-${topic.id}">
                    <summary>Subtopics (${(topic.subtopics || []).length})</summary>
                    <div class="subtopics-list">
                      ${(topic.subtopics || []).length
                        ? (topic.subtopics || []).map((subtopic) => `
                          <label class="subtopic-item ${subtopic.done ? 'checked' : ''}">
                            <input type="checkbox" data-objective-id="${objective.id}" data-topic-id="${topic.id}" data-subtopic-id="${subtopic.id}" ${subtopic.done ? 'checked' : ''} />
                            <span>${escapeHtml(subtopic.name)}</span>
                          </label>
                        `).join('')
                        : '<div class="empty-state">No subtopics added yet.</div>'}
                    </div>
                    <form class="subtopic-form" data-objective-id="${objective.id}" data-topic-id="${topic.id}">
                      <input name="subtopicName" type="text" placeholder="Add a subtopic" aria-label="Subtopic name" required />
                      <button type="submit">Add</button>
                    </form>
                  </details>
                </div>
              `
            )
            .join('')
        : '<div class="empty-state">No topics added yet.</div>';

      return `
        <article class="objective-card">
          <details class="objective-dropdown" data-dropdown-key="objective-${objective.id}">
            <summary>${escapeHtml(objective.name)}</summary>
            <div class="objective-details">
              <div class="objective-header">
                <p>${escapeHtml(objective.notes || 'No notes added')}</p>
                <button class="delete-btn" type="button" data-objective-id="${objective.id}">Delete</button>
              </div>

              <div class="objective-goal">
                <span>🎯 Goal:</span>
                <strong>${escapeHtml(formatDateTime(objective.goalDateTime))}</strong>
              </div>

              <div class="progress-block">
                <div class="progress-meta">
                  <span>${progress.percent}% complete</span>
                  <span>${progress.done}/${progress.total} items</span>
                </div>
                <div class="progress-bar">
                  <div style="width: ${progress.percent}%"></div>
                </div>
              </div>

              <details class="topics-dropdown" data-dropdown-key="topics-${objective.id}">
                <summary>Topics (${topics.length})</summary>
                <div class="topics-list">${topicMarkup}</div>
              </details>

              <form class="topic-form" data-objective-id="${objective.id}">
                <label>
                  <span>Topic name</span>
                  <input name="topicName" type="text" placeholder="Enter topic name" required />
                </label>
                <label>
                  <span>Goal date & time</span>
                  <div class="date-time-fields">
                    <label>
                      <input name="topicDate" type="date" aria-label="Topic goal date" />
                    </label>
                    <label>
                      <input name="topicTime" type="time" aria-label="Topic goal time" />
                    </label>
                  </div>
                  <small class="date-time-error" role="alert"></small>
                </label>
                <button type="submit">Add topic</button>
              </form>
            </div>
          </details>
        </article>
      `;
    })
    .join('');

  restoreOpenDropdowns(openDropdowns);
}

function handleObjectiveSubmit(event) {
  event.preventDefault();

  const formData = new FormData(event.currentTarget);
  const objectiveName = (formData.get('objectiveName') || '').toString().trim();
  const notes = (formData.get('objectiveNotes') || '').toString().trim();
  const goalDateTime = readManualDateTime(event.currentTarget, ['objectiveDate', 'objectiveTime']);
  if (!event.currentTarget.checkValidity()) return;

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

function handleTopicSubmit(event, form) {
  event.preventDefault();

  const objectiveId = form.dataset.objectiveId;
  const formData = new FormData(form);
  const topicName = (formData.get('topicName') || '').toString().trim();
  const goalDateTime = readManualDateTime(form, ['topicDate', 'topicTime']);
  if (!form.checkValidity()) return;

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
    goalDateTime: goalDateTime || '',
    subtopics: []
  });

  form.reset();
  render();
}

function handleSubtopicSubmit(event, form) {
  event.preventDefault();

  const objective = state.objectives.find((item) => item.id === form.dataset.objectiveId);
  const topic = objective?.topics?.find((item) => item.id === form.dataset.topicId);
  const subtopicName = new FormData(form).get('subtopicName')?.toString().trim();
  if (!topic || !subtopicName || !form.checkValidity()) return;

  topic.subtopics = topic.subtopics || [];
  topic.subtopics.push({ id: createId('subtopic'), name: subtopicName, done: false });
  form.reset();
  render();
}

function handleCheckboxToggle(event) {
  if (!event.target.matches('input[type="checkbox"]')) return;

  const objectiveId = event.target.dataset.objectiveId;
  const topicId = event.target.dataset.topicId;
  const subtopicId = event.target.dataset.subtopicId;

  const objective = state.objectives.find((item) => item.id === objectiveId);
  if (!objective || !objective.topics) return;

  const topic = objective.topics.find((item) => item.id === topicId);
  if (!topic) return;

  const item = subtopicId ? (topic.subtopics || []).find((subtopic) => subtopic.id === subtopicId) : topic;
  if (!item) return;

  item.done = event.target.checked;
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
  renderDashboardOverview();
  renderObjectives();
}

function updateView() {
  const isProfile = window.location.hash === '#profile';
  dashboardView?.classList.toggle('active', !isProfile);
  profileView?.classList.toggle('active', isProfile);
}

// Event Listeners
if (els.profileName) els.profileName.addEventListener('input', handleProfileChange);
if (els.profileFocus) els.profileFocus.addEventListener('input', handleProfileChange);
if (els.objectiveForm) els.objectiveForm.addEventListener('submit', handleObjectiveSubmit);
if (els.cancelGoal) {
  els.cancelGoal.addEventListener('click', () => {
    els.objectiveForm?.reset();
    els.objectiveForm?.querySelectorAll('input, textarea').forEach((field) => field.setCustomValidity(''));
    const error = els.objectiveForm?.querySelector('.date-time-error');
    if (error) {
      error.textContent = '';
      error.classList.remove('visible');
    }
  });
}

if (els.objectivesContainer) {
  els.objectivesContainer.addEventListener('submit', (event) => {
    if (event.target.matches('.topic-form')) {
      handleTopicSubmit(event, event.target);
    } else if (event.target.matches('.subtopic-form')) {
      handleSubtopicSubmit(event, event.target);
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

window.addEventListener('hashchange', updateView);
document.addEventListener('input', clearDateTimeError);
render();
updateView();
