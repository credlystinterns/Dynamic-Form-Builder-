import { useDroppable } from '@dnd-kit/core';
import { Empty, Select } from 'antd';
import BuilderNode from './BuilderNode';
import { LABEL_SPAN_OPTIONS } from '../constants/fieldTypes';

const { Option } = Select;
import { removeNode, findNode, cloneNode, insertAt } from '../utils/schemaUtils';

function RootDropSlot({ parentId, insertIndex }) {
  const id = `drop-${parentId}-${insertIndex}`;
  const { setNodeRef, isOver } = useDroppable({
    id,
    data: { parentId, insertIndex, acceptsSection: true, acceptsField: false },
  });
  return (
    <div
      ref={setNodeRef}
      className={`drop-slot root-slot ${isOver ? 'drop-over' : ''}`}
      style={{ width: '100%', minHeight: 12 }}
    />
  );
}

function DroppableZone({ id, children, parentId, acceptsSection, acceptsField, minHeight }) {
  const { setNodeRef, isOver } = useDroppable({
    id,
    data: { parentId: parentId ?? id, acceptsSection, acceptsField },
  });

  return (
    <div ref={setNodeRef} className={`droppable-zone ${isOver ? 'drop-over' : ''}`} style={{ minHeight: minHeight || 60 }}>
      {children}
    </div>
  );
}

export default function BuilderCanvas({ schema, onSchemaChange, selectedId, onSelect, onUpdate }) {
  const rootId = 'root';

  const handleRemove = (id) => {
    onSchemaChange((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      removeNode(next, id);
      return next;
    });
    if (selectedId === id) onSelect(null);
  };

  const handleClone = (nodeId, parentId, index) => {
    onSchemaChange((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      const node = findNode(next, nodeId);
      if (!node) return prev;
      const cloned = cloneNode(node);
      cloned.parentId = parentId;
      const ok = insertAt(next, parentId, cloned, index + 1);
      if (ok) onSelect(cloned.id);
      return next;
    });
  };

  const renderNode = (node, parentId, index) => (
    <BuilderNode
      key={node.id}
      node={node}
      parentId={parentId}
      index={index}
      selectedId={selectedId}
      onSelect={onSelect}
      onRemove={handleRemove}
      onClone={handleClone}
      onUpdate={onUpdate}
      renderNode={renderNode}
    />
  );

  const rootChildren = schema?.children || [];
  const hasContent = rootChildren.length > 0;

  return (
    <div className="builder-canvas">
      <div className="form-config-bar">
        <span className="form-config-label">Layout</span>
        <Select
          value={schema?.formLayout || 'horizontal'}
          onChange={(v) => onUpdate('root', { formLayout: v })}
          size="small"
          style={{ width: 110 }}
        >
          <Option value="horizontal">Horizontal</Option>
          <Option value="vertical">Vertical</Option>
        </Select>
        {schema?.formLayout === 'horizontal' && (
          <>
            <span className="form-config-label">Label span</span>
            <Select
              value={schema?.labelCol?.span ?? 6}
              onChange={(v) => onUpdate('root', { labelCol: { span: Number(v) }, wrapperCol: { span: 24 - Number(v) } })}
              size="small"
              style={{ width: 120 }}
            >
              {LABEL_SPAN_OPTIONS.map((opt) => (
                <Option key={opt.value} value={opt.value}>{opt.label}</Option>
              ))}
            </Select>
            <span className="form-config-label">Wrapper span</span>
            <Select
              value={schema?.wrapperCol?.span ?? 18}
              onChange={(v) => onUpdate('root', { wrapperCol: { span: Number(v) }, labelCol: { span: 24 - Number(v) } })}
              size="small"
              style={{ width: 120 }}
            >
              {LABEL_SPAN_OPTIONS.map((opt) => (
                <Option key={opt.value} value={opt.value}>{opt.label}</Option>
              ))}
            </Select>
          </>
        )}
      </div>
      <DroppableZone id={rootId} parentId={rootId} acceptsSection={true} acceptsField={false} minHeight={hasContent ? undefined : 200}>
        {hasContent ? (
          <div className="canvas-content"> 
            {rootChildren.flatMap((node, i) => [
              <RootDropSlot key={`slot-${i}`} parentId={rootId} insertIndex={i} />,
              <div key={node.id}>{renderNode(node, rootId, i)}</div>,
            ])}
            <RootDropSlot key={`slot-${rootChildren.length}`} parentId={rootId} insertIndex={rootChildren.length} />
          </div>
        ) : (
          <Empty description="Drop Section first, then drop fields inside the card." className="canvas-empty" />
        )}
      </DroppableZone>
    </div>
  );
}
