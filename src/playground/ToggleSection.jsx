import React, { useState } from 'react';
import Toggle from '../components/Toggle';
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
            <Toggle checked={active} onChange={setActive} label={active ? 'Enabled' : 'Disabled'} />
            <span className="text-[13px] text-(--text-secondary)">Value: {String(active)}</span>
          </Row>
          <Row>
            <Toggle checked={flanked} onChange={setFlanked} onOffLabels aria-label="Notifications" />
            <span className="text-[13px] text-(--text-secondary)">Value: {String(flanked)}</span>
          </Row>
          <Row><Toggle checked={plain} onChange={setPlain} aria-label="Switch without text" /></Row>
        </div>
      </Demo>
      <Demo title="Figma grid: ON, OFF, disabled (the pale No Action look); text right, no text, OFF / ON text">
        <div className="grid grid-cols-[max-content_max-content_max-content] items-center gap-x-10 gap-y-5">
          <Toggle checked onChange={() => {}} label="Enabled" />
          <Toggle checked onChange={() => {}} aria-label="On" />
          <Toggle checked onChange={() => {}} onOffLabels aria-label="On with words" />
          <Toggle checked={false} onChange={() => {}} label="Disabled" />
          <Toggle checked={false} onChange={() => {}} aria-label="Off" />
          <Toggle checked={false} onChange={() => {}} onOffLabels aria-label="Off with words" />
          <Toggle checked={false} disabled label="No Action" />
          <Toggle checked={false} disabled aria-label="No action" />
          <Toggle checked={false} disabled onOffLabels aria-label="No action with words" />
        </div>
      </Demo>
      <Demo title="Disabled and ON (derived: pale green, thumb right)">
        <Row>
          <Toggle checked disabled label="Disabled, ON" />
          <Toggle checked disabled onOffLabels aria-label="Disabled on" />
        </Row>
      </Demo>
    </>
  );
};

export default ToggleSection;
