/**
 * Evaluate custom table validation.
 * User provides JS code that receives (rows, formValues, columns, addError, addFieldError, get, format) and can add errors.
 *
 * rows: array of row objects { colKey: value, ... }
 * formValues: full form values
 * columns: table column configs [{ key, label, type, ... }]
 * addError(rowIndex, colKey, message, values?): add error at specific table cell.
 *   message supports {{key}} placeholders; pass values as 4th arg to interpolate.
 * addFieldError(fieldPath, message, values?): add error on any form field (not table cell).
 *   fieldPath: string or array (e.g. 'endField' or ['section','field']). Use for non-table fields.
 * get(path): get value from formValues by path (e.g. get('endField') or get('section.field'))
 * format(template, values): interpolate {{key}} placeholders with values (e.g. format('Current: {{val}}', { val: 50 }))
 */
export function evaluateTableValidation(code, rows, formValues, columns) {
  if (!code?.trim() || !Array.isArray(rows)) return [];

  const format = (template, values = {}) => {
    let result = String(template ?? '');
    for (const [key, val] of Object.entries(values)) {
      result = result.replace(new RegExp(`\\{\\{${String(key)}\\}\\}`, 'g'), String(val ?? ''));
    }
    return result;
  };

  const errors = [];
  const addError = (rowIndex, colKey, message, values) => {
    const msg = values && typeof values === 'object' && !Array.isArray(values)
      ? format(message, values)
      : String(message ?? '');
    errors.push({ field: [rowIndex, colKey], message: msg });
  };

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
      'rows',
      'formValues',
      'columns',
      'addError',
      'addFieldError',
      'get',
      'format',
      code
    );
    fn(rows, formValues, columns || [], addError, addFieldError, get, format);
    return errors;
  } catch (e) {
    console.warn('Table validation error:', e);
    return [];
  }
}
