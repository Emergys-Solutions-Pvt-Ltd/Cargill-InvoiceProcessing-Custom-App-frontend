import React from 'react';
import AppReadOnlyField from '../components/AppReadOnlyField';
import { Demo } from './playgroundUi';

const ReadOnlyFieldSection = () => (
  <>
    <Demo title="Plain value, with the chevron (a dropdown that cannot be changed) and with the calendar (a date)">
      <div className="grid max-w-[522px] grid-cols-2 gap-4">
        <AppReadOnlyField label="Invoice Id" value="IN-0000000419" />
        <AppReadOnlyField label="Invoice Type" value="Purchase Invoice" icon="chevron" />
        <AppReadOnlyField label="Invoice Date" value="11/19/2026" icon="calendar" />
        <AppReadOnlyField label="Stage" value="Finance Review" icon="chevron" />
      </div>
    </Demo>
    <Demo title="Empty value shows a hyphen (Figma); a long value is cut with an ellipsis and keeps its full text as the tooltip">
      <div className="grid max-w-[522px] grid-cols-2 gap-4">
        <AppReadOnlyField label="Rejection Date" icon="calendar" />
        <AppReadOnlyField label="Pending reason" value="" icon="chevron" />
        <AppReadOnlyField label="Email Description" value="Invoice received from vendor for grain procurement, with the signed purchase order attached" />
        <AppReadOnlyField label="Custom empty text" emptyText="Not set" />
      </div>
    </Demo>
  </>
);

export default ReadOnlyFieldSection;
