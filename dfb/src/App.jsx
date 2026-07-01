import { useState, useCallback } from 'react';
import { DndContext, DragOverlay } from '@dnd-kit/core';
import { Layout, Tabs, Card } from 'antd';
import FieldsPalette from './components/FieldsPalette';
import BuilderCanvas from './components/BuilderCanvas';
import FieldProperties from './components/FieldProperties';
import FormPreview from './components/FormPreview';
import JsonEditor from './components/JsonEditor';
import { findNode, moveNode } from './utils/schemaUtils';
import './App.css';

const { Sider, Content } = Layout;

const initialSchema = {
  id: 'root',
  type: 'root',
  formLayout: 'horizontal',
  labelCol: { span: 6 },
  wrapperCol: { span: 18 },
  masterOptions: {},
  children: [],
};

export default function App() {
  const [schema, setSchema] = useState(initialSchema);
  const [selectedId, setSelectedId] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [activeId, setActiveId] = useState(null);

  const selectedNode = selectedId ? findNode(schema, selectedId) : null;

  const handleDragStart = (event) => setActiveId(event.active.id);
  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;

    const dragData = active.data?.current || {};
    const dropData = over.data?.current || {};
    const parentId = dropData.parentId ?? (over.id === 'root' ? 'root' : null);
    const insertIndex = dropData.insertIndex;
    const acceptsSection = dropData.acceptsSection !== false;
    const acceptsField = dropData.acceptsField !== false;

    const isFromPalette = !!dragData.type;
    const isLayout = dragData.isLayout;
    const existingNode = dragData.node;

    if (isFromPalette) {
      let type = dragData.type;
      if (typeof type === 'string') type = type.replace(/^layout-|^field-/, '') || type;
      if (isLayout && !acceptsSection) return;
      if (!isLayout && !acceptsField) return;

      const resolvedParentId = parentId ?? over.id ?? 'root';
      const resolvedIndex = typeof insertIndex === 'number' ? insertIndex : undefined;

      setSchema((prev) => {
        const next = JSON.parse(JSON.stringify(prev));
        const p = resolvedParentId === 'root' ? next : findNode(next, resolvedParentId);
        if (!p) return prev;
        const newItem = isLayout ? createSection(resolvedParentId, dragData.showCard) : createField(type, resolvedParentId);
        if (!p.children) p.children = [];
        if (typeof resolvedIndex === 'number') {
          p.children.splice(resolvedIndex, 0, newItem);
        } else {
          p.children.push(newItem);
        }
        return next;
      });
      return;
    }

    if (existingNode && typeof insertIndex === 'number' && parentId) {
      setSchema((prev) => {
        const next = JSON.parse(JSON.stringify(prev));
        const ok = moveNode(next, existingNode.id, parentId, insertIndex);
        return ok ? next : prev;
      });
    }
  };

  const handleSchemaChange = useCallback((updater) => setSchema(updater), []);
  const handleUpdate = useCallback((id, updates) => {
    setSchema((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      const node = findNode(next, id);
      if (node) Object.assign(node, updates);
      return next;
    });
  }, []);

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <Layout className="app-layout">
        <Sider width={200} className="left-sider"><FieldsPalette /></Sider>
        <Content className="main-content">
          <Tabs
            defaultActiveKey="builder"
            items={[
              { key: 'builder', label: 'Builder', children: <BuilderCanvas schema={schema} onSchemaChange={handleSchemaChange} selectedId={selectedId} onSelect={setSelectedId} onUpdate={handleUpdate} /> },
              { key: 'preview', label: 'Live Preview', children: <Card className="preview-card"><FormPreview schema={schema} formValues={formValues} onValuesChange={setFormValues} /></Card> },
              { key: 'json', label: 'JSON', children: <Card className="preview-card"><JsonEditor schema={schema} onSchemaChange={handleSchemaChange} /></Card> },
            ]}
          />
        </Content>
        <Sider width={260} className="right-sider"><FieldProperties selectedNode={selectedNode} schema={schema} onUpdate={handleUpdate} /></Sider>
      </Layout>
      <DragOverlay>{activeId ? <div className="drag-overlay-item">{activeId}</div> : null}</DragOverlay>
    </DndContext>
  );
}

function createSection(parentId, showCard = true) {
  const id = `section-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return {
    id,
    type: 'section',
    parentId,
    title: null,
    layoutDirection: 'horizontal',
    showCard: showCard !== false,
    children: [],
  };
}

function createField(type, parentId) {
  const id = `field-${type}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const colSpan = 6;
  const isStatic = ['line-breaker', 'title'].includes(type);
  const isDynamicTable = type === 'dynamic-table';
  return {
    id,
    type,
    parentId,
    name: isStatic ? undefined : `field_${id.slice(-6)}`,
    label: type === 'title' ? 'Title' : type.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    placeholder: '',
    hidePlaceholder: false,
    defaultValue: undefined,
    required: type === 'radio',
    disabled: false,
    columns: isDynamicTable ? [
      { key: 'col1', label: 'Field 1', type: 'input', required: true },
      { key: 'col2', label: 'Field 2', type: 'select', required: false, options: [{ label: 'Option 1', value: 'opt1' }] },
    ] : undefined,
    options: type === 'radio'
      ? [{ label: 'Option 1', value: 'opt1' }, { label: 'Option 2', value: 'opt2' }, { label: 'Option 3', value: 'opt3' }]
      : type === 'select' ? [{ label: 'Option 1', value: 'opt1' }] : undefined,
    optionsSource: (type === 'radio' || type === 'select' || type === 'checkbox') ? 'static' : undefined,
    optionDirection: (type === 'radio' || type === 'checkbox') ? 'horizontal' : undefined,
    colSpan: type === 'line-breaker' || isDynamicTable ? 24 : colSpan,
    level: type === 'title' ? 5 : undefined,
  };
}
