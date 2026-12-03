import React, { useState } from 'react';
import AppPageHeader from '../components/AppPageHeader';
import AppTabbedCard from '../components/AppTabbedCard';
import AppButton from '../components/AppButton';
import { Demo } from './playgroundUi';

const TABS = [
  { id: 'invoices', label: 'Invoices' },
  { id: 'team', label: 'Team Assignment' },
  { id: 'reports', label: 'Reports' },
];

const PageSection = () => {
  const [tab, setTab] = useState('invoices');

  return (
    <>
      <Demo title="Page header: title and subtitle (General Payments)">
        <AppPageHeader title="General Payments" subtitle="Search, review, and assign invoices for this application." />
      </Demo>
      <Demo title="Page header with an actions slot (not drawn in Figma)">
        <AppPageHeader title="Users" subtitle="Create and manage the people who can sign in." actions={<AppButton size="sm">Add user</AppButton>} />
      </Demo>
      <Demo title="Tab card: grey tab strip on top, white body with 20px padding (the page content goes inside)">
        <div className="flex flex-col gap-5">
          <AppPageHeader title="General Payments" subtitle="Search, review, and assign invoices for this application." />
          <AppTabbedCard aria-label="General Payments" items={TABS} value={tab} onChange={setTab}>
            <p className="text-[14px] text-(--text-primary)">Body of the “{TABS.find((item) => item.id === tab)?.label}” tab.</p>
          </AppTabbedCard>
        </div>
      </Demo>
    </>
  );
};

export default PageSection;
