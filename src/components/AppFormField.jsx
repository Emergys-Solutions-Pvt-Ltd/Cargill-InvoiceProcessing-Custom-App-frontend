import React, { useId } from 'react';

/** Label + control; the label is linked to the control (id / htmlFor) for screen readers and clicks. */
export const AppField = ({ label, children, error }) => {
  const id = useId();
  return (
    <div className="su-field">
      <label htmlFor={id}>{label}</label>
      {React.cloneElement(children, { id })}
      {error && <div className="form-error m-[0.3rem_0_0]" role="alert">{error}</div>}
    </div>
  );
};

export const AppReadOnly = ({ id, value }) => <output id={id} className="su-readonly">{value || '–'}</output>;
