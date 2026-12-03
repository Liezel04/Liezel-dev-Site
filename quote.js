// Storage key and business WhatsApp contact number (international format without +)
const QUOTE_STORAGE_KEY = 'liezelDevQuoteSelection';
const WHATSAPP_NUMBER = '27826698531';

// Retrieve the current quote selection from localStorage
function getQuoteState() {
  try {
    const raw = localStorage.getItem(QUOTE_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return { packageName: '', extras: [] };
}

// Persist updated quote state and refresh UI components
function saveQuoteState(state) {
  localStorage.setItem(QUOTE_STORAGE_KEY, JSON.stringify(state));
  renderQuoteBar();
  syncButtonStates();
}

// Select a primary website package tier
function selectPackage(packageName, openEmailNow = false) {
  const state = getQuoteState();
  state.packageName = packageName;
  saveQuoteState(state);
  if (openEmailNow) {
    openPrefilledQuoteEmail();
  }
}

// Toggle an optional extra/add-on in or out of the quote list
function toggleExtra(extraName) {
  const state = getQuoteState();
  const idx = state.extras.indexOf(extraName);
  if (idx > -1) {
    state.extras.splice(idx, 1);
  } else {
    state.extras.push(extraName);
  }
  saveQuoteState(state);
}

// Reset all quote selections
function clearQuoteSelection() {
  saveQuoteState({ packageName: '', extras: [] });
}

// Assemble formatted email subject and message body from current selections
function buildQuoteMessageParts() {
  const state = getQuoteState();
  const chosenPkg = state.packageName || 'Not selected yet (Please advise)';
  const chosenExtras = state.extras.length
    ? state.extras.map(function (item) { return '- ' + item; }).join('\n')
    : '- None selected';

  const subject = state.packageName
    ? 'Website Quote Request: ' + state.packageName
    : 'Website Quote Request: Custom Add-Ons & Inquiry';

  const body =
    'Hi Liezel,\n\n' +
    'I would like to request an official quote for a custom website build with the following selection:\n\n' +
    'SELECTED PACKAGE:\n' +
    '- ' + chosenPkg + '\n\n' +
    'SELECTED EXTRAS / ADD-ONS:\n' +
    chosenExtras + '\n\n' +
    'Please let me know the next steps to get started.\n\n' +
    'Kind regards,';

  return { subject: subject, body: body };
}

// Open default mail client with pre-filled recipient, subject, and body
function openPrefilledQuoteEmail() {
  const parts = buildQuoteMessageParts();
  const emailTo = 'liezelgoosen9' + '@' + 'gmail.com';
  const mailtoUrl =
    'mailto:' + emailTo +
    '?subject=' + encodeURIComponent(parts.subject) +
    '&body=' + encodeURIComponent(parts.body);
  window.location.href = mailtoUrl;
}

// Open WhatsApp chat with pre-filled quote summary
function openPrefilledWhatsApp() {
  const parts = buildQuoteMessageParts();
  const waUrl = 'https://wa.me' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(parts.body);
  window.open(waUrl, '_blank', 'noopener');
}

// Copy full quote text to clipboard for manual pasting
function copyPrefilledQuote(btn) {
  const parts = buildQuoteMessageParts();
  const emailTo = 'liezelgoosen9' + '@' + 'gmail.com';
  const fullText = 'To: ' + emailTo + '\nSubject: ' + parts.subject + '\n\n' + parts.body;
  navigator.clipboard.writeText(fullText).then(function () {
    const original = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(function () {
      btn.textContent = original;
    }, 3000);
  });
}

// Update button labels and active styling across package and add-on cards
function syncButtonStates() {
  const state = getQuoteState();

  document.querySelectorAll('[data-select-package]').forEach(function (btn) {
    const pkg = btn.getAttribute('data-select-package');
    const isSelected = state.packageName === pkg;
    btn.textContent = isSelected ? 'Selected for Quote' : 'Select Package for Quote';
    btn.classList.toggle('btn-primary', isSelected);
    btn.classList.toggle('btn-secondary', !isSelected);
  });

  document.querySelectorAll('[data-toggle-extra]').forEach(function (btn) {
    const extra = btn.getAttribute('data-toggle-extra');
    const isAdded = state.extras.includes(extra);
    btn.textContent = isAdded ? 'Added to Quote (Remove)' : 'Add Extra to Quote';
    btn.classList.toggle('btn-primary', isAdded);
    btn.classList.toggle('btn-secondary', !isAdded);
  });
}

// Render or update the floating bottom Quote Summary bar
function renderQuoteBar() {
  const state = getQuoteState();
  let bar = document.getElementById('floatingQuoteBar');

  if (!state.packageName && state.extras.length === 0) {
    if (bar) bar.remove();
    return;
  }

  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'floatingQuoteBar';
    bar.style.cssText = [
      'position:fixed',
      'bottom:16px',
      'left:50%',
      'transform:translateX(-50%)',
      'z-index:1500',
      'width:94%',
      'max-width:1020px',
      'background:rgba(11,17,33,0.96)',
      'border:1.5px solid #38bdf8',
      'border-radius:18px',
      'padding:0.9rem 1.2rem',
      'box-shadow:0 18px 45px rgba(0,0,0,0.75)',
      'backdrop-filter:blur(12px)',
      'display:flex',
      'flex-wrap:wrap',
      'align-items:center',
      'justify-content:space-between',
      'gap:0.85rem',
      'color:#f8fafc',
      'font-family:"Plus Jakarta Sans",sans-serif'
    ].join(';');
    document.body.appendChild(bar);
  }

  const pkgLabel = state.packageName || 'No package selected yet';
  const extrasLabel = state.extras.length
    ? '+ ' + state.extras.length + ' Add-On' + (state.extras.length > 1 ? 's' : '') + ' (' + state.extras.join(', ') + ')'
    : 'No add-ons selected';

  bar.innerHTML =
    '<div style="flex:1; min-width:220px;">' +
      '<div style="font-size:0.74rem; font-weight:800; letter-spacing:0.08em; color:#38bdf8; text-transform:uppercase;">Your Quote Summary</div>' +
      '<div style="font-size:0.92rem; font-weight:700; color:#ffffff;">' + pkgLabel + '</div>' +
      '<div style="font-size:0.8rem; color:#cbd5e1;">' + extrasLabel + '</div>' +
    '</div>' +
    '<div style="display:flex; flex-wrap:wrap; gap:0.55rem; align-items:center;">' +
      '<button type="button" id="sendQuoteWaBtn" style="background:linear-gradient(135deg,#10b981,#059669); color:#fff; border:none; padding:0.6rem 1.1rem; border-radius:999px; font-weight:700; font-size:0.84rem; cursor:pointer;">Send via WhatsApp</button>' +
      '<button type="button" id="sendQuoteEmailBtn" style="background:linear-gradient(135deg,#38bdf8,#2563eb); color:#fff; border:none; padding:0.6rem 1.1rem; border-radius:999px; font-weight:700; font-size:0.84rem; cursor:pointer;">Send via Email</button>' +
      '<button type="button" id="copyQuoteEmailBtn" style="background:rgba(255,255,255,0.08); color:#f8fafc; border:1px solid rgba(56,189,248,0.4); padding:0.6rem 0.95rem; border-radius:999px; font-weight:700; font-size:0.82rem; cursor:pointer;">Copy Quote</button>' +
      '<button type="button" id="clearQuoteBtn" style="background:transparent; color:#94a3b8; border:none; padding:0.4rem 0.6rem; font-size:0.8rem; cursor:pointer; text-decoration:underline;">Clear</button>' +
    '</div>';

  document.getElementById('sendQuoteWaBtn').onclick = openPrefilledWhatsApp;
  document.getElementById('sendQuoteEmailBtn').onclick = openPrefilledQuoteEmail;
  document.getElementById('copyQuoteEmailBtn').onclick = function () {
    copyPrefilledQuote(this);
  };
  document.getElementById('clearQuoteBtn').onclick = clearQuoteSelection;
}

// Initialize floating quote bar and button states on page load
document.addEventListener('DOMContentLoaded', function () {
  renderQuoteBar();
  syncButtonStates();
});
