import React, { useState } from 'react';
import AppFileUpload from '../components/AppFileUpload';
import { Demo } from './playgroundUi';

const FileUploadSection = () => {
  const [file, setFile] = useState(null);

  return (
    <>
      <Demo title="Empty: click to choose or drop a file (the chosen file only shows its name here, nothing is read or sent)">
        <AppFileUpload
          accept=".csv,.json,.txt,.pdf"
          hint="Supports CSV, JSON, TXT or PDF Files"
          fileName={file?.name}
          onSelect={setFile}
        />
      </Demo>
      <Demo title="With a file chosen (click or drop to replace it)">
        <AppFileUpload hint="Supports CSV, JSON, TXT or PDF Files" fileName="invoices-july.csv" onSelect={() => {}} />
      </Demo>
      <Demo title="Disabled (while uploading)">
        <AppFileUpload hint="Supports CSV, JSON, TXT or PDF Files" disabled onSelect={() => {}} />
      </Demo>
    </>
  );
};

export default FileUploadSection;
