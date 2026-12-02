import React from 'react';
import Toast from '../components/Toast';
import Loader from '../components/Loader';
import Button from '../components/Button';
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
          {TYPES.map((type) => <Toast key={type} type={type} onClose={() => {}}>This is a {type} message.</Toast>)}
          <Toast type="info">A long message wraps up to three lines and then ends with an ellipsis. A long message wraps up to three lines and then ends with an ellipsis. A long message wraps up to three lines and then ends with an ellipsis.</Toast>
        </div>
      </Demo>
      <Demo title="useToast(): slides a toast down from the top centre of the window (2.5 s)">
        <Row>
          {TYPES.map((type) => (
            <Button key={type} variant="secondary" color={type === 'danger' ? 'danger' : 'default'} size="xs" onClick={() => toast[type === 'danger' ? 'error' : type](`Example ${type} toast`)}>{type}</Button>
          ))}
        </Row>
      </Demo>
      <Demo title="Loader: inline (in place) and page-level useLoader() (dimmed window for 2.5 s, appears after 200 ms)">
        <Row>
          <Loader variant="inline" />
          <Loader variant="inline" message="Loading..." />
          <Button size="xs" onClick={() => showLoader()}>Show page loader</Button>
          <Button size="xs" variant="secondary" onClick={() => showLoader('Saving the invoice')}>With a message</Button>
        </Row>
      </Demo>
    </>
  );
};

export default FeedbackSection;
