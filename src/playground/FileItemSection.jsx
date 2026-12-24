import React, { useState } from 'react';
import AppFileItem from '../components/AppFileItem';
import { Demo } from './playgroundUi';

const FileItemSection = () => {
  const [name, setName] = useState('Data-file.csv');

  return (
    <>
      <Demo title="With the remove button (click the trash; click the text below to bring the row back)">
        {name
          ? <AppFileItem fileName={name} onRemove={() => setName('')} />
          : <button type="button" onClick={() => setName('Data-file.csv')}>Show the row again</button>}
      </Demo>
      <Demo title="A long name, the button disabled (while saving)">
        <AppFileItem fileName="invoice-september-2026-scanned-copy-with-a-very-long-file-name-for-testing.pdf" onRemove={() => {}} disabled />
      </Demo>
    </>
  );
};

export default FileItemSection;
