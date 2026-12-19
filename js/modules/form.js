import { qs, qsa } from '../utils.js';

const REQUIRED_MESSAGE = 'To pole jest wymagane.';
const INVALID_FORM_MESSAGE = 'Uzupełnij zaznaczone pola, aby wysłać zapytanie.';
const SUBMITTING_MESSAGE = 'Wysyłanie zapytania…';
const RECOVERY_MESSAGE = 'Nie można potwierdzić dostarczenia zapytania. Ponowna wysyłka może spowodować duplikat.';

// The message and the field's invalid state are one transition, so both are set here and cleared
// in clearError. The attribute is written before the describedby lookup returns, so the state stays
// synchronised with validity even for a field that carries no message target.
const showError = (field, message) => {
  field.setAttribute('aria-invalid', 'true');
  const errorId = field.getAttribute('aria-describedby');
  if (!errorId) return;
  const errorEl = document.getElementById(errorId);
  if (errorEl) {
    errorEl.textContent = message;
  }
};

const clearError = (field) => {
  field.removeAttribute('aria-invalid');
  const errorId = field.getAttribute('aria-describedby');
  if (!errorId) return;
  const errorEl = document.getElementById(errorId);
  if (errorEl) {
    errorEl.textContent = '';
  }
};

const syncValidity = (field) => {
  if (field.required && (field.type === 'text' || field.type === 'textarea')) {
    // Keep native valueMissing for empty values and validate whitespace without changing the input.
    const isWhitespaceOnly = field.value !== '' && field.value.trim() === '';
    field.setCustomValidity(isWhitespaceOnly ? REQUIRED_MESSAGE : '');
  }

  return field.validity;
};

export const initForm = () => {
  const form = qs('[data-contact-form]');
  if (!form || form.dataset.initialized === 'true') return;

  const packageSelect = qs('select[name="package"]', form);
  const requestedPackage = new URLSearchParams(window.location.search).get('package');
  const [navigation] = window.performance?.getEntriesByType?.('navigation') ?? [];
  // Leave the browser's restored selection intact, including the empty option.
  if (
    navigation?.type !== 'back_forward' &&
    packageSelect &&
    qsa('option', packageSelect).some((option) => option.value !== '' && option.value === requestedPackage)
  ) {
    packageSelect.value = requestedPackage;
  }

  const status = qs('[data-form-status]', form);
  const submitButton = qs('button[type="submit"]', form);
  const recoveryButton = qs('[data-form-recovery]', form);
  const submitLabel = submitButton?.textContent;
  const fields = qsa('[data-validate]', form);
  let isSubmitting = false;
  form.setAttribute('novalidate', '');

  const validateField = (field) => {
    const validity = syncValidity(field);
    if (validity.valid) {
      clearError(field);
      return true;
    }

    if (validity.valueMissing || (validity.customError && field.validationMessage === REQUIRED_MESSAGE)) {
      showError(field, REQUIRED_MESSAGE);
    } else if (validity.typeMismatch && field.type === 'email') {
      showError(field, 'Podaj poprawny adres e-mail, np. anna@example.com.');
    } else if (validity.typeMismatch) {
      showError(field, 'Wprowadź poprawny format.');
    } else if (
      (validity.rangeUnderflow || validity.rangeOverflow) &&
      field.type === 'number' &&
      field.min &&
      field.max
    ) {
      showError(field, `Podaj liczbę gości od ${field.min} do ${field.max}.`);
    } else {
      showError(field, 'Sprawdź poprawność pola.');
    }

    return false;
  };

  fields.forEach((field) => {
    field.addEventListener('blur', () => validateField(field));
    field.addEventListener('input', () => {
      if (!syncValidity(field).valid) return;

      clearError(field);
      if (status?.textContent === INVALID_FORM_MESSAGE && fields.every((candidate) => syncValidity(candidate).valid)) {
        status.textContent = '';
      }
    });
  });

  form.addEventListener('submit', (event) => {
    if (isSubmitting) {
      event.preventDefault();
      return;
    }

    let firstInvalid = null;

    fields.forEach((field) => {
      const isValid = validateField(field);
      if (!isValid && !firstInvalid) {
        firstInvalid = field;
      }
    });

    if (firstInvalid) {
      event.preventDefault();
      if (status) {
        status.textContent = INVALID_FORM_MESSAGE;
      }
      firstInvalid.focus();
      return;
    }

    isSubmitting = true;
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = SUBMITTING_MESSAGE;
    }
    if (status) {
      status.textContent = SUBMITTING_MESSAGE;
    }
    if (recoveryButton) recoveryButton.hidden = false;
  });

  const resetSubmission = () => {
    isSubmitting = false;
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = submitLabel;
    }
    if (recoveryButton) recoveryButton.hidden = true;
  };

  recoveryButton?.addEventListener('click', () => {
    if (!isSubmitting) return;

    window.stop();
    resetSubmission();
    if (status) {
      status.textContent = RECOVERY_MESSAGE;
      status.focus();
    }
  });

  window.addEventListener('pageshow', (event) => {
    // The initial pageshow can arrive after a submission has already started.
    if (isSubmitting && !event.persisted) return;

    if (isSubmitting && status) status.textContent = '';
    resetSubmission();
  });

  form.dataset.initialized = 'true';
};
