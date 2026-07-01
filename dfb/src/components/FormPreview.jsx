import React, { useRef, useCallback, useState, useEffect } from 'react';
import dayjs from 'dayjs';
import { Form, Input, InputNumber, Select, Radio, Checkbox, Switch, DatePicker, Row, Col, Card, Button, Divider, Typography } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { FIELD_TYPES, DEFAULT_VALIDATION, getResolvedOptions } from '../constants/fieldTypes';
import { getEffectiveLabel, isFieldHidden } from '../utils/conditionEngine';
import { fetchApiOptions, getApiOptionsCacheKey } from '../utils/apiOptions';
import { evaluateTableValidation } from '../utils/tableValidation';
import { evaluateFieldValidation } from '../utils/fieldValidation';
import { collectNodesByType } from '../utils/schemaUtils';

const { TextArea } = Input;
const { Option } = Select;

function TableCellInput({ fieldPath, onClearError, ...props }) {
  return (
    <Input
      {...props}
      size="small"
      onBlur={(e) => {
        props.onBlur?.(e);
        onClearError?.(fieldPath);
      }}
    />
  );
}
function TableCellTextArea({ fieldPath, onClearError, ...props }) {
  return (
    <TextArea
      {...props}
      size="small"
      rows={2}
      autoSize={{ minRows: 2 }}
      onBlur={(e) => {
        props.onBlur?.(e);
        onClearError?.(fieldPath);
      }}
    />
  );
}
function TableCellInputNumber({ fieldPath, onClearError, ...props }) {
  return (
    <InputNumber
      {...props}
      size="small"
      style={{ width: '100%' }}
      onBlur={(e) => {
        props.onBlur?.(e);
        onClearError?.(fieldPath);
      }}
    />
  );
}
function TableCellDatePicker({ fieldPath, onClearError, ...props }) {
  return (
    <DatePicker
      {...props}
      size="small"
      style={{ width: '100%' }}
      onBlur={(e) => {
        props.onBlur?.(e);
        onClearError?.(fieldPath);
      }}
    />
  );
}

function useDebouncedCallback(callback, delay) {
  const callbackRef = useRef(callback);
  const timeoutRef = useRef(null);
  useEffect(() => { callbackRef.current = callback; }, [callback]);
  return useCallback((...args) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      callbackRef.current(...args);
      timeoutRef.current = null;
    }, delay);
  }, [delay]);
}

function ApiSelect({ node, formItemProps, formValues, size, onClearError }) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const cacheRef = useRef({ key: null, options: [] });
  const showSearch = node.showSearch !== false;
  const payloadStr = String(node.apiPayload ?? '');
  const endpointStr = String(node.apiEndpoint ?? '');
  const hasSearchPlaceholder = payloadStr.includes('{{search}}') || endpointStr.includes('{{search}}');
  const hasApiSearch = showSearch && hasSearchPlaceholder;

  const loadOptions = useCallback(async (search = '') => {
    if (!node.apiEndpoint) return;
    const cacheKey = getApiOptionsCacheKey(node, { search, formValues });
    const isSearchTyped = hasApiSearch && search !== '';
    if (!isSearchTyped && cacheRef.current.key === cacheKey) {
      setOptions(cacheRef.current.options);
      return;
    }
    setLoading(true);
    try {
      const { options: opts, ok } = await fetchApiOptions(node, { search, formValues });
      setOptions(opts);
      if (ok) {
        cacheRef.current = { key: cacheKey, options: opts };
      }
    } finally {
      setLoading(false);
    }
  }, [node.apiEndpoint, node.apiMethod, node.apiPayload, formValues, hasApiSearch]);

  const handleDropdownVisibleChange = (open) => {
    if (open) {
      loadOptions(searchValue || '');
    } else {
      setSearchValue('');
    }
  };

  const debouncedLoadOptions = useDebouncedCallback(loadOptions, 400);
  const handleSearch = useCallback((val) => {
    setSearchValue(val ?? '');
    debouncedLoadOptions(val ?? '');
  }, [debouncedLoadOptions]);

  const selectOptions = options.map((o) => ({ label: o.label, value: o.value }));

  return (
    <Form.Item {...formItemProps}>
      <Select
        size={size}
        allowClear
        disabled={node.disabled}
        loading={loading}
        showSearch={showSearch ? (hasApiSearch ? { searchValue, onSearch: handleSearch, filterOption: false } : true) : false}
        onDropdownVisibleChange={handleDropdownVisibleChange}
        filterOption={showSearch && !hasApiSearch ? (input, option) => (option?.label ?? '').toString().toLowerCase().includes((input || '').toLowerCase()) : false}
        optionFilterProp="label"
        placeholder={node.hidePlaceholder ? undefined : (node.placeholder || node.label || node.name || '')}
        notFoundContent={loading ? 'Loading...' : 'No options'}
        options={selectOptions}
        onChange={(...args) => {
          formItemProps?.onChange?.(...args);
          onClearError?.();
        }}
      />
    </Form.Item>
  );
}

