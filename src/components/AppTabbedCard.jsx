import React from 'react';
import { styled } from '@mui/material/styles';
import AppTabs from './AppTabs';

/*
 * Tab card of the design system: Figma "LATAM Invoice Workflow" > General Payments (node 49:11055), the 12px rounded frame that holds
 * the grey tab strip on top and the page content in a white body with 16px of padding. The tabs are AppTabs; the frame colour is
 * the --card-border token of src/index.css.
 *
 *   <AppTabbedCard
 *     aria-label={appName}
 *     items={[
 *       { id: 'invoices', label: t('invoicesMenu', 'Invoices'), to: `${basePath}/invoices` },
 *       { id: 'team', label: t('teamAssignment', 'Team Assignment'), to: `${basePath}/team` },
 *     ]}>
 *     <Outlet />
 *   </AppTabbedCard>
 *
 * items / value / onChange / actions / aria-label   exactly the AppTabs props (link tabs need no `value`: the route decides)
 * children    the body of the card (toolbar, table, forms ...)
 * bodyClassName  extra classes for the white body, e.g. "p-0" for a body that handles its own spacing (Invoice Details: the footer bar
 *             runs edge to edge) or "flex-1 min-h-0" when `className` makes the card a fixed-height flex column
 * Everything else (className, id ...) goes to the frame. It adds no outer margin.
 */

const Card = styled('div')({
  boxSizing: 'border-box',
  width: '100%',
  border: '1px solid var(--card-border)',
  borderRadius: 12,
  backgroundColor: '#ffffff',
  // the frame clips the strip and the body to the rounded corners (Figma: clip content)
  overflow: 'clip',
});

const Body = styled('div')({ boxSizing: 'border-box', minWidth: 0, padding: 16, backgroundColor: '#ffffff' });

const AppTabbedCard = ({ items, value, onChange, actions, 'aria-label': ariaLabel, bodyClassName, children, ...rest }) => (
  <Card {...rest}>
    {/* AppTabs keeps 1.25rem under its strip for the old pages; the card body already has its own padding */}
    <AppTabs items={items} value={value} onChange={onChange} actions={actions} aria-label={ariaLabel} className="mb-0" />
    <Body className={bodyClassName}>{children}</Body>
  </Card>
);

export default AppTabbedCard;
