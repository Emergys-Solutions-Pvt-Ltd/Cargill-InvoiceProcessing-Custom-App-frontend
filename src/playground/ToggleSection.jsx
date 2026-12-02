import React, { useState } from 'react';
import AppToggle from '../components/AppToggle';
import { Demo, Row } from './playgroundUi';

const ToggleSection = () => {
  const [active, setActive] = useState(true);
  const [flanked, setFlanked] = useState(false);
  const [plain, setPlain] = useState(true);

  return (
    <>
      <Demo title="Interactive: click the switch or its text; Space toggles it when focused">
        <div className="flex flex-col gap-4">
          <Row>
            <AppToggle checked={active} onChange={setActive} label={active ? 'Enabled' : 'Disabled'} />
            <span className="text-[13px] text-(--text-secondary)">Value: {String(active)}</span>
          </Row>
          <Row>
            <AppToggle checked={flanked} onChange={setFlanked} onOffLabels aria-label="Notifications" />
            <span className="text-[13px] text-(--text-secondary)">Value: {String(flanked)}</span>
          </Row>
          <Row><AppToggle checked={plain} onChange={setPlain} aria-label="Switch without text" /></Row>
        </div>
      </Demo>
      <Demo title="Figma grid: ON, OFF, disabled (the pale No Action look); text right, no text, OFF / ON text">
        <div className="grid grid-cols-[max-content_max-content_max-content] items-center gap-x-10 gap-y-5">
          <AppToggle checked onChange={() => {}} label="Enabled" />
          <AppToggle checked onChange={() => {}} aria-label="On" />
          <AppToggle checked onChange={() => {}} onOffLabels aria-label="On with words" />
          <AppToggle checked={false} onChange={() => {}} label="Disabled" />
          <AppToggle checked={false} onChange={() => {}} aria-label="Off" />
          <AppToggle checked={false} onChange={() => {}} onOffLabels aria-label="Off with words" />
          <AppToggle checked={false} disabled label="No Action" />
          <AppToggle checked={false} disabled aria-label="No action" />
          <AppToggle checked={false} disabled onOffLabels aria-label="No action with words" />
        </div>
      </Demo>
      <Demo title="Disabled and ON (derived: pale green, thumb right)">
        <Row>
          <AppToggle checked disabled label="Disabled, ON" />
          <AppToggle checked disabled onOffLabels aria-label="Disabled on" />
        </Row>
      </Demo>
    </>
  );
};

export default ToggleSection;
