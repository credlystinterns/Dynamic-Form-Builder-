import { useEffect } from 'react';
import { Form, Input, InputNumber, Select, Switch, Button, Space } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { FIELD_TYPES, TABLE_COLUMN_TYPES, FIELD_LABELS, FIELD_TYPES_WITH_VALIDATION, LINE_BREAKER_SPACE_OPTIONS, LABEL_SPAN_OPTIONS, getResolvedOptions } from '../constants/fieldTypes';

const { Option } = Select;

function PropSection({ title, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: '#8c8c8c', textTransform: 'uppercase', marginBottom: 8 }}>{title}</div>
      {children}
    </div>
  );
}

export default function FieldProperties({ selectedNode, schema, onUpdate }) {
  const [form] = Form.useForm();
  const hidePlaceholder = Form.useWatch('hidePlaceholder', form) ?? selectedNode?.hidePlaceholder;

  useEffect(() => {
    if (selectedNode) {
      form.setFieldsValue({
        name: selectedNode.name,
        label: selectedNode.label,
        dynamicLabel: selectedNode.dynamicLabel,
        space: selectedNode.space ?? 'var(--ant-margin-sm) 0',
        placeholder: selectedNode.placeholder,
        hidePlaceholder: selectedNode.hidePlaceholder,
        defaultValue: selectedNode.defaultValue,
        required: selectedNode.required,
        colSpan: selectedNode.colSpan,
        labelSpan: selectedNode.labelSpan,
        optionsSource: selectedNode.optionsSource,
        masterKey: selectedNode.masterKey,
        apiMethod: selectedNode.apiMethod,
        apiEndpoint: selectedNode.apiEndpoint,
        apiPayload: selectedNode.apiPayload,
        showSearch: selectedNode.showSearch,
        layoutDirection: selectedNode.layoutDirection,
        title: selectedNode.title,
        level: selectedNode.level,
        optionDirection: selectedNode.optionDirection,
        validationPattern: selectedNode.validationPattern,
        validationMessage: selectedNode.validationMessage,
        disabled: selectedNode.disabled,
        hideLabel: selectedNode.hideLabel,
        helpText: selectedNode.helpText,
        hideIf: selectedNode.hideIf,
        minRows: selectedNode.minRows,
        maxRows: selectedNode.maxRows,
        minRowsMessage: selectedNode.minRowsMessage,
        maxRowsMessage: selectedNode.maxRowsMessage,
      });
    }
  }, [selectedNode?.id, form]);

  if (!selectedNode) {
    return (
      <div className="properties-panel empty">
        <p>Select a section or field</p>
      </div>
    );
  }

  if (selectedNode.type === 'section') {
    return (
      <div className="properties-panel">
        <Form layout="vertical" size="small">
          <Form.Item label="Hide card" valuePropName="checked">
            <Switch
              checked={selectedNode.showCard === false}
              onChange={(v) => onUpdate(selectedNode.id, { showCard: !v })}
            />
          </Form.Item>
          <Form.Item label="Title (leave empty to hide)">
            <Input
              value={selectedNode.title ?? ''}
              onChange={(e) => onUpdate(selectedNode.id, { title: e.target.value || null })}
              placeholder="Section title"
              allowClear
            />
          </Form.Item>
          <Form.Item label="Layout">
            <Select
              value={selectedNode.layoutDirection || 'horizontal'}
              onChange={(v) => onUpdate(selectedNode.id, { layoutDirection: v })}
              style={{ width: '100%' }}
            >
              <Option value="horizontal">Horizontal</Option>
              <Option value="vertical">Vertical</Option>
            </Select>
          </Form.Item>
          <Form.Item label="Hide If">
            <Input.TextArea
              value={selectedNode.hideIf ?? ''}
              onChange={(e) => onUpdate(selectedNode.id, { hideIf: e.target.value || undefined })}
              placeholder="true | false | field | !field | formValues.a && formValues.b | formValues.x || formValues.y | if/else if/else"
              allowClear
              rows={3}
              style={{ fontFamily: 'monospace', fontSize: 12 }}
            />
          </Form.Item>
        </Form>
      </div>
    );
  }

  const handleValuesChange = (_, all) => onUpdate(selectedNode.id, all);

  const isLineBreaker = selectedNode.type === FIELD_TYPES.LINE_BREAKER;
  const isTitle = selectedNode.type === FIELD_TYPES.TITLE;
  const isStaticField = isLineBreaker || isTitle;
  const defaultPlaceholder = selectedNode.label || selectedNode.name || '';

  return (
    <div className="properties-panel">
      <Form form={form} layout="vertical" size="small" onValuesChange={handleValuesChange}>
        <PropSection title="Identity">
          {!isStaticField && (
            <Form.Item
              name="name"
              label="Field Name"
              rules={[{ required: true, message: 'Field name is required' }]}
              normalize={(v) => (typeof v === 'string' ? v.trim() : v)}
            >
              <Input placeholder="e.g. field_name or section.field" />
            </Form.Item>
          )}
          <Form.Item
            name="label"
            label={isTitle ? 'Title Text' : 'Label'}
            rules={[{ required: true, message: 'Label is required' }]}
          >
            <Input placeholder={isTitle ? 'Title text' : 'Label'} />
          </Form.Item>
          {!isStaticField && (
            <>
              <Form.Item name="hidePlaceholder" label="Hide Placeholder" valuePropName="checked">
                <Switch />
              </Form.Item>
              <Form.Item name="placeholder" label="Placeholder" extra={!hidePlaceholder && defaultPlaceholder ? `Default: "${defaultPlaceholder}"` : 'Defaults to Label when empty'}>
                <Input placeholder={defaultPlaceholder || 'Defaults to Label'} disabled={hidePlaceholder} />
              </Form.Item>
            </>
          )}
        </PropSection>

        {!isStaticField && (
          <PropSection title="Display">
            {!isLineBreaker && (
              <Form.Item name="dynamicLabel" label="Dynamic Label">
                <Input.TextArea
                  placeholder={`\${fieldName} | formValues.x ? 'A' : 'B'`}
                  allowClear
                  rows={3}
                  style={{ fontFamily: 'monospace', fontSize: 12 }}
                />
              </Form.Item>
            )}
            {!isLineBreaker && <Form.Item name="hideLabel" label="Hide Label" valuePropName="checked"><Switch /></Form.Item>}
            <Form.Item name="helpText" label="Help Text">
              <Input.TextArea placeholder="Shown below the field" allowClear rows={2} autoSize />
            </Form.Item>
          </PropSection>
        )}

        {!isStaticField && (
          <PropSection title="Behavior">
            <Form.Item name="defaultValue" label="Default Value">
              {selectedNode.type === FIELD_TYPES.SWITCH ? (
                <Select placeholder="None" allowClear>
                  <Option value={true}>Yes</Option>
                  <Option value={false}>No</Option>
                </Select>
              ) : selectedNode.type === FIELD_TYPES.CHECKBOX && getResolvedOptions(selectedNode, schema).length ? (
                <Select placeholder="Select defaults" allowClear mode="multiple">
                  {getResolvedOptions(selectedNode, schema).map((o) => <Option key={o.value} value={o.value}>{o.label}</Option>)}
                </Select>
              ) : selectedNode.type === FIELD_TYPES.CHECKBOX ? (
                <Select placeholder="None" allowClear>
                  <Option value={true}>Yes</Option>
                  <Option value={false}>No</Option>
                </Select>
              ) : selectedNode.type === FIELD_TYPES.SELECT || selectedNode.type === FIELD_TYPES.RADIO ? (
                <Select placeholder="Select default" allowClear>
                  {getResolvedOptions(selectedNode, schema).map((o) => <Option key={o.value} value={o.value}>{o.label}</Option>)}
                </Select>
              ) : selectedNode.type === FIELD_TYPES.INPUT_NUMBER ? (
                <InputNumber placeholder="Default number" style={{ width: '100%' }} />
              ) : selectedNode.type === FIELD_TYPES.DATE_PICKER ? (
                <Input placeholder="YYYY-MM-DD" />
              ) : (
                <Input placeholder="Default value" />
              )}
            </Form.Item>
            <Form.Item name="required" label="Required" valuePropName="checked"><Switch /></Form.Item>
            <Form.Item name="disabled" label="Disabled" valuePropName="checked"><Switch /></Form.Item>
          </PropSection>
        )}

        <PropSection title="Conditional">
          {isLineBreaker && (
            <Form.Item name="space" label="Space (top & bottom)" initialValue="var(--ant-margin-sm) 0">
              <Select placeholder="Select spacing" allowClear>
                {LINE_BREAKER_SPACE_OPTIONS.map((opt) => (
                  <Option key={opt.value} value={opt.value}>{opt.label}</Option>
                ))}
              </Select>
            </Form.Item>
          )}
          <Form.Item name="hideIf" label="Hide If">
            <Input.TextArea
              placeholder="field | !field | formValues.x === 'a'"
              allowClear
              rows={3}
              style={{ fontFamily: 'monospace', fontSize: 12 }}
            />
          </Form.Item>
        </PropSection>
        {isTitle && (
          <PropSection title="Display">
          <Form.Item name="level" label="Heading Level">
            <Select>
              <Option value={1}>H1</Option>
              <Option value={2}>H2</Option>
              <Option value={3}>H3</Option>
              <Option value={4}>H4</Option>
              <Option value={5}>H5</Option>
            </Select>
          </Form.Item>
          </PropSection>
        )}
        {FIELD_TYPES_WITH_VALIDATION.includes(selectedNode.type) && (
          <PropSection title="Validation">
            {(selectedNode.type === FIELD_TYPES.PHONE || selectedNode.type === FIELD_TYPES.EMAIL || selectedNode.type === FIELD_TYPES.INPUT) && (
              <>
                <Form.Item name="validationPattern" label="Pattern">
                  <Input placeholder={selectedNode.type === FIELD_TYPES.PHONE ? 'Default: 10 digits' : selectedNode.type === FIELD_TYPES.EMAIL ? 'Default: email' : 'e.g. ^[A-Z]{2}$'} allowClear />
                </Form.Item>
                <Form.Item name="validationMessage" label="Error Message">
                  <Input placeholder="Shown when pattern fails" allowClear />
                </Form.Item>
              </>
            )}
            <Form.Item label="Custom Validation">
              <Input.TextArea
                placeholder={`Return error message or undefined. addFieldError(fieldPath, message) for other fields.
value, formValues, get(path), format(template, values)
Example: if (value < 0) return 'Must be positive';
if (get('confirm') !== value) return 'Must match password';
addFieldError('otherField', 'Invalid');`}
                value={selectedNode.customValidation ?? ''}
                onChange={(e) => onUpdate(selectedNode.id, { customValidation: e.target.value || undefined })}
                rows={6}
                style={{ fontFamily: 'monospace', fontSize: 12 }}
              />
            </Form.Item>
          </PropSection>
        )}
        {(selectedNode.type === FIELD_TYPES.RADIO || selectedNode.type === FIELD_TYPES.CHECKBOX) && (
          <PropSection title="Display">
            <Form.Item name="optionDirection" label="Option Layout">
              <Select>
                <Option value="horizontal">Horizontal</Option>
                <Option value="vertical">Vertical</Option>
              </Select>
            </Form.Item>
          </PropSection>
        )}
        {selectedNode.type === FIELD_TYPES.DYNAMIC_TABLE && (
          <PropSection title="Table">
          <Form.Item label="Min Rows">
            <InputNumber
              min={0}
              placeholder="e.g. 2"
              value={selectedNode.minRows}
              onChange={(v) => onUpdate(selectedNode.id, { minRows: v ?? undefined })}
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item label="Min Rows Message">
            <Input
              placeholder="e.g. At least 2 passengers"
              value={selectedNode.minRowsMessage ?? ''}
              onChange={(e) => onUpdate(selectedNode.id, { minRowsMessage: e.target.value || undefined })}
            />
          </Form.Item>
          <Form.Item label="Max Rows">
            <InputNumber
              min={0}
              placeholder="e.g. 10"
              value={selectedNode.maxRows}
              onChange={(v) => onUpdate(selectedNode.id, { maxRows: v ?? undefined })}
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item label="Max Rows Message">
            <Input
              placeholder="e.g. At most 10 rows allowed"
              value={selectedNode.maxRowsMessage ?? ''}
              onChange={(e) => onUpdate(selectedNode.id, { maxRowsMessage: e.target.value || undefined })}
            />
          </Form.Item>
          <Form.Item label="Custom Table Validation">
            <Input.TextArea
              placeholder={`addError(rowIndex, colKey, message, values?) - table cell
addFieldError(fieldPath, message, values?) - any form field (no row index)
  fieldPath: 'endField' or ['section','field']
get('fieldPath') - access form field
format(template, values) - interpolate {{key}} in message
Example: table cell + field-level errors
let total = 0;
for (let i = 0; i < rows.length; i++) total += parseFloat(rows[i]?.percentage) || 0;
if (total > 100) addError(rows.length-1, 'percentage', 'Total {{total}}% exceeds 100%', { total });
const endVal = get('endField');
if (rows.length && Number(rows[rows.length-1]?.to) !== Number(endVal))
  addFieldError('endField', 'Must equal last row To ({{endVal}})', { endVal });`}
              value={selectedNode.tableValidation ?? ''}
              onChange={(e) => onUpdate(selectedNode.id, { tableValidation: e.target.value || undefined })}
              rows={10}
              style={{ fontFamily: 'monospace', fontSize: 12 }}
            />
          </Form.Item>
          <Form.Item label="Table Columns">
            <div className="options-editor">
              {(selectedNode.columns || []).map((col, idx) => (
                <div key={`${selectedNode.id}-col-${idx}`} style={{ marginBottom: 12, padding: 8, border: '1px solid #e8e8e8', borderRadius: 6 }}>
                  <Space wrap style={{ marginBottom: 6 }}>
                    <Input
                      placeholder="Key (e.g. col1)"
                      value={col.key}
                      onChange={(e) => {
                        const cols = [...(selectedNode.columns || [])];
                        cols[idx] = { ...cols[idx], key: e.target.value };
                        onUpdate(selectedNode.id, { columns: cols });
                      }}
                      onBlur={(e) => {
                        const val = e.target.value?.trim();
                        if (!val) {
                          const cols = [...(selectedNode.columns || [])];
                          cols[idx] = { ...cols[idx], key: `col${idx + 1}` };
                          onUpdate(selectedNode.id, { columns: cols });
                        }
                      }}
                      style={{ width: 80 }}
                    />
                    <Input
                      placeholder="Label"
                      value={col.label}
                      onChange={(e) => {
                        const cols = [...(selectedNode.columns || [])];
                        cols[idx] = { ...cols[idx], label: e.target.value };
                        onUpdate(selectedNode.id, { columns: cols });
                      }}
                      style={{ width: 100 }}
                    />
                    <Select
                      value={col.type}
                      onChange={(v) => {
                        const cols = [...(selectedNode.columns || [])];
                        cols[idx] = { ...cols[idx], type: v, options: v === 'select' ? [{ label: 'Option 1', value: 'opt1' }] : undefined };
                        onUpdate(selectedNode.id, { columns: cols });
                      }}
                      style={{ width: 110 }}
                    >
                      {TABLE_COLUMN_TYPES.map((t) => <Option key={t} value={t}>{FIELD_LABELS[t] || t}</Option>)}
                    </Select>
                    <span style={{ fontSize: 12 }}>Required</span>
                    <Switch
                      size="small"
                      checked={col.required}
                      onChange={(v) => {
                        const cols = [...(selectedNode.columns || [])];
                        cols[idx] = { ...cols[idx], required: v };
                        onUpdate(selectedNode.id, { columns: cols });
                      }}
                    />
                    <Button type="text" danger size="small" icon={<DeleteOutlined />} onClick={() => {
                      const cols = (selectedNode.columns || []).filter((_, i) => i !== idx);
                      onUpdate(selectedNode.id, { columns: cols });
                    }} />
                  </Space>
                  {col.type === 'select' && (
                    <div style={{ marginTop: 6 }}>
                      <Space style={{ marginBottom: 6 }}>
                        <span style={{ fontSize: 12 }}>Enable Search</span>
                        <Switch
                          size="small"
                          checked={col.showSearch !== false}
                          onChange={(v) => {
                            const cols = [...(selectedNode.columns || [])];
                            cols[idx] = { ...cols[idx], showSearch: v };
                            onUpdate(selectedNode.id, { columns: cols });
                          }}
                        />
                      </Space>
                      <Space style={{ marginBottom: 6 }}>
                        <span style={{ fontSize: 12 }}>Options:</span>
                        <Select
                          size="small"
                          value={col.optionsSource || 'static'}
                          onChange={(v) => {
                            const cols = [...(selectedNode.columns || [])];
                            cols[idx] = { ...cols[idx], optionsSource: v, masterKey: v === 'master' ? (cols[idx].masterKey || '') : undefined };
                            onUpdate(selectedNode.id, { columns: cols });
                          }}
                          style={{ width: 110 }}
                        >
                          <Option value="static">Static</Option>
                          <Option value="master">Master</Option>
                          <Option value="api">API</Option>
                        </Select>
                        {col.optionsSource === 'master' && (
                          <Input
                            size="small"
                            placeholder="Master key"
                            value={col.masterKey ?? ''}
                            onChange={(e) => {
                              const cols = [...(selectedNode.columns || [])];
                              cols[idx] = { ...cols[idx], masterKey: e.target.value || undefined };
                              onUpdate(selectedNode.id, { columns: cols });
                            }}
                            style={{ width: 120 }}
                          />
                        )}
                        {col.optionsSource === 'api' && (
                          <>
                            <Select
                              size="small"
                              value={col.apiMethod || 'GET'}
                              onChange={(v) => {
                                const cols = [...(selectedNode.columns || [])];
                                cols[idx] = { ...cols[idx], apiMethod: v };
                                onUpdate(selectedNode.id, { columns: cols });
                              }}
                              style={{ width: 70 }}
                            >
                              <Option value="GET">GET</Option>
                              <Option value="POST">POST</Option>
                            </Select>
                            <Input
                              size="small"
                              placeholder="Endpoint"
                              value={col.apiEndpoint ?? ''}
                              onChange={(e) => {
                                const cols = [...(selectedNode.columns || [])];
                                cols[idx] = { ...cols[idx], apiEndpoint: e.target.value || undefined };
                                onUpdate(selectedNode.id, { columns: cols });
                              }}
                              style={{ width: 180 }}
                            />
                            <Input
                              size="small"
                              placeholder='Payload: {"search":"{{search}}"}' 
                              value={col.apiPayload ?? ''}
                              onChange={(e) => {
                                const cols = [...(selectedNode.columns || [])];
                                cols[idx] = { ...cols[idx], apiPayload: e.target.value || undefined };
                                onUpdate(selectedNode.id, { columns: cols });
                              }}
                              style={{ width: 160 }}
                            />
                          </>
                        )}
                      </Space>
                      {col.optionsSource !== 'master' && col.optionsSource !== 'api' && (col.options || []).map((o, oi) => (
                        <Space key={oi} style={{ marginBottom: 4 }}>
                          <Input placeholder="Label" value={o.label} onChange={(e) => {
                            const cols = [...(selectedNode.columns || [])];
                            const opts = [...(cols[idx].options || [])];
                            opts[oi] = { ...opts[oi], label: e.target.value };
                            cols[idx] = { ...cols[idx], options: opts };
                            onUpdate(selectedNode.id, { columns: cols });
                          }} style={{ width: 80 }} />
                          <Input placeholder="Value" value={o.value} onChange={(e) => {
                            const cols = [...(selectedNode.columns || [])];
                            const opts = [...(cols[idx].options || [])];
                            opts[oi] = { ...opts[oi], value: e.target.value };
                            cols[idx] = { ...cols[idx], options: opts };
                            onUpdate(selectedNode.id, { columns: cols });
                          }} style={{ width: 60 }} />
                          <Button type="text" danger size="small" icon={<DeleteOutlined />} onClick={() => {
                            const cols = [...(selectedNode.columns || [])];
                            const opts = (cols[idx].options || []).filter((_, i) => i !== oi);
                            cols[idx] = { ...cols[idx], options: opts };
                            onUpdate(selectedNode.id, { columns: cols });
                          }} />
                        </Space>
                      ))}
                      {col.optionsSource !== 'master' && col.optionsSource !== 'api' && (
                        <Button type="dashed" size="small" icon={<PlusOutlined />} onClick={() => {
                          const cols = [...(selectedNode.columns || [])];
                          const opts = [...(cols[idx].options || []), { label: `Option ${(cols[idx].options || []).length + 1}`, value: `opt${(cols[idx].options || []).length + 1}` }];
                          cols[idx] = { ...cols[idx], options: opts };
                          onUpdate(selectedNode.id, { columns: cols });
                        }}>Add option</Button>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <Button type="dashed" size="small" icon={<PlusOutlined />} onClick={() => {
                const cols = [...(selectedNode.columns || []), { key: `col${(selectedNode.columns || []).length + 1}`, label: `Field ${(selectedNode.columns || []).length + 1}`, type: 'input', required: false }];
                onUpdate(selectedNode.id, { columns: cols });
              }}>Add column</Button>
            </div>
          </Form.Item>
          </PropSection>
        )}
        {(selectedNode.type === FIELD_TYPES.RADIO || selectedNode.type === FIELD_TYPES.SELECT || selectedNode.type === FIELD_TYPES.CHECKBOX) && (
          <PropSection title="Options">
          <Form.Item name="optionsSource" label="Source">
            <Select>
              <Option value="static">Static</Option>
              <Option value="master">Master Options</Option>
              <Option value="api">API</Option>
            </Select>
          </Form.Item>
          {selectedNode.optionsSource === 'master' ? (
            <>
              <Form.Item name="showSearch" label="Enable Search" valuePropName="checked">
                <Switch checked={selectedNode.showSearch !== false} onChange={(v) => onUpdate(selectedNode.id, { showSearch: v })} />
              </Form.Item>
              <Form.Item name="masterKey" label="Master Key">
                <Input placeholder="e.g. TYPE_OF_FACILITY" />
              </Form.Item>
            </>
          ) : selectedNode.optionsSource === 'api' ? (
            <>
              <Form.Item name="showSearch" label="Enable Search" valuePropName="checked">
                <Switch checked={selectedNode.showSearch !== false} onChange={(v) => onUpdate(selectedNode.id, { showSearch: v })} />
              </Form.Item>
              <Form.Item name="apiMethod" label="Method">
                <Select>
                  <Option value="GET">GET</Option>
                  <Option value="POST">POST</Option>
                </Select>
              </Form.Item>
              <Form.Item name="apiEndpoint" label="Endpoint">
                <Input placeholder="http://localhost:3005/options or /api/search?q={{search}}" />
              </Form.Item>
              <Form.Item name="apiPayload" label="Payload (JSON)">
                <Input.TextArea
                  placeholder='{"search": "{{search}}", "limit": 10}
GET: params in URL. POST: payload in body. No client-side filter.'
                  rows={3}
                  style={{ fontFamily: 'monospace', fontSize: 12 }}
                />
              </Form.Item>
            </>
          ) : (
          <>
          <Form.Item name="showSearch" label="Enable Search" valuePropName="checked">
            <Switch checked={selectedNode.showSearch !== false} onChange={(v) => onUpdate(selectedNode.id, { showSearch: v })} />
          </Form.Item>
          <Form.Item label="Options">
            <div className="options-editor">
              {(selectedNode.options || []).map((opt, idx) => (
                <Space key={idx} style={{ marginBottom: 8, display: 'flex' }} align="baseline">
                  <Input
                    placeholder="Label"
                    value={opt.label}
                    onChange={(e) => {
                      const opts = [...(selectedNode.options || [])];
                      opts[idx] = { ...opts[idx], label: e.target.value };
                      onUpdate(selectedNode.id, { options: opts });
                    }}
                    style={{ width: 100 }}
                  />
                  <Input
                    placeholder="Value"
                    value={opt.value}
                    onChange={(e) => {
                      const opts = [...(selectedNode.options || [])];
                      opts[idx] = { ...opts[idx], value: e.target.value };
                      onUpdate(selectedNode.id, { options: opts });
                    }}
                    style={{ width: 80 }}
                  />
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    onClick={() => {
                      const opts = (selectedNode.options || []).filter((_, i) => i !== idx);
                      onUpdate(selectedNode.id, { options: opts });
                    }}
                  />
                </Space>
              ))}
              <Button
                type="dashed"
                size="small"
                icon={<PlusOutlined />}
                onClick={() => {
                  const opts = [...(selectedNode.options || []), { label: `Option ${(selectedNode.options || []).length + 1}`, value: `opt${(selectedNode.options || []).length + 1}` }];
                  onUpdate(selectedNode.id, { options: opts });
                }}
              >
                Add option
              </Button>
            </div>
          </Form.Item>
          </>
          )}
          </PropSection>
        )}
        <PropSection title="Layout">
        <Form.Item name="colSpan" label="Column Span">
          <Select placeholder="Auto (4 cols)" allowClear>
            {LABEL_SPAN_OPTIONS.map((opt) => (
              <Option key={opt.value} value={opt.value}>{opt.label}</Option>
            ))}
          </Select>
        </Form.Item>
        {!isLineBreaker && !isTitle && (
          <Form.Item name="labelSpan" label="Label Span">
            <Select placeholder="Use form default" allowClear>
              {LABEL_SPAN_OPTIONS.map((opt) => (
                <Option key={opt.value} value={opt.value}>{opt.label}</Option>
              ))}
            </Select>
          </Form.Item>
        )}
        </PropSection>
      </Form>
    </div>
  );
}
