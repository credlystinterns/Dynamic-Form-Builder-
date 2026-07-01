import React from 'react';
import { useDroppable, useDraggable } from '@dnd-kit/core';
import { Card } from 'antd';
import { DeleteOutlined, CopyOutlined } from '@ant-design/icons';

function DropSlot({ parentId, insertIndex, acceptsSection, acceptsField, vertical }) {
  const id = `drop-${parentId}-${insertIndex}`;
  const { setNodeRef, isOver } = useDroppable({
    id,
    data: { parentId, insertIndex, acceptsSection, acceptsField },
  });
  return (
    <div
      ref={setNodeRef}
      className={`drop-slot section-slot ${vertical ? 'vertical' : ''} ${isOver ? 'drop-over' : ''}`}
      style={vertical ? { width: '100%', minHeight: 8 } : { minWidth: 6, minHeight: 36, flex: '0 0 6px' }}
    />
  );
}

export default function BuilderNode({ node, parentId, index, selectedId, onSelect, onRemove, onClone, onUpdate, renderNode }) {
  const isSection = node.type === 'section';

  const { setNodeRef: setDragRef, attributes: dragAttrs, listeners: dragListeners } = useDraggable({
    id: node.id,
    data: { node, parentId, index },
  });

  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: node.id,
    data: { parentId: node.id, acceptsSection: true, acceptsField: true, insertIndex: undefined },
  });

  const combinedRef = (el) => { setDragRef(el); if (isSection) setDropRef(el); };

  const handleSelect = (e) => {
    e.stopPropagation();
    onSelect(node.id);
  };

  const handleRemove = (e) => {
    e.stopPropagation();
    onRemove(node.id);
  };

  const handleClone = (e) => {
    e.stopPropagation();
    onClone?.(node.id, parentId, index);
  };

  if (isSection) {
    const showCard = node.showCard !== false;
    const sectionLabel = node.title != null && node.title !== '' ? node.title : 'Section';
    const sectionContent = (
      <div
        className={`section-content layout-${node.layoutDirection || 'horizontal'}`}
        style={{
          display: 'flex',
          flexDirection: node.layoutDirection === 'vertical' ? 'column' : 'row',
          flexWrap: 'wrap',
          gap: '8px',
          minHeight: 80,
        }}
      >
        {(node.children || []).length === 0 ? (
          <DropSlot parentId={node.id} insertIndex={0} acceptsSection={true} acceptsField={true} vertical={node.layoutDirection === 'vertical'} />
        ) : (
          <>
            {(node.children || []).map((child, i) => (
              <React.Fragment key={child.id}>
                    <DropSlot parentId={node.id} insertIndex={i} acceptsSection={true} acceptsField={true} vertical={node.layoutDirection === 'vertical'} />
                {renderNode(child, node.id, i)}
              </React.Fragment>
            ))}
                <DropSlot parentId={node.id} insertIndex={(node.children || []).length} acceptsSection={true} acceptsField={true} vertical={node.layoutDirection === 'vertical'} />
          </>
        )}
      </div>
    );
    const sectionHeader = (
      <div className="section-header">
        <span className="node-type" {...dragListeners} {...dragAttrs}>{sectionLabel}</span>
        <span className="node-actions">
          <CopyOutlined className="node-clone" onClick={handleClone} title="Clone" />
          <DeleteOutlined className="node-remove" onClick={handleRemove} />
        </span>
      </div>
    );
    return (
      <div ref={combinedRef} className={`builder-node section-wrapper ${!showCard ? 'field-row' : ''} ${selectedId === node.id ? 'selected' : ''}`} onClick={handleSelect}>
        {showCard ? (
          <Card title={sectionHeader} size="small" className={`section-card ${isOver ? 'drop-over' : ''}`}>
            {sectionContent}
          </Card>
        ) : (
          <div className={`section-card field-row-card ${isOver ? 'drop-over' : ''}`}>
            <div className="section-header field-row-header">{sectionHeader}</div>
            {sectionContent}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={combinedRef} className={`builder-node field ${selectedId === node.id ? 'selected' : ''}`} onClick={handleSelect}>
      <div className="node-header">
        <span className="node-type" {...dragListeners} {...dragAttrs}>{node.label || node.type}</span>
        <span className="node-actions">
          <CopyOutlined className="node-clone" onClick={handleClone} title="Clone" />
          <DeleteOutlined className="node-remove" onClick={handleRemove} />
        </span>
      </div>
      <div className="field-preview">[{node.type}] {node.label}</div>
    </div>
  );
}