function ApiRadioGroup({ node, formItemProps, formValues }) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const cacheRef = useRef({ key: null, options: [] });

  React.useEffect(() => {
    if (node.optionsSource !== 'api' || !node.apiEndpoint) return;
    const cacheKey = getApiOptionsCacheKey(node, { formValues });
    if (cacheRef.current.key === cacheKey) {
      setOptions(cacheRef.current.options);
      return;
    }
    setLoading(true);
    fetchApiOptions(node, { formValues }).then(({ options: opts, ok }) => {
      setOptions(opts);
      setLoading(false);
      if (ok) cacheRef.current = { key: cacheKey, options: opts };
    });
  }, [node.id, node.apiEndpoint, node.apiMethod, node.apiPayload, JSON.stringify(formValues)]);

  if (loading) return <Form.Item {...formItemProps}><span style={{ color: '#999' }}>Loading options...</span></Form.Item>;
  return (
    <Form.Item {...formItemProps}>
      <Radio.Group disabled={node.disabled} style={node.optionDirection === 'vertical' ? { display: 'flex', flexDirection: 'column', gap: 8 } : undefined}>
        {options.map((o) => <Radio key={o.value} value={o.value}>{o.label}</Radio>)}
      </Radio.Group>
    </Form.Item>
  );
}

function ApiCheckboxGroup({ node, formItemProps, formValues }) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const cacheRef = useRef({ key: null, options: [] });

  React.useEffect(() => {
    if (node.optionsSource !== 'api' || !node.apiEndpoint) return;
    const cacheKey = getApiOptionsCacheKey(node, { formValues });
    if (cacheRef.current.key === cacheKey) {
      setOptions(cacheRef.current.options);
      return;
    }
    setLoading(true);
    fetchApiOptions(node, { formValues }).then(({ options: opts, ok }) => {
      setOptions(opts);
      setLoading(false);
      if (ok) cacheRef.current = { key: cacheKey, options: opts };
    });
  }, [node.id, node.apiEndpoint, node.apiMethod, node.apiPayload, JSON.stringify(formValues)]);

  if (loading) return <Form.Item {...formItemProps}><span style={{ color: '#999' }}>Loading options...</span></Form.Item>;
  return (
    <Form.Item {...formItemProps}>
      <Checkbox.Group disabled={node.disabled} style={node.optionDirection === 'vertical' ? { display: 'flex', flexDirection: 'column', gap: 8 } : undefined}>
        {options.map((o) => <Checkbox key={o.value} value={o.value}>{o.label}</Checkbox>)}
      </Checkbox.Group>
    </Form.Item>
  );
}

