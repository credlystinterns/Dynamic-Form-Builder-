import { useDraggable } from '@dnd-kit/core';
import { Card } from 'antd';
import { FolderOutlined, EditOutlined, FormOutlined, NumberOutlined, SelectOutlined, CheckSquareOutlined, CalendarOutlined, MinusOutlined, FontSizeOutlined, PhoneOutlined, MailOutlined, TableOutlined } from '@ant-design/icons';
import { FIELD_TYPES, LAYOUT_TYPES, FIELD_LABELS, LAYOUT_LABELS } from '../constants/fieldTypes';

const ICON_MAP = {
  [FIELD_TYPES.INPUT]: <EditOutlined />,
  [FIELD_TYPES.TEXTAREA]: <FormOutlined />,
  [FIELD_TYPES.INPUT_NUMBER]: <NumberOutlined />,
  [FIELD_TYPES.SELECT]: <SelectOutlined />,
  [FIELD_TYPES.RADIO]: <CheckSquareOutlined />,
  [FIELD_TYPES.CHECKBOX]: <CheckSquareOutlined />,
  [FIELD_TYPES.SWITCH]: <CheckSquareOutlined />,
  [FIELD_TYPES.DATE_PICKER]: <CalendarOutlined />,
  [FIELD_TYPES.PHONE]: <PhoneOutlined />,
  [FIELD_TYPES.EMAIL]: <MailOutlined />,
  [FIELD_TYPES.DYNAMIC_TABLE]: <TableOutlined />,
  [FIELD_TYPES.LINE_BREAKER]: <MinusOutlined />,
  [FIELD_TYPES.TITLE]: <FontSizeOutlined />,
  [LAYOUT_TYPES.SECTION]: <FolderOutlined />,
  'field-row': <FolderOutlined />,
};

function DraggableItem({ id, type, label, isLayout, showCard }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id,
    data: { type: type === 'field-row' ? 'section' : type, isLayout, showCard },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`palette-item ${isDragging ? 'dragging' : ''}`}
    >
      <span className="palette-icon">{ICON_MAP[type] || <FormOutlined />}</span>
      <span>{label}</span>
    </div>
  );
}

export default function FieldsPalette() {
  const layouts = [
    { id: `layout-${LAYOUT_TYPES.SECTION}`, type: LAYOUT_TYPES.SECTION, label: LAYOUT_LABELS[LAYOUT_TYPES.SECTION], isLayout: true },
    { id: 'layout-field-row', type: 'field-row', label: LAYOUT_LABELS['field-row'], isLayout: true },
  ];
  const fields = Object.entries(FIELD_LABELS).map(([type, label]) => ({
    id: `field-${type}`,
    type,
    label,
    isLayout: false,
  }));

  return (
    <Card title="Fields" size="small" className="palette-card">
      <div className="palette-section">
        <div className="palette-section-title">Layout</div>
        <div className="palette-items">{layouts.map((item) => <DraggableItem key={item.id} {...item} />)}</div>
      </div>
      <div className="palette-section">
        <div className="palette-section-title">Fields</div>
        <div className="palette-items">{fields.map((item) => <DraggableItem key={item.id} {...item} />)}</div>
      </div>
    </Card>
  );
}
