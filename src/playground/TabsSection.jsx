import React, { useState } from 'react';
import { History } from 'lucide-react';
import AppTabs from '../components/AppTabs';
import AppButton from '../components/AppButton';
import { Demo } from './playgroundUi';

const MANY = Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, label: `Configuration tab ${i + 1}` }));

const TabsSection = () => {
  const [tab, setTab] = useState('invoices');
  const [many, setMany] = useState('t0');

  return (
    <>
      <Demo title="Button tabs: icon, counter, disabled, actions slot">
        <AppTabs
          aria-label="Button tabs"
          items={[
            { id: 'invoices', label: 'Invoices' },
            { id: 'audit', label: 'Audit History', icon: <History size={15} />, badge: 3 },
            { id: 'reports', label: 'Reports' },
            { id: 'off', label: 'Disabled', disabled: true },
          ]}
          value={tab}
          onChange={setTab}
          actions={<AppButton size="xs">Add New Entry</AppButton>}
        />
        <p className="text-[13px] text-(--text-secondary)">Selected: {tab}</p>
      </Demo>
      <Demo title="Link tabs (the router decides which one is selected; click to navigate)">
        <AppTabs
          aria-label="Link tabs"
          items={[
            { id: 'invoices', label: 'Invoices', to: '/app/GP/invoices' },
            { id: 'team', label: 'Team Assignment', to: '/app/GP/team' },
            { id: 'reports', label: 'Reports', to: '/app/GP/reports' },
            { id: 'off', label: 'Disabled link (must not navigate)', to: '/app/GP/off', disabled: true },
          ]}
        />
      </Demo>
      <Demo title="Many tabs in a narrow container (scroll buttons)" className="w-[420px]">
        <AppTabs aria-label="Many tabs" items={MANY} value={many} onChange={setMany} />
      </Demo>
    </>
  );
};

export default TabsSection;
