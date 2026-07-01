/**
 * Frappe-like condition engine - evaluates conditions at runtime
 * Supports: hidden, label, validation, required
 */

const OPERATORS = {
  '==': (a, b) => a == b,
  '!=': (a, b) => a != b,
  '>': (a, b) => Number(a) > Number(b),
  '>=': (a, b) => Number(a) >= Number(b),
  '<': (a, b) => Number(a) < Number(b),
  '<=': (a, b) => Number(a) <= Number(b),
  'in': (a, b) => (Array.isArray(b) ? b.includes(a) : String(b).includes(String(a))),
  'not in': (a, b) => !OPERATORS['in'](a, b),
  'is': (a, b) => {
    if (b === 'empty') return a === '' || a === null || a === undefined;
    if (b === 'set') return a !== '' && a !== null && a !== undefined;
    return a === b;
  },
  'is not': (a, b) => !OPERATORS['is'](a, b),
};

const LOGIC_OPS = {
  and: (conditions) => conditions.every(Boolean),
  or: (conditions) => conditions.some(Boolean),
};

/**
 * Evaluate a single condition against form values
 */
export function evaluateCondition(condition, formValues) {
  if (!condition || !condition.field) return true;

  const { field, operator, value, logic } = condition;
  const fieldValue = formValues[field];

  if (condition.conditions) {
    // Nested conditions (and/or)
    const results = condition.conditions.map((c) => evaluateCondition(c, formValues));
    return LOGIC_OPS[logic || 'and'](results);
  }

  const op = OPERATORS[operator];
  if (!op) return true;
  return op(fieldValue, value);
}

/**
 * Get value from object by dot path (e.g. 'data.name' -> obj.data?.name)
 */
function getByPath(obj, path) {
  if (!obj || !path) return undefined;
  const keys = path.split('.');
  let current = obj;
  for (const k of keys) {
    current = current?.[k];
  }
  return current;
}

/**
 * Resolve dynamic label template with form values.
 * Use ${fieldName} or ${data.name} to interpolate field values.
 * e.g. "Hello ${name}" -> "Hello John"
 */
export function getDynamicLabel(template, formValues) {
  if (!template?.trim() || !formValues) return null;
  return template.replace(/\$\{([^}]+)\}/g, (_, path) => {
    const val = getByPath(formValues, path.trim());
    return val !== undefined && val !== null ? String(val) : '';
  });
}

/**
 * Evaluate dynamic label expression - ternary or if/else returning a value.
 * Use formValues to access fields, get('path') for nested.
 * e.g. formValues.name ? 'Hello ' + formValues.name : 'Hello'
 * e.g. if (formValues.role === 'admin') return 'Admin'; else return 'User';
 */
export function evaluateDynamicLabelExpression(code, formValues) {
  if (!code?.trim() || !formValues) return null;
  const get = (path) => getByPath(formValues, path);
  try {
    const hasReturn = /\breturn\b/.test(code);
    const hasIfElse = /\bif\b|\belse\b/.test(code);
    const body = hasReturn || hasIfElse ? code : `return (${code})`;
    const fn = new Function('formValues', 'get', `return (function() { ${body} })();`);
    const result = fn(formValues, get);
    return result !== undefined && result !== null ? String(result) : '';
  } catch (e) {
    return '';
  }
}

/**
 * Resolve dynamic label - supports both template ${x} and expression (ternary/if-else)
 */
function resolveDynamicLabel(dynamicLabel, formValues) {
  if (!dynamicLabel?.trim() || !formValues) return null;
  const trimmed = dynamicLabel.trim();
  if (/\$\{[^}]+\}/.test(trimmed)) {
    return getDynamicLabel(trimmed, formValues);
  }
  return evaluateDynamicLabelExpression(trimmed, formValues);
}

/**
 * Get effective label based on label conditions
 */
export function getEffectiveLabel(fieldConfig, formValues) {
  const { label, labelConditions, dynamicLabel } = fieldConfig;
  if (dynamicLabel?.trim()) {
    const resolved = resolveDynamicLabel(dynamicLabel, formValues);
    if (resolved !== null) return resolved || label;
  }
  if (!labelConditions?.length) return label;

  for (const cond of labelConditions) {
    if (evaluateCondition(cond, formValues)) {
      return cond.thenLabel ?? label;
    }
  }
  return label;
}

/**
 * Evaluate hideIf expression - returns true when field should be hidden.
 * Supports: true/false, field, !field, &&, ||, ternary, if/else if/else, any JS expression.
 * e.g. "true" | "false" | "fieldName" | "!fieldName" | "formValues.role === 'admin'"
 * e.g. formValues.a && formValues.b | formValues.x || formValues.y
 * e.g. if (x) return true; else if (y) return false; else return true;
 */
export function evaluateHideIfExpression(code, formValues) {
  if (!code?.trim()) return false;
  const trimmed = code.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;

  const get = (path) => getByPath(formValues, path);
  try {
    // !field or !field.path
    if (trimmed.startsWith('!')) {
      const path = trimmed.slice(1).trim();
      const val = get(path);
      return !val;
    }
    // Bare field name (no operators, no spaces) - field is truthy
    if (/^[a-zA-Z_$][a-zA-Z0-9_$.]*$/.test(trimmed) && !trimmed.includes('.')) {
      const val = get(trimmed);
      return !!val;
    }
    // Full expression with formValues, ternary, if/else if/else, etc.
    const hasReturn = /\breturn\b/.test(trimmed);
    const hasIfElse = /\bif\b/.test(trimmed) || /\belse\b/.test(trimmed);
    const body = hasReturn || hasIfElse ? trimmed : `return (${trimmed})`;
    const fn = new Function('formValues', 'get', `return (function() { ${body} })();`);
    const result = fn(formValues, get);
    return !!result;
  } catch (e) {
    return false;
  }
}

/**
 * Check if field should be hidden
 */
export function isFieldHidden(fieldConfig, formValues) {
  const { hiddenConditions, hideIf } = fieldConfig;

  if (hideIf?.trim()) {
    if (evaluateHideIfExpression(hideIf, formValues)) return true;
  }
  if (!hiddenConditions?.length) return false;

  return hiddenConditions.some((cond) => evaluateCondition(cond, formValues));
}

/**
 * Get validation rules based on conditions
 */
export function getConditionalRules(fieldConfig, formValues) {
  const { rules = [], conditionalRules = [] } = fieldConfig;
  const baseRules = [...rules];

  for (const cr of conditionalRules) {
    if (evaluateCondition(cr.condition, formValues)) {
      baseRules.push(...(cr.rules || []));
    }
  }
  return baseRules;
}

/**
 * Check if field is required based on conditions
 */
export function isFieldRequired(fieldConfig, formValues) {
  const { required, requiredConditions } = fieldConfig;
  if (required) return true;
  if (!requiredConditions?.length) return false;

  return requiredConditions.some((cond) => evaluateCondition(cond, formValues));
}
