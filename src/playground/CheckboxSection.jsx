import React, { useState } from 'react';
import AppCheckboxCard from '../components/AppCheckboxCard';
import { Demo } from './playgroundUi';

const CheckboxSection = () => {
  const [urgent, setUrgent] = useState(false);

  return (
    <>
      <Demo title="Unchecked / checked (click the card or press Space)">
        <AppCheckboxCard label="Urgent Invoice" checked={urgent} onChange={setUrgent} />
        <AppCheckboxCard label="Critical Vendor" checked onChange={() => {}} />
      </Demo>
      <Demo title="Disabled">
        <AppCheckboxCard label="Flow Turn Down" disabled />
        <AppCheckboxCard label="Flow Turn Down" checked disabled />
      </Demo>
    </>
  );
};

export default CheckboxSection;
