import { qs, qsa } from '../utils.js';

const REQUIRED_MESSAGE = 'To pole jest wymagane.';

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
  if (
    packageSelect &&
    qsa('option', packageSelect).some((option) => option.value !== '' && option.value === requestedPackage)
  ) {
    packageSelect.value = requestedPackage;
  }

  const status = qs('[data-form-status]', form);
  const fields = qsa('[data-validate]', form);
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
      if (status?.textContent && fields.every((candidate) => syncValidity(candidate).valid)) {
        status.textContent = '';
      }
    });
  });

  form.addEventListener('submit', (event) => {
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
        status.textContent = 'Uzupełnij zaznaczone pola, aby wysłać zapytanie.';
      }
      firstInvalid.focus();
      return;
    }

    if (status?.textContent) {
      status.textContent = '';
    }
  });

  form.dataset.initialized = 'true';
};
