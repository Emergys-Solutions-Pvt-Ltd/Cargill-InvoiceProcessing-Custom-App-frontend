import React from 'react';
import MuiTabs from '@mui/material/Tabs';
import MuiTab from '@mui/material/Tab';
import { styled } from '@mui/material/styles';
import { Link, matchPath, useLocation } from 'react-router-dom';

/*
 * Tabs of the design system: Figma "LATAM Invoice Workflow" > Tabs (nodes 10:9233 / 10:11903), on MUI Tabs / Tab
 * (tab roles, arrow-key movement, Home / End, scroll buttons when the tabs do not fit).
 * Colours are the --tabs-* tokens of src/index.css. The older tab bars written directly with the .tab-bar / .tab-link classes
 * share those tokens and look the same, but not this code.
 *
 *   <AppTabs
 *     items={[
 *       { id: 'invoices', label: t('invoicesMenu', 'Invoices'), to: `${basePath}/invoices` },
 *       { id: 'audit', label: t('auditHistory', 'Audit History'), icon: <History size={15} />, badge: 2 },
 *     ]}
 *     value={tab} onChange={setTab}
 *     actions={<AppButton size="sm">Add</AppButton>} />
 *
 * items    [{ id, label, to?, replace?, icon?, badge?, disabled? }]
 *            to: a router link; icon: an element before the label (not in Figma); badge: a counter after it, hidden when 0 or empty (not in Figma).
 * value    id of the selected tab. Required for button tabs; optional when the tabs are links: the route decides then
 *          (the first item whose `to` is the current path or a parent of it, as NavLink does).
 * onChange (id, item) => void, called when a tab is chosen
 * actions  optional element at the right end of the bar (for example an "Add" button)
 * Everything else (className, id, data-*, aria-label ...) goes to the bar.
 */

// the strip: grey, rounded top corners, faint bottom line (Figma node 95:24960: 48px with the 1px line inside; the 49px tabs are centred, so the
// 3px selected line covers that bottom line)
const Strip = styled('div')({
  display: 'flex',
  alignItems: 'center',
  boxSizing: 'border-box',
  height: 48,
  padding: '0 12px',
  marginBottom: '1.25rem',
  background: 'var(--tabs-bg)',
  borderBottom: '1px solid var(--tabs-border)',
  borderRadius: '12px 12px 0 0',
});

const Bar = styled(MuiTabs)({
  flex: '1 1 auto',
  minWidth: 0,
  minHeight: 0,
  // MUI 9 calls the row of tabs "list" (it was "flexContainer" before)
  '& .MuiTabs-list': { gap: 10 },
  // the 3px line under the selected tab
  '& .MuiTabs-indicator': { height: 3, backgroundColor: 'var(--tabs-active)' },
  '& .MuiTabs-scrollButtons': { width: 28, height: 49, color: 'var(--tabs-text)' },
});

const Tab = styled(MuiTab)({
  boxSizing: 'border-box',
  minWidth: 0,
  maxWidth: 'none',
  minHeight: 49,
  height: 49,
  // 16px above the label; the 3px line below it takes 3px of the 16px under it
  padding: '16px 10px 13px',
  gap: 6,
  fontFamily: 'inherit',
  fontSize: 14,
  fontWeight: 400,
  lineHeight: 'normal',
  textTransform: 'none',
  whiteSpace: 'nowrap',
  color: 'var(--tabs-text)',
  '& .MuiTab-iconWrapper': { margin: 0 },
  '&:hover': { color: 'var(--tabs-text-hover)' },
  '&.Mui-selected': { color: 'var(--tabs-active)', fontWeight: 600 },
  // MUI turns pointer events off on disabled tabs, which would hide the cursor; a disabled link tab is stopped in BaseTabs
  '&.Mui-disabled': { opacity: 0.5, cursor: 'not-allowed', pointerEvents: 'auto' },
  '&.Mui-focusVisible': { outline: '2px solid var(--tabs-active)', outlineOffset: -2, borderRadius: 4 },
});

const BaseTabs = ({ items, value, onChange, actions, className, 'aria-label': ariaLabel, ...rest }) => {
  const handleChange = (_event, id) => {
    const item = items.find((entry) => entry.id === id);
    if (item && !item.disabled) onChange?.(id, item);
  };

  return (
    <Strip className={className} {...rest}>
      <Bar
        value={value ?? false}
        onChange={handleChange}
        variant="scrollable"
        scrollButtons="auto"
        aria-label={ariaLabel}
      >
        {items.map((item) => (
          <Tab
            key={item.id}
            value={item.id}
            disabled={item.disabled}
            disableRipple
            icon={item.icon}
            iconPosition="start"
            label={(
              <>
                {item.label}
                {item.badge ? <span className="tab-badge">{item.badge}</span> : null}
              </>
            )}
            {...(item.to ? { component: Link, to: item.to, replace: item.replace } : {})}
            onClick={item.disabled ? (event) => event.preventDefault() : undefined}
          />
        ))}
      </Bar>
      {actions && <div className="ml-auto flex shrink-0 items-center self-center pl-3">{actions}</div>}
    </Strip>
  );
};

// link tabs without a `value`: the router says which one is selected
const RoutedTabs = (props) => {
  const { pathname } = useLocation();
  const match = props.items.find((item) => item.to && matchPath({ path: item.to, end: false }, pathname));
  return <BaseTabs {...props} value={match ? match.id : false} />;
};

const AppTabs = (props) => {
  const routed = props.value === undefined && props.items.some((item) => item.to);
  return routed ? <RoutedTabs {...props} /> : <BaseTabs {...props} />;
};

export default AppTabs;
