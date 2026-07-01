# Dynamic Form Builder

Ant Design-based dynamic form builder with drag-and-drop, layout support, and Frappe-like conditional logic.

## Features

- **Three-panel layout**: Left (fields palette), Center (canvas), Right (field properties)
- **Layout-first workflow**: Drop layouts (2/3/4 column split, row, grid) first, then drop fields inside columns
- **All Ant Design field types**: Input, Textarea, Number, Select, Radio, Checkbox, Switch, DatePicker, TimePicker, RangePicker, Upload, Rate, Slider, Cascader, TreeSelect, AutoComplete, Mentions, Divider, Static Text
- **Form layout options**: Horizontal, vertical per field (labelCol/wrapperCol)
- **Frappe-like conditions** (live in preview):
  - **Hidden condition**: Show/hide fields based on other field values
  - **Label condition**: Dynamic labels based on conditions
  - **Validation**: Required and conditional rules
- **Operators**: `==`, `!=`, `>`, `>=`, `<`, `<=`, `in`, `not in`, `is`, `is not` (with `empty`/`set` for is/is not)

## Setup

```bash
npm install
npm run dev
```

## Usage

1. **Add layout**: Drag "2 Column Split" (or 3/4 column) from the left palette to the center canvas
2. **Add fields**: Drag fields (Input, Select, etc.) into the column drop zones
3. **Configure**: Select a field and edit properties in the right panel
4. **Conditions**: Add hidden/label conditions in the properties panel
5. **Preview**: Switch to "Live Preview" tab to test the form with conditions 

## Project Structure

```
src/
├── components/
│   ├── FieldsPalette.jsx   # Left panel - draggable fields & layouts
│   ├── BuilderCanvas.jsx   # Center - drop zone & builder nodes
│   ├── BuilderNode.jsx     # Layout/field/column nodes
│   ├── FieldProperties.jsx # Right panel - property editor
│   └── FormPreview.jsx     # Live form renderer with conditions
├── constants/fieldTypes.js # Field & layout type definitions
├── utils/
│   ├── conditionEngine.js # Condition evaluation (hidden, label, validation)
│   └── schemaUtils.js     # Schema helpers
└── App.jsx
```


