const form = document.querySelector('#registration-form');
const nameInput = document.querySelector('#name');
const phoneInput = document.querySelector('#phone');
const button = form.querySelector('button[type="submit"]');
const status = document.querySelector('#form-status');
const telegram = 'https://t.me/ainur_ahmetova_bot?start=684585586a01389b2c02b3ee';
let request;

for (const field of [nameInput, phoneInput]) {
  field.addEventListener('input', () => {
    field.setCustomValidity('');
    status.hidden = true;
  });
}

function normalizedPhone(input) {
  if (!/^\+?[\d\s()-]+$/.test(input)) return '';
  const digits = input.replace(/\D/g, '');
  if (!input.startsWith('+') && digits.length === 10) return '+7' + digits;
  if (!input.startsWith('+') && /^8\d{10}$/.test(digits)) return '+7' + digits.slice(1);
  return /^[1-9]\d{9,14}$/.test(digits) ? '+' + digits : '';
}

function setStatus(message) {
  status.textContent = message;
  status.hidden = false;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (button.disabled) return;

  const name = nameInput.value.trim().replace(/\s+/g, ' ');
  const phone = normalizedPhone(phoneInput.value.trim());
  if (!/^[\p{L}][\p{L}\p{M} .’'-]{1,79}$/u.test(name)) {
    nameInput.setCustomValidity('Проверьте, пожалуйста, имя');
    nameInput.reportValidity();
    return;
  }
  if (!phone) {
    phoneInput.setCustomValidity('Введите полный номер телефона, например +7 700 000 00 00');
    phoneInput.reportValidity();
    return;
  }
  if (!request || request.name !== name || request.phone !== phone) {
    request = { name, phone, id: crypto.randomUUID() };
  }

  button.disabled = nameInput.readOnly = phoneInput.readOnly = true;
  setStatus('Сохраняем вашу заявку…');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);

  try {
    const body = new URLSearchParams({
      name, phone, request_id: request.id, company: form.elements.company?.value ?? ''
    });
    const response = await fetch(form.dataset.registrationEndpoint, {
      method: 'POST', body, signal: controller.signal, credentials: 'omit'
    });
    if (response.status === 409) request = undefined;
    if (!response.ok || (await response.json()).ok !== true) throw new Error('Registration not saved');

    setStatus('Заявка сохранена. Открываем Telegram…');
    const fallback = document.createElement('a');
    fallback.href = telegram;
    fallback.textContent = 'Открыть бота';
    status.append(' ', fallback);
    window.location.assign(telegram);
  } catch {
    setStatus('Не удалось подтвердить сохранение заявки. Попробуйте отправить её ещё раз');
    button.disabled = nameInput.readOnly = phoneInput.readOnly = false;
    status.focus();
  } finally {
    clearTimeout(timer);
  }
});
