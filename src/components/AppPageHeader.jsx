import React from 'react';
import { styled } from '@mui/material/styles';

/*
 * Page header of the design system: Figma "LATAM Invoice Workflow" > General Payments (node 49:11051), the title and the line under it
 * above the tab card. Colours are the --pageheader-* tokens of src/index.css.
 *
 *   <AppPageHeader title={t('GPFull', 'General Payments')} subtitle={t('appSubtitle', 'Search, review, and assign invoices for this application.')} />
 *   <AppPageHeader title="Users" actions={<AppButton size="sm">Add user</AppButton>} />
 *
 * title      the page name (an <h1>: Figma 20px SemiBold, Gray/900)
 * subtitle   the line under it (13px Regular, Gray/500, 8px under the title); left out when empty
 * actions    optional element at the right end (buttons); Figma draws none on this page, the slot is for other screens
 * Everything else (className, id ...) goes to the root. It adds no outer margin: space it from what follows with a utility class
 * (Figma: 20px, e.g. a parent with `flex flex-col gap-5`).
 */

const Root = styled('div')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 16,
  width: '100%',
});

const Text = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  flex: '1 1 auto',
  minWidth: 0,
});

const Title = styled('h1')({
  margin: 0,
  fontFamily: 'inherit',
  fontSize: 20,
  fontWeight: 600,
  lineHeight: 'normal',
  color: 'var(--pageheader-title)',
  overflowWrap: 'anywhere',
});

const Subtitle = styled('p')({
  margin: 0,
  fontFamily: 'inherit',
  fontSize: 13,
  fontWeight: 400,
  lineHeight: 'normal',
  color: 'var(--pageheader-subtitle)',
});

const Actions = styled('div')({ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginLeft: 'auto' });

const AppPageHeader = ({ title, subtitle, actions, ...rest }) => (
  <Root {...rest}>
    <Text>
      <Title>{title}</Title>
      {subtitle && <Subtitle>{subtitle}</Subtitle>}
    </Text>
    {actions && <Actions>{actions}</Actions>}
  </Root>
);

export default AppPageHeader;
