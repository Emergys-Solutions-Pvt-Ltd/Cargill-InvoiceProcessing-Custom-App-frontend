import React from 'react';
import { Download, Plus, Upload } from 'lucide-react';
import AppButton from '../components/AppButton';
import { Demo, Row } from './playgroundUi';

const SIZES = ['xs', 'sm', 'md', 'lg'];
const COLORS = ['default', 'neutral', 'danger'];

const ButtonsSection = () => (
  <>
    {['primary', 'secondary'].map((variant) => (
      <Demo key={variant} title={`${variant}: colour x size, and disabled`}>
        <div className="flex flex-col gap-4">
          {COLORS.map((color) => (
            <Row key={color}>
              {SIZES.map((size) => <AppButton key={size} variant={variant} color={color} size={size}>{color} {size}</AppButton>)}
              <AppButton variant={variant} color={color} disabled>disabled</AppButton>
            </Row>
          ))}
        </div>
      </Demo>
    ))}
    <Demo title="With icons (start, end)">
      <Row>
        <AppButton size="xs" startIcon={<Plus />}>Create Invoice</AppButton>
        <AppButton variant="secondary" size="xs" startIcon={<Upload />}>Bulk Upload</AppButton>
        <AppButton variant="secondary" color="neutral" size="sm" endIcon={<Download />}>Template</AppButton>
      </Row>
    </Demo>
    <Demo title="Tertiary and text link (default, danger, disabled)">
      <Row>
        <AppButton variant="tertiary" startIcon={<Plus />}>Add Attachment</AppButton>
        <AppButton variant="tertiary" color="danger">Remove</AppButton>
        <AppButton variant="tertiary" disabled>Disabled</AppButton>
        <AppButton variant="link">Text link</AppButton>
        <AppButton variant="link" color="danger">Danger link</AppButton>
        <AppButton variant="link" disabled>Disabled link</AppButton>
        <AppButton variant="link" component="a" href="#disabled-link-must-not-navigate" disabled>Disabled anchor (no navigation)</AppButton>
      </Row>
    </Demo>
  </>
);

export default ButtonsSection;