function getDefaultValuesFromSchema(schema) {
  const values = {};
  function setByPath(obj, path, value) {
    let current = obj;
    for (let i = 0; i < path.length - 1; i++) {
      const key = path[i];
      if (!(key in current) || typeof current[key] !== 'object') current[key] = {};
      current = current[key];
    }
    current[path[path.length - 1]] = value;
  }
  function traverse(nodes) {
    for (const node of nodes || []) {
      if (node.type === 'section') traverse(node.children || []);
      else if (node.name != null && node.defaultValue !== undefined && (node.defaultValue !== '' || node.defaultValue === false || Array.isArray(node.defaultValue))) {
        const path = (typeof node.name === 'string' && node.name.includes('.')) ? node.name.split('.') : [node.name];
        let val = node.defaultValue;
        if (node.type === FIELD_TYPES.DATE_PICKER && typeof val === 'string') val = dayjs(val).isValid() ? dayjs(val) : val;
        if (node.type === FIELD_TYPES.INPUT_NUMBER && typeof val === 'string') val = parseFloat(val);
        setByPath(values, path, val);
      }
    }
  }
  traverse(schema?.children || []);
  return values;
}

export default function FormPreview({ schema, formValues, onValuesChange }) {
  const [form] = Form.useForm();
  const debouncedOnValuesChange = useDebouncedCallback(onValuesChange, 150);
  const watchedValues = Form.useWatch([], form) ?? {};

  const runTableValidation = useCallback((values, tableNode) => {
    if (!tableNode.tableValidation?.trim()) return [];
    const namePath = (typeof tableNode.name === 'string' && tableNode.name.includes('.')) ? tableNode.name.split('.') : [tableNode.name];
    let rows = values;
    for (const k of namePath) rows = rows?.[k];
    rows = Array.isArray(rows) ? rows : [];
    const columns = tableNode.columns || [];
    const errors = evaluateTableValidation(tableNode.tableValidation, rows, values, columns);
    return errors.map((e) => {
      if (e.fieldPath) {
        return { name: e.fieldPath, errors: [e.message] };
      }
      return { name: [...namePath, ...e.field], errors: [e.message] };
    });
  }, []);

  const onFinish = (values) => {
    const tableNodes = collectNodesByType({ children: schema?.children || [] }, FIELD_TYPES.DYNAMIC_TABLE);
    const allTableErrors = [];
    for (const node of tableNodes) {
      allTableErrors.push(...runTableValidation(values, node));
    }
    if (allTableErrors.length) {
      form.setFields(allTableErrors);
      console.error('Validation failed:', { message: allTableErrors.map((e) => `${e.name.join('.')}: ${e.errors[0]}`).join('; '), fields: allTableErrors });
      requestAnimationFrame(() => form.scrollToField(allTableErrors[0].name, { block: 'center' }));
      return;
    }
    console.log('Form Data:', values);
    onValuesChange(values);
  };

  const onFinishFailed = (errorInfo) => {
    const errorFields = errorInfo?.errorFields ?? [];
    const errMsg = errorFields.map((e) => `${e.name?.join?.('.') || e.name}: ${(e.errors || [])[0]}`).join('; ');
    console.error('Validation failed:', errMsg || errorInfo?.message || 'Validation failed', 'Fields:', errorFields.map((e) => e.name?.join?.('.') || e.name));
    if (errorFields.length) {
      requestAnimationFrame(() => form.scrollToField(errorFields[0].name, { block: 'center' }));
    }
  };

  const renderField = (node, isInsideRow = false) => {
    if (!node) return null;
    if (isFieldHidden(node, watchedValues)) return null;
    if (node.type === 'section') {
      const isVertical = node.layoutDirection === 'vertical';
      const colSpan = isVertical ? 24 : 6;
      const showCard = node.showCard !== false;
      const hasTitle = node.title != null && node.title !== '';
      const sectionMarginBottom = isInsideRow ? 0 : 16;

      const content = isVertical ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {(node.children || []).map((child) => renderField(child, true))}
        </div>
      ) : (
        <Row gutter={[16, 16]}>
          {(node.children || []).map((child) => (
            <Col key={child.id} span={child.colSpan ?? colSpan}>
              {renderField(child, true)}
            </Col>
          ))}
        </Row>
      );

      if (showCard) {
        return (
          <Card key={node.id} title={hasTitle ? node.title : undefined} size="small" className="preview-section" style={{ marginBottom: sectionMarginBottom }}>
            {content}
          </Card>
        );
      }
      return (
        <div key={node.id} className="preview-section preview-field-row" style={{ marginBottom: sectionMarginBottom }}>
          {hasTitle && <Typography.Title level={5} style={{ margin: '0 0 12px 0' }}>{node.title}</Typography.Title>}
          {content}
        </div>
      );
    }

    if (node.type === FIELD_TYPES.LINE_BREAKER) {
      const space = node.space?.trim() || 'var(--ant-margin-sm) 0';
      return (
        <div key={node.id} style={{ margin: space }}>
          <Divider style={{ margin: 0 }} />
        </div>
      );
    }
    if (node.type === FIELD_TYPES.TITLE) {
      if (node.hideLabel) return <div key={node.id} />;
      const titleText = getEffectiveLabel(node, watchedValues) || 'Title';
      return (
        <div key={node.id}>
          <Typography.Title level={node.level ?? 5} style={{ margin: '0 0 8px 0' }}>{titleText}</Typography.Title>
        </div>
      );
    }

    const namePath = (typeof node.name === 'string' && node.name.includes('.'))
      ? node.name.split('.')
      : node.name;

    const effectiveLabel = node.hideLabel ? undefined : getEffectiveLabel(node, watchedValues);
    const rules = [];
    if (node.required) rules.push({ required: true, message: `${effectiveLabel || node.label || 'This field'} is required` });
    const customPattern = node.validationPattern?.trim();
    const defaultVal = DEFAULT_VALIDATION[node.type];
    const hasPattern = customPattern || defaultVal;
    if (hasPattern) {
      const regex = customPattern ? new RegExp(customPattern) : new RegExp(defaultVal.pattern);
      const msg = node.validationMessage || defaultVal?.message || 'Invalid format';
      rules.push({
        validator: (_, value) => {
          if (value == null || value === '') return Promise.resolve();
          return regex.test(value) ? Promise.resolve() : Promise.reject(new Error(msg));
        },
      });
    }
    if (node.customValidation?.trim()) {
      const customCode = node.customValidation;
      rules.push({
        validator: (_, value) => {
          const formValues = form.getFieldsValue(true);
          const { selfError, fieldErrors } = evaluateFieldValidation(customCode, value, formValues);
          if (fieldErrors?.length) {
            form.setFields(fieldErrors.map((e) => ({ name: e.fieldPath, errors: [e.message] })));
          }
          if (selfError) return Promise.reject(new Error(selfError));
          return Promise.resolve();
        },
      });
    }

    const formLabelSpan = schema?.labelCol?.span ?? 6;
    const labelSpan = node.labelSpan ?? formLabelSpan;
    const wrapperSpan = 24 - labelSpan;
    const formItemProps = {
      name: namePath,
      label: effectiveLabel,
      rules,
      ...(node.helpText && { extra: node.helpText }),
      ...(node.hideLabel && schema?.formLayout === 'horizontal' && { labelCol: { span: 0 }, wrapperCol: { span: 24 } }),
      ...(!node.hideLabel && schema?.formLayout === 'horizontal' && { labelCol: { span: labelSpan }, wrapperCol: { span: wrapperSpan } }),
    };
    const placeholder = node.hidePlaceholder ? undefined : (node.placeholder || node.label || node.name || '');
    const inputProps = { placeholder, disabled: node.disabled };

    switch (node.type) {
      case FIELD_TYPES.INPUT:
        return <Form.Item key={node.id} {...formItemProps}><Input {...inputProps} /></Form.Item>;
      case FIELD_TYPES.PHONE:
        return <Form.Item key={node.id} {...formItemProps}><Input {...inputProps} maxLength={15} /></Form.Item>;
      case FIELD_TYPES.EMAIL:
        return <Form.Item key={node.id} {...formItemProps}><Input {...inputProps} type="email" /></Form.Item>;
      case FIELD_TYPES.TEXTAREA:
        return <Form.Item key={node.id} {...formItemProps}><TextArea {...inputProps} rows={3} /></Form.Item>;
      case FIELD_TYPES.INPUT_NUMBER:
        return <Form.Item key={node.id} {...formItemProps}><InputNumber {...inputProps} style={{ width: '100%' }} /></Form.Item>;
      case FIELD_TYPES.SELECT: {
        if (node.optionsSource === 'api') {
          return <ApiSelect key={node.id} node={node} formItemProps={formItemProps} formValues={watchedValues} />;
        }
        const opts = getResolvedOptions(node, schema);
        const showSearchSelect = node.showSearch !== false;
        return (
          <Form.Item key={node.id} {...formItemProps}>
            <Select
              {...inputProps}
              allowClear
              disabled={node.disabled}
              showSearch={showSearchSelect}
              filterOption={showSearchSelect ? (input, option) => (option?.children ?? '').toString().toLowerCase().includes((input || '').toLowerCase()) : undefined}
              optionFilterProp="children"
            >
              {opts.map((o) => <Option key={o.value} value={o.value}>{o.label}</Option>)}
            </Select>
          </Form.Item>
        );
      }
      case FIELD_TYPES.RADIO: {
        if (node.optionsSource === 'api') {
          return <ApiRadioGroup key={node.id} node={node} formItemProps={formItemProps} formValues={watchedValues} />;
        }
        const opts = getResolvedOptions(node, schema);
        return (
          <Form.Item key={node.id} {...formItemProps}>
            <Radio.Group disabled={node.disabled} style={node.optionDirection === 'vertical' ? { display: 'flex', flexDirection: 'column', gap: 8 } : undefined}>
              {opts.map((o) => <Radio key={o.value} value={o.value}>{o.label}</Radio>)}
            </Radio.Group>
          </Form.Item>
        );
      }
      case FIELD_TYPES.CHECKBOX: {
        if (node.optionsSource === 'api') {
          return <ApiCheckboxGroup key={node.id} node={node} formItemProps={formItemProps} formValues={watchedValues} />;
        }
        const opts = getResolvedOptions(node, schema);
        if (opts.length) {
          return (
            <Form.Item key={node.id} {...formItemProps}>
              <Checkbox.Group disabled={node.disabled} style={node.optionDirection === 'vertical' ? { display: 'flex', flexDirection: 'column', gap: 8 } : undefined}>
                {opts.map((o) => <Checkbox key={o.value} value={o.value}>{o.label}</Checkbox>)}
              </Checkbox.Group>
            </Form.Item>
          );
        }
        return <Form.Item key={node.id} {...formItemProps} valuePropName="checked"><Checkbox {...inputProps} disabled={node.disabled} /></Form.Item>;
      }
      case FIELD_TYPES.SWITCH:
        return <Form.Item key={node.id} {...formItemProps} valuePropName="checked"><Switch {...inputProps} disabled={node.disabled} /></Form.Item>;
      case FIELD_TYPES.DATE_PICKER:
        return <Form.Item key={node.id} {...formItemProps}><DatePicker {...inputProps} style={{ width: '100%' }} disabled={node.disabled} /></Form.Item>;
      case FIELD_TYPES.DYNAMIC_TABLE:
        return renderDynamicTable(node);
      default:
        return <Form.Item key={node.id} {...formItemProps}><Input {...inputProps} /></Form.Item>;
    }
  };

  const clearTableFieldError = useCallback((fieldPath) => {
    form.setFields([{ name: fieldPath, errors: [] }]);
  }, [form]);

  const renderTableCell = (col, listIndex, disabled, rowKey, restField, tableNamePath) => {
    const rules = col.required ? [{ required: true, message: `${col.label} is required` }] : [];
    const itemProps = { name: [listIndex, col.key], rules, validateTrigger: 'onBlur', ...restField };
    const fieldPath = [...tableNamePath, listIndex, col.key];
    const ip = { placeholder: col.placeholder, disabled };
    const cellKey = `${rowKey}-${col.key}`;
    switch (col.type) {
      case 'input':
        return <Form.Item key={cellKey} {...itemProps}><TableCellInput fieldPath={fieldPath} onClearError={clearTableFieldError} {...ip} /></Form.Item>;
      case 'textarea':
        return <Form.Item key={cellKey} {...itemProps}><TableCellTextArea fieldPath={fieldPath} onClearError={clearTableFieldError} {...ip} /></Form.Item>;
      case 'input-number':
        return <Form.Item key={cellKey} {...itemProps}><TableCellInputNumber fieldPath={fieldPath} onClearError={clearTableFieldError} {...ip} /></Form.Item>;
      case 'select': {
        if (col.optionsSource === 'api') {
          return (
            <ApiSelect
              key={cellKey}
              node={col}
              formItemProps={itemProps}
              formValues={watchedValues}
              size="small"
              onClearError={() => clearTableFieldError(fieldPath)}
            />
          );
        }
        const colOpts = getResolvedOptions(col, schema);
        const showSearchCol = col.showSearch !== false;
        return (
          <Form.Item key={cellKey} {...itemProps}>
            <Select
              {...ip}
              size="small"
              allowClear
              showSearch={showSearchCol}
              filterOption={showSearchCol ? (input, option) => (option?.children ?? '').toString().toLowerCase().includes((input || '').toLowerCase()) : undefined}
              optionFilterProp="children"
              style={{ width: '100%' }}
              onBlur={() => clearTableFieldError(fieldPath)}
            >
              {colOpts.map((o) => <Option key={o.value} value={o.value}>{o.label}</Option>)}
            </Select>
          </Form.Item>
        );
      }
      case 'date-picker':
        return <Form.Item key={cellKey} {...itemProps}><TableCellDatePicker fieldPath={fieldPath} onClearError={clearTableFieldError} {...ip} /></Form.Item>;
      case 'phone':
        return <Form.Item key={cellKey} {...itemProps}><TableCellInput fieldPath={fieldPath} onClearError={clearTableFieldError} {...ip} maxLength={15} /></Form.Item>;
      case 'email':
        return <Form.Item key={cellKey} {...itemProps}><TableCellInput fieldPath={fieldPath} onClearError={clearTableFieldError} {...ip} type="email" /></Form.Item>;
      default:
        return <Form.Item key={cellKey} {...itemProps}><TableCellInput fieldPath={fieldPath} onClearError={clearTableFieldError} {...ip} /></Form.Item>;
    }
  };

  const renderDynamicTable = (node) => {
    const namePath = (typeof node.name === 'string' && node.name.includes('.')) ? node.name.split('.') : [node.name];
    const columns = node.columns || [];
    if (columns.length === 0) return <div key={node.id}>Configure table columns</div>;

    const tableKeyPrefix = `table-${node.id}`;

    const tableLabel = node.hideLabel ? undefined : getEffectiveLabel(node, watchedValues);
    const formLabelSpan = schema?.labelCol?.span ?? 6;
    const tableLabelSpan = node.labelSpan ?? formLabelSpan;
    const tableWrapperSpan = 24 - tableLabelSpan;

    const tableValidationRules = node.tableValidation?.trim()
      ? [{
          validator: async (_, value) => {
            const formValues = form.getFieldsValue();
            const rows = Array.isArray(value) ? value : [];
            const errors = evaluateTableValidation(node.tableValidation, rows, formValues, columns);
            if (errors.length) {
              const fields = errors.map((e) => ({
                name: e.fieldPath ? e.fieldPath : [...namePath, ...e.field],
                errors: [e.message],
              }));
              form.setFields(fields);
              throw new Error(errors[0].message);
            }
          },
        }]
      : [];

    return (
      <Form.Item
        key={node.id}
        name={namePath}
        label={tableLabel}
        {...(node.helpText && { extra: node.helpText })}
        {...(node.hideLabel && schema?.formLayout === 'horizontal' && { labelCol: { span: 0 }, wrapperCol: { span: 24 } })}
        {...(!node.hideLabel && schema?.formLayout === 'horizontal' && { labelCol: { span: tableLabelSpan }, wrapperCol: { span: tableWrapperSpan } })}
      >
        <Form.List name={namePath} rules={tableValidationRules}>
          {(fields, { add, remove }) => (
            <div className="dynamic-table-wrapper">
              <table className="dynamic-table">
                <thead>
                  <tr>
                    {columns.map((col) => (
                      <th key={col.key}>{col.label}{col.required && ' *'}</th>
                    ))}
                    <th style={{ width: 50 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {fields.map(({ key, name, ...restField }) => {
                    const rowKey = `${tableKeyPrefix}-${key}`;
                    return (
                      <tr key={rowKey}>
                        {columns.map((col) => (
                          <td key={col.key}>
                            {renderTableCell(col, name, node.disabled, rowKey, restField, namePath)}
                          </td>
                        ))}
                        <td>
                          <Button type="link" danger size="small" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="dynamic-table-add-row">
                <Button
                  type="dashed"
                  onClick={async () => {
                    const defaults = columns.reduce((acc, col) => {
                      const val = ['input-number', 'date-picker', 'select'].includes(col.type) ? undefined : '';
                      return { ...acc, [col.key]: val };
                    }, {});
                    if (fields.length === 0) {
                      add(defaults);
                      return;
                    }
                    const fieldPaths = fields.flatMap(({ name: n }) =>
                      columns.map((col) => [...namePath, n, col.key])
                    );
                    try {
                      await form.validateFields(fieldPaths);
                      add(defaults);
                    } catch {
                      // Validation failed - fill required fields in existing rows first
                    }
                  }}
                >
                  + Add Row
                </Button>
              </div>
            </div>
          )}
        </Form.List>
      </Form.Item>
    );
  };

  const rootChildren = schema?.children || [];
  if (rootChildren.length === 0) return <p>Add a section and fields to preview.</p>;

  const schemaDefaults = getDefaultValuesFromSchema(schema);
  const schemaInitialValues = schema?.initialValues && typeof schema.initialValues === 'object' ? schema.initialValues : {};
  const formProps = {
    form,
    preserve: true,
    layout: schema?.formLayout || 'horizontal',
    colon: false,
    initialValues: { ...schemaDefaults, ...schemaInitialValues },
    onValuesChange: (_, all) => debouncedOnValuesChange(all),
    onFinish,
    onFinishFailed,
    requiredMark: (label, { required }) => (required ? <>{label} <span className="ant-form-item-required" style={{ color: '#ff4d4f', paddingLeft: 2 }}>*</span></> : label),
  };
  if (schema?.formLayout === 'horizontal') {
    formProps.labelCol = schema?.labelCol ?? { span: 6 };
    formProps.wrapperCol = schema?.wrapperCol ?? { span: 18 };
  }

  return (
    <Form {...formProps} key={JSON.stringify(schemaDefaults)}>
      <div className="preview-form-wrapper">
        {rootChildren.map((node) => renderField(node))}
        <Button type="primary" htmlType="submit" style={{ marginTop: 16 }}>Submit</Button>
      </div>
    </Form>
  );
}
