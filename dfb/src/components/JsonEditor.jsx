import { useState, useEffect } from 'react';
import { Input, Button, Tabs } from 'antd';

const { TextArea } = Input;

export default function JsonEditor({ schema, onSchemaChange }) {
  const [schemaValue, setSchemaValue] = useState(JSON.stringify(schema, null, 2));
  const [initialValuesValue, setInitialValuesValue] = useState(JSON.stringify(schema?.initialValues || {}, null, 2));
  const [masterOptionsValue, setMasterOptionsValue] = useState(JSON.stringify(schema?.masterOptions || {}, null, 2));
  const [error, setError] = useState(null);

  useEffect(() => {
    setSchemaValue(JSON.stringify(schema, null, 2));
    setInitialValuesValue(JSON.stringify(schema?.initialValues || {}, null, 2));
    setMasterOptionsValue(JSON.stringify(schema?.masterOptions || {}, null, 2));
  }, [schema]);

  const applySchema = () => {
    setError(null);
    try {
      const parsed = JSON.parse(schemaValue);
      if (parsed && typeof parsed === 'object') {
        const next = {
          id: 'root',
          type: 'root',
          ...parsed,
          children: parsed.children || [],
          initialValues: parsed.initialValues ?? schema?.initialValues ?? {},
        };
        onSchemaChange(() => next);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const applyInitialValues = () => {
    setError(null);
    try {
      const parsed = JSON.parse(initialValuesValue);
      if (parsed && typeof parsed === 'object') {
        onSchemaChange((prev) => ({ ...prev, initialValues: parsed }));
      } else {
        setError('Must be a JSON object');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const applyMasterOptions = () => {
    setError(null);
    try {
      const parsed = JSON.parse(masterOptionsValue);
      if (parsed && typeof parsed === 'object') {
        onSchemaChange((prev) => ({ ...prev, masterOptions: parsed }));
      } else {
        setError('Must be a JSON object');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const applyAll = () => {
    setError(null);
    try {
      const schemaParsed = JSON.parse(schemaValue);
      const initialParsed = JSON.parse(initialValuesValue);
      const masterParsed = JSON.parse(masterOptionsValue);
      if (schemaParsed && typeof schemaParsed === 'object') {
        const next = {
          id: 'root',
          type: 'root',
          ...schemaParsed,
          children: schemaParsed.children || [],
          initialValues: typeof initialParsed === 'object' ? initialParsed : {},
          masterOptions: typeof masterParsed === 'object' ? masterParsed : {},
        };
        onSchemaChange(() => next);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="json-editor">
      <Tabs
        items={[
          {
            key: 'schema',
            label: 'Schema',
            children: (
              <>
                <TextArea
                  value={schemaValue}
                  onChange={(e) => { setSchemaValue(e.target.value); setError(null); }}
                  rows={16}
                  className={`form-json-input ${error ? 'has-error' : ''}`}
                  placeholder='{"id":"root","type":"root","children":[]}'
                />
                <div style={{ marginTop: 8 }}>
                  <Button type="primary" onClick={applySchema}>Apply Schema</Button>
                  <Button type="default" onClick={applyAll} style={{ marginLeft: 8 }}>Apply All</Button>
                </div>
              </>
            ),
          },
          {
            key: 'initialValues',
            label: 'Initial Values',
            children: (
              <>
                <TextArea
                  value={initialValuesValue}
                  onChange={(e) => { setInitialValuesValue(e.target.value); setError(null); }}
                  rows={16}
                  className={`form-json-input ${error ? 'has-error' : ''}`}
                  placeholder='{"field_name":"value","data":{"name":"John"}}'
                />
                <div style={{ marginTop: 8 }}>
                  <Button type="primary" onClick={applyInitialValues}>Apply Initial Values</Button>
                  <Button type="default" onClick={applyAll} style={{ marginLeft: 8 }}>Apply All</Button>
                </div>
              </>
            ),
          },
          {
            key: 'masterOptions',
            label: 'Master Options',
            children: (
              <>
                <TextArea
                  value={masterOptionsValue}
                  onChange={(e) => { setMasterOptionsValue(e.target.value); setError(null); }}
                  rows={16}
                  className={`form-json-input ${error ? 'has-error' : ''}`}
                  placeholder='{"TYPE_OF_FACILITY":[{"label":"Residential","value":"residential"},{"label":"Commercial","value":"commercial"}]}'
                />
                <div style={{ marginTop: 8 }}>
                  <Button type="primary" onClick={applyMasterOptions}>Apply Master Options</Button>
                  <Button type="default" onClick={applyAll} style={{ marginLeft: 8 }}>Apply All</Button>
                </div>
              </>
            ),
          },
        ]}
      />
      {error && <div className="json-error">{error}</div>}
    </div>
  );
}
