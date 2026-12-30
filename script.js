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
  dashboardRingValue: document.getElementById('dashboardRingValue'),
  dashboardGoalsRing: document.getElementById('dashboardGoalsRing'),
  dashboardGoalsLegend: document.getElementById('dashboardGoalsLegend'),
  dashboardGoalCards: document.getElementById('dashboardGoalCards'),
  dashboardStatus: document.getElementById('dashboardStatus'),
  profileObjectiveTotal: document.getElementById('profileObjectiveTotal'),
  profileTopicTotal: document.getElementById('profileTopicTotal'),
  profileCompletionTotal: document.getElementById('profileCompletionTotal'),
  resetData: document.getElementById('resetData')
};

const dashboardView = document.getElementById('dashboard');
const goalsView = document.getElementById('goalsView');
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

function formatDate(value) {
  if (!value) return '';
  const dateValue = String(value).split('T')[0];
  const date = new Date(`${dateValue}T00:00:00`);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(date);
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

function getTopicProgress(topic) {
  const items = [topic, ...(topic.subtopics || [])];
  const done = items.filter((item) => item.done).length;
  return { done, total: items.length };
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
  const ringColors = ['#D4FF33', '#B5E34A', '#8FCB6B', '#68B99B', '#7295AE', '#9C88C7'];

  if (els.dashboardCompletion) els.dashboardCompletion.textContent = `${completion}% Overall`;
  if (els.dashboardRingValue) els.dashboardRingValue.textContent = String(allItems.length);
  if (els.dashboardGoalsRing) {
    let progress = 0;
    const segments = state.objectives.flatMap((objective, index) => {
      const { total } = getObjectiveProgress(objective);
      if (!total || !allItems.length) return [];
      const start = progress;
      progress += (total / allItems.length) * 100;
      const separator = Math.min(1.2, (progress - start) * 0.12);
      const colorEnd = progress - separator;
      return [
        `${ringColors[index % ringColors.length]} ${start}% ${colorEnd}%`,
        `#111718 ${colorEnd}% ${progress}%`
      ];
    });
    els.dashboardGoalsRing.style.background = segments.length
      ? `conic-gradient(${segments.join(', ')})`
      : '#26302e';
    els.dashboardGoalsRing.setAttribute('aria-label', `${allItems.length} total steps across ${state.objectives.length} goals`);
  }
  if (els.dashboardGoalsLegend) {
    els.dashboardGoalsLegend.innerHTML = state.objectives.length
      ? state.objectives.map((objective, index) => `
          <span title="${escapeHtml(objective.name)}">
            <i class="legend-swatch" style="--goal-color: ${ringColors[index % ringColors.length]}"></i>
            <span class="legend-goal-name">${escapeHtml(objective.name)}</span>
            <small>${getObjectiveProgress(objective).total}</small>
          </span>
        `).join('')
      : '<span class="goals-legend-empty">No saved goals</span>';
  }
  if (els.dashboardStatus) {
    els.dashboardStatus.textContent = `${completedItems} of ${allItems.length} items completed across ${state.objectives.length} goals`;
  }

  if (els.dashboardGoalCards) {
    const visibleGoals = state.objectives;
    els.dashboardGoalCards.innerHTML = visibleGoals.length
      ? visibleGoals.map((objective) => {
          const progress = getObjectiveProgress(objective);
          return `
            <a class="dashboard-goal-card" href="#checklist-${objective.id}" aria-label="Open ${escapeHtml(objective.name)} checklist, ${progress.done} of ${progress.total} steps complete">
              <div class="goal-card-heading">
                <h3>${escapeHtml(objective.name)}</h3>
                <span class="goal-card-topline"><span>${progress.done}/${progress.total} steps</span><span aria-hidden="true">·</span><strong>${progress.percent}%</strong></span>
              </div>
              <div class="goal-card-progress"><span style="width: ${progress.percent}%"></span></div>
              <span class="goal-card-chevron" aria-hidden="true">&rsaquo;</span>
            </a>
          `;
        }).join('')
      : '<div class="empty-state">No goals yet. Open Goals to add your first one.</div>';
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
                  <div class="topic-item ${topic.done ? 'checked' : ''}">
                    <input type="checkbox" data-objective-id="${objective.id}" data-topic-id="${topic.id}" ${topic.done ? 'checked' : ''} />
                    <span class="topic-title">${escapeHtml(topic.name)}${topic.goalDate ? `<small class="item-date">${escapeHtml(formatDate(topic.goalDate))}</small>` : ''}</span>
                    <form class="inline-edit-form edit-topic-form" data-objective-id="${objective.id}" data-topic-id="${topic.id}" hidden>
                      <input name="editTopicName" type="text" value="${escapeHtml(topic.name)}" aria-label="Topic name" required />
                      <input name="editTopicDate" type="date" value="${escapeHtml(topic.goalDate || '')}" aria-label="Topic target date" />
                      <button type="submit">Save</button>
                      <button type="button" class="cancel-inline-edit">Cancel</button>
                    </form>
                    <span class="item-actions">
                      <button class="edit-btn" type="button" data-edit-topic-id="${topic.id}" data-objective-id="${objective.id}">Edit</button>
                      <button class="delete-btn compact-delete-btn" type="button" data-delete-topic-id="${topic.id}" data-objective-id="${objective.id}">Delete</button>
                    </span>
                  </div>
                  <details class="subtopics-dropdown" data-dropdown-key="subtopics-${topic.id}">
                    <summary>Subtopics (${(topic.subtopics || []).length})</summary>
                    <div class="subtopics-list">
                      ${(topic.subtopics || []).length
                        ? (topic.subtopics || []).map((subtopic) => `
                          <div class="subtopic-item ${subtopic.done ? 'checked' : ''}">
                            <input type="checkbox" data-objective-id="${objective.id}" data-topic-id="${topic.id}" data-subtopic-id="${subtopic.id}" ${subtopic.done ? 'checked' : ''} />
                            <span>${escapeHtml(subtopic.name)}</span>
                            <form class="inline-edit-form edit-subtopic-form" data-objective-id="${objective.id}" data-topic-id="${topic.id}" data-subtopic-id="${subtopic.id}" hidden>
                              <input name="editSubtopicName" type="text" value="${escapeHtml(subtopic.name)}" aria-label="Subtopic name" required />
                              <button type="submit">Save</button>
                              <button type="button" class="cancel-inline-edit">Cancel</button>
                            </form>
                            <span class="item-actions">
                              <button class="edit-btn" type="button" data-edit-subtopic-id="${subtopic.id}" data-objective-id="${objective.id}" data-topic-id="${topic.id}">Edit</button>
                              <button class="delete-btn compact-delete-btn" type="button" data-delete-subtopic-id="${subtopic.id}" data-objective-id="${objective.id}" data-topic-id="${topic.id}">Delete</button>
                            </span>
                          </div>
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
                <form class="inline-edit-form edit-objective-form" data-objective-id="${objective.id}" hidden>
                  <input name="editObjectiveName" type="text" value="${escapeHtml(objective.name)}" aria-label="Goal name" required />
                  <input name="editObjectiveDate" type="date" value="${escapeHtml(objective.goalDate || objective.goalDateTime?.split('T')[0] || '')}" aria-label="Goal target date" />
                  <button type="submit">Save</button>
                  <button type="button" class="cancel-inline-edit">Cancel</button>
                </form>
                <span class="item-actions">
                  <button class="edit-btn" type="button" data-edit-objective-id="${objective.id}">Edit goal</button>
                  <button class="delete-btn" type="button" data-delete-objective-id="${objective.id}">Delete</button>
                </span>
              </div>
              ${objective.goalDate || objective.goalDateTime ? `<div class="objective-date">Target date: ${escapeHtml(formatDate(objective.goalDate || objective.goalDateTime))}</div>` : ''}

              <div class="progress-block">
                <div class="progress-meta">
                  <span>${progress.percent}% complete</span>
                  <span>${progress.done}/${progress.total} items</span>
                </div>
                <div class="progress-bar">
                  <div style="width: ${progress.percent}%"></div>
                </div>
              </div>

              <details class="topics-dropdown" id="checklist-${objective.id}" data-dropdown-key="topics-${objective.id}">
                <summary>Topics (${topics.length})</summary>
                <div class="topics-list">${topicMarkup}</div>
              </details>

              <form class="topic-form" data-objective-id="${objective.id}">
                <label>
                  <span>Topic name</span>
                  <input name="topicName" type="text" placeholder="Enter topic name" required />
                </label>
                <label>
                  <span>Target date</span>
                  <input name="topicDate" type="date" aria-label="Topic target date" />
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
  const goalDate = (formData.get('objectiveDate') || '').toString();
  if (!objectiveName) return;

  state.objectives.push({
    id: createId('objective'),
    name: objectiveName,
    notes: notes || '',
    goalDate,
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
  const goalDate = (formData.get('topicDate') || '').toString();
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
    goalDate,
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
  const objectiveId = event.target.closest('[data-delete-objective-id]')?.dataset.deleteObjectiveId;
  if (!objectiveId || !window.confirm('Delete this goal and all of its topics?')) return;
  state.objectives = state.objectives.filter((obj) => obj.id !== objectiveId);
  render();
}

function findTopic(objectiveId, topicId) {
  const objective = state.objectives.find((item) => item.id === objectiveId);
  return { objective, topic: objective?.topics?.find((item) => item.id === topicId) };
}

function handleItemAction(event) {
  const button = event.target.closest('button');
  if (!button) return;
  const objectiveId = button.dataset.objectiveId;

  if (button.dataset.editObjectiveId) {
    const objective = state.objectives.find((item) => item.id === button.dataset.editObjectiveId);
    if (!objective) return;
    const form = button.closest('.objective-header')?.querySelector('.edit-objective-form');
    if (form) form.hidden = false;
    button.closest('.objective-header')?.querySelector('.edit-objective-form input')?.focus();
    return;
  }

  if (button.dataset.deleteTopicId || button.dataset.editTopicId) {
    const topicId = button.dataset.deleteTopicId || button.dataset.editTopicId;
    const { objective, topic } = findTopic(objectiveId, topicId);
    if (!objective || !topic) return;
    if (button.dataset.deleteTopicId) {
      if (!window.confirm('Delete this topic and its subtopics?')) return;
      objective.topics = objective.topics.filter((item) => item.id !== topicId);
      render();
    } else {
      const form = button.closest('.topic-item')?.querySelector('.edit-topic-form');
      if (form) form.hidden = false;
      button.closest('.topic-item')?.querySelector('.edit-topic-form input')?.focus();
    }
    return;
  }

  if (button.dataset.deleteSubtopicId || button.dataset.editSubtopicId) {
    const subtopicId = button.dataset.deleteSubtopicId || button.dataset.editSubtopicId;
    const { topic } = findTopic(objectiveId, button.dataset.topicId);
    const subtopic = topic?.subtopics?.find((item) => item.id === subtopicId);
    if (!subtopic) return;
    if (button.dataset.deleteSubtopicId) {
      if (!window.confirm('Delete this subtopic?')) return;
      topic.subtopics = topic.subtopics.filter((item) => item.id !== subtopic.id);
      render();
    } else {
      const form = button.closest('.subtopic-item')?.querySelector('.edit-subtopic-form');
      if (form) form.hidden = false;
      button.closest('.subtopic-item')?.querySelector('.edit-subtopic-form input')?.focus();
    }
    return;
  }
}

function handleInlineEditSubmit(event, form) {
  event.preventDefault();
  const formData = new FormData(form);

  if (form.matches('.edit-objective-form')) {
    const objective = state.objectives.find((item) => item.id === form.dataset.objectiveId);
    const name = formData.get('editObjectiveName')?.toString().trim();
    if (!objective || !name) return;
    objective.name = name;
    objective.goalDate = formData.get('editObjectiveDate')?.toString() || '';
  } else if (form.matches('.edit-topic-form')) {
    const { topic } = findTopic(form.dataset.objectiveId, form.dataset.topicId);
    const name = formData.get('editTopicName')?.toString().trim();
    if (!topic || !name) return;
    topic.name = name;
    topic.goalDate = formData.get('editTopicDate')?.toString() || '';
  } else {
    const { topic } = findTopic(form.dataset.objectiveId, form.dataset.topicId);
    const subtopic = topic?.subtopics?.find((item) => item.id === form.dataset.subtopicId);
    const name = formData.get('editSubtopicName')?.toString().trim();
    if (!subtopic || !name) return;
    subtopic.name = name;
  }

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
  const hash = window.location.hash.slice(1);
  const checklistTarget = hash.startsWith('checklist-') ? document.getElementById(hash) : null;
  const view = checklistTarget ? 'goals' : hash || 'dashboard';
  dashboardView?.classList.toggle('active', view === 'dashboard');
  goalsView?.classList.toggle('active', view === 'goals');
  profileView?.classList.toggle('active', view === 'profile');
  document.body.classList.toggle('dashboard-active', view === 'dashboard');
  document.querySelectorAll('.nav-link').forEach((link) => link.classList.toggle('active', link.getAttribute('href') === `#${view}`));
  if (checklistTarget) {
    const objectiveDetails = checklistTarget.closest('.objective-dropdown');
    if (objectiveDetails) objectiveDetails.open = true;
    checklistTarget.open = true;
    requestAnimationFrame(() => checklistTarget.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
}

// Event Listeners
if (els.profileName) els.profileName.addEventListener('input', handleProfileChange);
if (els.profileFocus) els.profileFocus.addEventListener('input', handleProfileChange);
if (els.objectiveForm) els.objectiveForm.addEventListener('submit', handleObjectiveSubmit);
if (els.cancelGoal) {
  els.cancelGoal.addEventListener('click', () => {
    els.objectiveForm?.reset();
  });
}

if (els.objectivesContainer) {
  els.objectivesContainer.addEventListener('submit', (event) => {
    if (event.target.matches('.edit-objective-form, .edit-topic-form, .edit-subtopic-form')) {
      handleInlineEditSubmit(event, event.target);
    } else if (event.target.matches('.topic-form')) {
      handleTopicSubmit(event, event.target);
    } else if (event.target.matches('.subtopic-form')) {
      handleSubtopicSubmit(event, event.target);
    }
  });

  els.objectivesContainer.addEventListener('change', handleCheckboxToggle);

  els.objectivesContainer.addEventListener('click', (event) => {
    if (event.target.matches('.cancel-inline-edit')) {
      event.target.closest('form').hidden = true;
      return;
    }
    if (event.target.matches('.delete-btn')) handleDeleteObjective(event);
    handleItemAction(event);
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
render();
updateView();
