import React from 'react';
import AppToast from '../components/AppToast';
import AppLoader from '../components/AppLoader';
import AppButton from '../components/AppButton';
import { useToast } from '../context/ToastContext';
import { useLoader } from '../context/LoaderContext';
import { Demo, Row } from './playgroundUi';

const TYPES = ['info', 'warning', 'danger', 'success'];

const FeedbackSection = () => {
  const toast = useToast();
  const loader = useLoader();

  const showLoader = (message) => {
    const id = loader.show(message);
    setTimeout(() => loader.hide(id), 2500);
  };

  return (
    <>
      <Demo title="Toast component, all types (the visual only)">
        <div className="flex flex-col gap-3">
          {TYPES.map((type) => <AppToast key={type} type={type} onClose={() => {}}>This is a {type} message.</AppToast>)}
          <AppToast type="info">A long message wraps up to three lines and then ends with an ellipsis. A long message wraps up to three lines and then ends with an ellipsis. A long message wraps up to three lines and then ends with an ellipsis.</AppToast>
        </div>
      </Demo>
      <Demo title="useToast(): slides a toast down from the top centre of the window (2.5 s)">
        <Row>
          {TYPES.map((type) => (
            <AppButton key={type} variant="secondary" color={type === 'danger' ? 'danger' : 'default'} size="xs" onClick={() => toast[type === 'danger' ? 'error' : type](`Example ${type} toast`)}>{type}</AppButton>
          ))}
        </Row>
      </Demo>
      <Demo title="Loader: inline (in place) and page-level useLoader() (dimmed window for 2.5 s, appears after 200 ms)">
        <Row>
          <AppLoader variant="inline" />
          <AppLoader variant="inline" message="Loading..." />
          <AppButton size="xs" onClick={() => showLoader()}>Show page loader</AppButton>
          <AppButton size="xs" variant="secondary" onClick={() => showLoader('Saving the invoice')}>With a message</AppButton>
        </Row>
      </Demo>
    </>
  );
};

export default FeedbackSection;
