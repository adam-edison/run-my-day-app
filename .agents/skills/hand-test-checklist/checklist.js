const { ticket, version } = document.body.dataset;
const key = `hand-test-${ticket}-${version}`;
const saved = JSON.parse(localStorage.getItem(key) || '{}');
const sections = [...document.querySelectorAll('section')];
const screenshotsByCase = {};
const screenshotViewer = createScreenshotViewer();

function save() {
  const state = {};
  sections.forEach(section => {
    state[section.dataset.case] = {
      result: section.className,
      notes: section.querySelector('textarea').value,
      screenshots: screenshotsByCase[section.dataset.case],
    };
  });
  localStorage.setItem(key, JSON.stringify(state));
  const done = sections.filter(section => section.className).length;
  const status = `${done} of ${sections.length} test cases checked`;
  document.getElementById('status').textContent = status;
}

function findPastedImage(pasteEvent) {
  const pastedFiles = [...pasteEvent.clipboardData.files];
  return pastedFiles.find(file => file.type.startsWith('image/'));
}

async function uploadScreenshot(imageFile) {
  const uploadUrl = `/screenshots?ticket=${encodeURIComponent(ticket)}`;
  const response = await fetch(uploadUrl, { method: 'POST', body: imageFile });
  const savedScreenshot = await response.json();
  return savedScreenshot.fileName;
}

function createScreenshotViewer() {
  const viewer = document.createElement('dialog');
  viewer.id = 'screenshot-viewer';
  viewer.setAttribute('closedby', 'any');
  viewer.append(document.createElement('img'));
  viewer.addEventListener('click', () => viewer.close());
  document.body.append(viewer);
  return viewer;
}

function openScreenshotViewer(fileName) {
  const viewerImage = screenshotViewer.querySelector('img');
  viewerImage.src = `/screenshots/${fileName}`;
  viewerImage.alt = `Full screenshot ${fileName}`;
  screenshotViewer.showModal();
}

function updateScrollButtonVisibility(screenshotRow) {
  const screenshots = screenshotRow.querySelector('.screenshots');
  const isOverflowing = screenshots.scrollWidth > screenshots.clientWidth;
  screenshotRow.dataset.overflow = String(isOverflowing);
}

function scrollScreenshots(screenshotRow, direction) {
  const screenshots = screenshotRow.querySelector('.screenshots');
  screenshots.scrollBy({ left: direction * screenshots.clientWidth, behavior: 'smooth' });
}

function createScrollButton(screenshotRow, { label, text, direction }) {
  const scrollButton = document.createElement('button');
  scrollButton.type = 'button';
  scrollButton.className = 'scroll-screenshots';
  scrollButton.textContent = text;
  scrollButton.setAttribute('aria-label', label);
  scrollButton.addEventListener('click', () => scrollScreenshots(screenshotRow, direction));
  return scrollButton;
}

function createScreenshotRow() {
  const screenshotRow = document.createElement('div');
  screenshotRow.className = 'screenshot-row';
  screenshotRow.dataset.overflow = 'false';
  const screenshots = document.createElement('div');
  screenshots.className = 'screenshots';
  const previousButton = createScrollButton(screenshotRow, {
    label: 'Previous screenshots',
    text: '<',
    direction: -1,
  });
  const nextButton = createScrollButton(screenshotRow, {
    label: 'Next screenshots',
    text: '>',
    direction: 1,
  });
  screenshotRow.append(previousButton, screenshots, nextButton);
  const sizeObserver = new ResizeObserver(() => updateScrollButtonVisibility(screenshotRow));
  sizeObserver.observe(screenshots);
  return screenshotRow;
}

async function removeScreenshot({ section, fileName, thumbnail }) {
  await fetch(`/screenshots/${encodeURIComponent(fileName)}`, { method: 'DELETE' });
  const caseNumber = section.dataset.case;
  screenshotsByCase[caseNumber] = screenshotsByCase[caseNumber].filter(name => name !== fileName);
  save();
  const screenshotRow = thumbnail.closest('.screenshot-row');
  thumbnail.remove();
  updateScrollButtonVisibility(screenshotRow);
}

function createRemoveButton({ section, fileName, thumbnail }) {
  const removeButton = document.createElement('button');
  removeButton.type = 'button';
  removeButton.className = 'remove-screenshot';
  removeButton.textContent = '×';
  removeButton.setAttribute('aria-label', `Remove screenshot ${fileName}`);
  removeButton.addEventListener('click', () => removeScreenshot({ section, fileName, thumbnail }));
  return removeButton;
}

function showScreenshot(section, fileName) {
  const screenshotRow = section.querySelector('.screenshot-row');
  const image = document.createElement('img');
  image.src = `/screenshots/${fileName}`;
  image.alt = `Screenshot ${fileName}`;
  image.addEventListener('click', () => openScreenshotViewer(fileName));
  image.addEventListener('load', () => updateScrollButtonVisibility(screenshotRow));
  const thumbnail = document.createElement('div');
  thumbnail.className = 'thumbnail';
  thumbnail.append(image, createRemoveButton({ section, fileName, thumbnail }));
  screenshotRow.querySelector('.screenshots').append(thumbnail);
  updateScrollButtonVisibility(screenshotRow);
}

async function attachPastedScreenshot(pasteEvent, section) {
  const imageFile = findPastedImage(pasteEvent);
  if (!imageFile) return;
  pasteEvent.preventDefault();
  const fileName = await uploadScreenshot(imageFile);
  screenshotsByCase[section.dataset.case].push(fileName);
  save();
  showScreenshot(section, fileName);
}

function toggleResult(section, result) {
  section.className = section.className === result ? '' : result;
  save();
}

sections.forEach(section => {
  const state = saved[section.dataset.case] || {};
  const textarea = section.querySelector('textarea');
  section.className = state.result ?? (section.dataset.passedEarlier ? 'passed' : '');
  textarea.value = state.notes || '';
  screenshotsByCase[section.dataset.case] = state.screenshots || [];
  textarea.before(createScreenshotRow());
  screenshotsByCase[section.dataset.case].forEach(fileName => showScreenshot(section, fileName));
  section.querySelector('.pass').onclick = () => toggleResult(section, 'passed');
  section.querySelector('.fail').onclick = () => toggleResult(section, 'failed');
  textarea.oninput = save;
  textarea.addEventListener('paste', pasteEvent => attachPastedScreenshot(pasteEvent, section));
});
save();

async function copyText(text) {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.append(field);
  field.select();
  field.setSelectionRange(0, text.length);
  document.execCommand('copy');
  field.remove();
}

document.querySelectorAll('.copy').forEach(button => {
  button.onclick = async () => {
    await copyText(button.previousElementSibling.textContent);
    button.textContent = 'Copied';
    setTimeout(() => (button.textContent = 'Copy'), 1500);
  };
});

document.getElementById('submit').onclick = async () => {
  const results = sections.map(section => ({
    step: section.dataset.case,
    result: section.className || 'not checked',
    notes: section.querySelector('textarea').value,
    screenshots: screenshotsByCase[section.dataset.case],
  }));
  const body = JSON.stringify(results);
  const response = await fetch(`/results/${ticket}`, { method: 'POST', body });
  document.getElementById('status').textContent = response.ok ? 'Sent to Claude' : 'Could not send';
};
