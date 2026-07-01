/**
 * Evaluate custom field validation for any form field.
 * User provides JS code that receives (value, formValues, get, format) and returns an error message or undefined.
 *
 * value: current field value
 * formValues: full form values
 * get(path): get value from formValues by path (e.g. get('otherField') or get('section.field'))
 * format(template, values): interpolate {{key}} placeholders (e.g. format('Min {{min}}', { min: 0 }))
 *
 * Return a string to show error, or undefined/empty to pass.
 * addFieldError(fieldPath, message, values?): add error on another field (e.g. cross-field validation).
 */
export function evaluateFieldValidation(code, value, formValues) {
  if (!code?.trim()) return undefined;

  const format = (template, values = {}) => {
    let result = String(template ?? '');
    for (const [key, val] of Object.entries(values)) { 
      result = result.replace(new RegExp(`\\{\\{${String(key)}\\}\\}`, 'g'), String(val ?? ''));
    }
    return result;
  };

  const errors = [];
  const addFieldError = (fieldPath, message, values) => {
    const msg = values && typeof values === 'object' && !Array.isArray(values)
      ? format(message, values)
      : String(message ?? '');
    const path = typeof fieldPath === 'string' ? [fieldPath] : Array.isArray(fieldPath) ? fieldPath : [String(fieldPath)];
    errors.push({ fieldPath: path, message: msg });
  };

  const get = (path) => {
    if (!formValues || !path) return undefined;
    const keys = typeof path === 'string' ? path.split('.') : path;
    let current = formValues;
    for (const k of keys) {
      current = current?.[k];
    }
    return current;
  };

  try {
    const fn = new Function(
      'value',
      'formValues',
      'get',
      'format',
      'addFieldError',
      code
    );
    const result = fn(value, formValues, get, format, addFieldError);
    const selfError = typeof result === 'string' && result.trim() ? result.trim() : undefined;
    return { selfError, fieldErrors: errors };
  } catch (e) {
    console.warn('Field validation error:', e);
    return { selfError: 'Validation error', fieldErrors: [] };
  }
}
