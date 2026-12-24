import React, { useState } from 'react';
import AppEditableTable from '../components/AppEditableTable';
import { Demo } from './playgroundUi';

const COLUMNS = [
  { key: 'glAccount', label: 'GL Account', width: 100 },
  { key: 'costCenter', label: 'Cost Center', width: 110 },
  { key: 'amount', label: 'Amount', width: 130 },
  { key: 'description', label: 'Description', width: 180 },
];

const EditableTableSection = () => {
  const [rows, setRows] = useState([{ id: 'a' }, { id: 'b', glAccount: '610400' }]);
  const [completed, setCompleted] = useState(false);

  return (
    <>
      <Demo title={completed ? 'Live: completed' : 'Live: type, add rows, tick rows and delete them'}>
        <AppEditableTable title="Direct Voucher Manual Input" columns={COLUMNS} rows={rows} onChange={setRows} completeLabel="Coding Complete" onComplete={() => setCompleted(true)} />
      </Demo>
      <Demo title="Disabled, with a notice">
        <AppEditableTable
          title="Purchase Order"
          columns={[{ key: 'poNumber', label: 'PO Number', width: 240 }]}
          rows={[{ id: 'p', poNumber: '5500212902' }]}
          addLabel="Add PO"
          deleteLabel="Delete PO"
          completeLabel="PO Complete"
          notice="Not available yet: these rows cannot be saved."
          disabled
        />
      </Demo>
    </>
  );
};

export default EditableTableSection;
