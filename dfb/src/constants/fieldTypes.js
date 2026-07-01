// Section - card with optional title, horizontal/vertical layout
export const LAYOUT_TYPES = {
  SECTION: 'section',
};

// Ant Design form field types
export const FIELD_TYPES = {
  INPUT: 'input',
  TEXTAREA: 'textarea',
  INPUT_NUMBER: 'input-number',
  SELECT: 'select',
  RADIO: 'radio',
  CHECKBOX: 'checkbox',
  SWITCH: 'switch',
  DATE_PICKER: 'date-picker',
  PHONE: 'phone',
  EMAIL: 'email',
  DYNAMIC_TABLE: 'dynamic-table',
  LINE_BREAKER: 'line-breaker',
  TITLE: 'title',
};

export const TABLE_COLUMN_TYPES = ['input', 'textarea', 'select', 'input-number', 'date-picker', 'phone', 'email'];

/** Field types that support custom validation (not section, line-breaker, title, dynamic-table) */
export const FIELD_TYPES_WITH_VALIDATION = [
  FIELD_TYPES.INPUT,
  FIELD_TYPES.TEXTAREA,
  FIELD_TYPES.INPUT_NUMBER,
  FIELD_TYPES.SELECT,
  FIELD_TYPES.RADIO,
  FIELD_TYPES.CHECKBOX,
  FIELD_TYPES.SWITCH,
  FIELD_TYPES.DATE_PICKER,
  FIELD_TYPES.PHONE,
  FIELD_TYPES.EMAIL,
];

export const FIELD_LABELS = {
  [FIELD_TYPES.INPUT]: 'Input',
  [FIELD_TYPES.TEXTAREA]: 'Textarea',
  [FIELD_TYPES.INPUT_NUMBER]: 'Number',
  [FIELD_TYPES.SELECT]: 'Select',
  [FIELD_TYPES.RADIO]: 'Radio',
  [FIELD_TYPES.CHECKBOX]: 'Checkbox',
  [FIELD_TYPES.SWITCH]: 'Switch',
  [FIELD_TYPES.DATE_PICKER]: 'Date Picker',
  [FIELD_TYPES.PHONE]: 'Phone',
  [FIELD_TYPES.EMAIL]: 'Email',
  [FIELD_TYPES.DYNAMIC_TABLE]: 'Dynamic Table',
  [FIELD_TYPES.LINE_BREAKER]: 'Line Breaker',
  [FIELD_TYPES.TITLE]: 'Title',
};

export const DEFAULT_VALIDATION = {
  [FIELD_TYPES.PHONE]: { pattern: String.raw`^\d{10}$`, message: 'Enter a valid 10-digit phone number' },
  [FIELD_TYPES.EMAIL]: { pattern: String.raw`^[^\s@]+@[^\s@]+\.[^\s@]+$`, message: 'Enter a valid email address' },
};

export const LAYOUT_LABELS = {
  [LAYOUT_TYPES.SECTION]: 'Section',
  'field-row': 'Field Row',
};

export const LABEL_SPAN_OPTIONS = [
  { value: 24, label: '24 - Full width (1 col)' },
  { value: 22, label: '22' },
  { value: 20, label: '20' },
  { value: 18, label: '18' },
  { value: 16, label: '16' },
  { value: 14, label: '14' },
  { value: 12, label: '12 - Half (2 cols)' },
  { value: 8, label: '8 - Third (3 cols)' },
  { value: 6, label: '6 - Quarter (4 cols)' },
  { value: 4, label: '4 - Sixth (6 cols)' },
];

/** Normalize option to { label, value }. Master options use { label, value } same as static. */
export function normalizeOption(o) {
  if (o && o.label != null && o.value != null) return { label: o.label, value: o.value };
  return o;
}

/**
 * Get resolved options for select/radio/checkbox.
 * optionsSource: "static" | "master"
 * - static: use node.options (or col.options)
 * - master: use schema.masterOptions[masterKey], fallback [] if key not available
 * Master format: [{ label, value }] - label=display text, value=form value
 */
export function getResolvedOptions(nodeOrCol, schema) {
  const opts = nodeOrCol.optionsSource === 'master' && nodeOrCol.masterKey
    ? (schema?.masterOptions?.[nodeOrCol.masterKey] ?? [])
    : (nodeOrCol.options ?? []);
  return Array.isArray(opts) ? opts.map(normalizeOption) : [];
}

export const LINE_BREAKER_SPACE_OPTIONS = [
  { value: '0', label: 'None' },
  { value: 'var(--ant-margin-xs) 0', label: 'XS' },
  { value: 'var(--ant-margin-sm) 0', label: 'SM' },
  { value: 'var(--ant-margin) 0', label: 'MD' },
  { value: 'var(--ant-margin-md) 0', label: 'MD+' },
  { value: 'var(--ant-margin-lg) 0', label: 'LG' },
];
