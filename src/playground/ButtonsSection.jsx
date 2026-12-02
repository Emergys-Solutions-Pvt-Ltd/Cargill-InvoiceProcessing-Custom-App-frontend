import React from 'react';
import { Download, Plus, Upload } from 'lucide-react';
import Button from '../components/Button';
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
              {SIZES.map((size) => <Button key={size} variant={variant} color={color} size={size}>{color} {size}</Button>)}
              <Button variant={variant} color={color} disabled>disabled</Button>
            </Row>
          ))}
        </div>
      </Demo>
    ))}
    <Demo title="With icons (start, end)">
      <Row>
        <Button size="xs" startIcon={<Plus />}>Create Invoice</Button>
        <Button variant="secondary" size="xs" startIcon={<Upload />}>Bulk Upload</Button>
        <Button variant="secondary" color="neutral" size="sm" endIcon={<Download />}>Template</Button>
      </Row>
    </Demo>
    <Demo title="Tertiary and text link (default, danger, disabled)">
      <Row>
        <Button variant="tertiary" startIcon={<Plus />}>Add Attachment</Button>
        <Button variant="tertiary" color="danger">Remove</Button>
        <Button variant="tertiary" disabled>Disabled</Button>
        <Button variant="link">Text link</Button>
        <Button variant="link" color="danger">Danger link</Button>
        <Button variant="link" disabled>Disabled link</Button>
        <Button variant="link" component="a" href="#disabled-link-must-not-navigate" disabled>Disabled anchor (no navigation)</Button>
      </Row>
    </Demo>
  </>
);

export default ButtonsSection;
