import React, { useState } from 'react';
import { Mail, User } from 'lucide-react';
import AppDropdown from '../components/AppDropdown';
import AppInputField from '../components/AppInputField';
import AppSearchInput from '../components/AppSearchInput';
import AppChip from '../components/AppChip';
import { Demo, Row } from './playgroundUi';

const STATIONS = ['ARG - Rosario Port', 'ARG - Bahia Blanca', 'BRA - Santos Terminal', 'URU - Nueva Palmira', 'PAR - Villeta Dock']
  .map((name) => ({ value: name, label: name }));
const COUNTRIES = ['Argentina', 'Brazil', 'Chile', 'Paraguay', 'Uruguay'].map((name) => ({ value: name, label: name }));
const COUNTRIES_ACCENTS = ['Argentina', 'Brasil', 'Chile', 'Paraguay', 'Perú', 'Uruguay', 'México', 'Panamá'].map((name) => ({ value: name, label: name }));
const CITIES = Array.from({ length: 40 }, (_, i) => `City ${String(i + 1).padStart(2, '0')}`).map((name) => ({ value: name, label: name }));
const STATUSES = [{ value: 'ALL', label: 'All' }, { value: 'pending', label: 'Pending' }, { value: 'processed', label: 'Processed' }];

const InputsSection = () => {
  const [station, setStation] = useState('');
  const [countries, setCountries] = useState(['Chile', 'Paraguay']);
  const [status, setStatus] = useState('ALL');
  const [searchStation, setSearchStation] = useState('');
  const [searchCountries, setSearchCountries] = useState(['Chile', 'Paraguay']);
  const [city, setCity] = useState('');
  const [cuit, setCuit] = useState('');
  const [email, setEmail] = useState('not-an-email');
  const [password, setPassword] = useState('secret');
  const [notes, setNotes] = useState('');
  const [query, setQuery] = useState('');
  const [chips, setChips] = useState(['Argentina', 'Brazil', 'Chile', 'Paraguay', 'Uruguay']);

  return (
    <>
      <Demo title="Dropdown, form field (label above): empty, single, multiple (checkbox rows)">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,288px))] items-start gap-6">
          <AppDropdown label="Vendor Name" options={STATIONS} value={station} onChange={setStation} />
          <AppDropdown label="Country Station" options={STATIONS} value="ARG - Bahia Blanca" onChange={() => {}} />
          <AppDropdown multiple label="Country" options={COUNTRIES} value={countries} onChange={setCountries} />
        </div>
        <p className="mt-3 text-[13px] text-(--text-secondary)">Vendor: {station || '(none)'} / Countries: {countries.join(', ') || '(none)'}</p>
      </Demo>
      <Demo title="Dropdown with a Search box in the menu (searchable): single, multiple, a long list (the box stays at the top)">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,288px))] items-start gap-6">
          <AppDropdown searchable label="Vendor Name (single)" options={STATIONS} value={searchStation} onChange={setSearchStation} />
          <AppDropdown searchable multiple label="Country (multiple)" options={COUNTRIES_ACCENTS} value={searchCountries} onChange={setSearchCountries} />
          <AppDropdown searchable searchPlaceholder="Type a city" label="Long list (40 cities)" options={CITIES} value={city} onChange={setCity} />
        </div>
        <p className="mt-3 text-[13px] text-(--text-secondary)">Vendor: {searchStation || '(none)'} / Countries: {searchCountries.join(', ') || '(none)'} / City: {city || '(none)'}</p>
      </Demo>
      <Demo title="Dropdown: start icon + helper text, error, disabled, no label (aria-label)">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,288px))] items-start gap-6">
          <AppDropdown label="With icon" startIcon={<span className="inline-block size-4 rounded-full bg-[#9ca3af]" />} helperText="Some helper text here" options={STATIONS} value="ARG - Rosario Port" onChange={() => {}} />
          <AppDropdown label="Error" error helperText="Pick a station" options={STATIONS} value="" onChange={() => {}} />
          <AppDropdown label="Disabled" disabled options={STATIONS} value="" onChange={() => {}} />
          <AppDropdown aria-label="No label" placeholder="Pick one" options={STATIONS} value="" onChange={() => {}} />
        </div>
      </Demo>
      <Demo title="Dropdown, toolbar filter (labelPosition inline)">
        <AppDropdown labelPosition="inline" label="Status" options={STATUSES} value={status} onChange={setStatus} />
      </Demo>
      <Demo title="InputField (Figma Input Field): idle, typed value, start icon + helper text, error, unit, password eye">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,288px))] items-start gap-6">
          <AppInputField label="CUIT" value={cuit} onChange={setCuit} />
          <AppInputField label="With a value" value="30-50001234-9" onChange={() => {}} />
          <AppInputField label="Start icon + helper" startIcon={<User size={16} />} helperText="Some helper text here" value="" onChange={() => {}} placeholder="Name" />
          <AppInputField label="Email (error)" type="email" startIcon={<Mail size={16} />} error helperText="Enter a valid email" value={email} onChange={setEmail} />
          <AppInputField label="Weight (unit slot)" type="number" endAdornment={<span className="text-[12px]">kg</span>} value="" onChange={() => {}} placeholder="0" />
          <AppInputField label="Password (eye button)" type="password" value={password} onChange={setPassword} />
        </div>
        <p className="mt-3 text-[13px] text-(--text-secondary)">CUIT: "{cuit}" / Password: "{password}"</p>
      </Demo>
      <Demo title="InputField states: disabled, read-only, no label (aria-label), narrow width, multiline">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,288px))] items-start gap-6">
          <AppInputField label="Disabled" disabled value="Cannot edit" onChange={() => {}} />
          <AppInputField label="Read only" readOnly value="INV_GP_110" onChange={() => {}} />
          <AppInputField aria-label="No label" placeholder="Search by name" value="" onChange={() => {}} />
          <AppInputField label="Width 160px" width="160px" value="" onChange={() => {}} />
          <AppInputField label="Notes (multiline, 4 rows)" multiline rows={4} value={notes} onChange={setNotes} />
          <AppInputField label="Disabled password" type="password" disabled value="secret" onChange={() => {}} />
        </div>
      </Demo>
      <Demo title="SearchInput (type, clear button, Escape clears)">
        <Row>
          <AppSearchInput value={query} onChange={setQuery} />
          <span className="text-[13px] text-(--text-secondary)">Text: "{query}"</span>
        </Row>
      </Demo>
      <Demo title="Chip: removable, read only, disabled, long label (narrow box)">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-1">
            {chips.map((name) => <AppChip key={name} onDelete={() => setChips((list) => list.filter((item) => item !== name))}>{name}</AppChip>)}
            {chips.length === 0 && <span className="text-[13px] text-(--text-secondary)">All removed: reload to reset</span>}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <AppChip>Read only</AppChip>
            <AppChip disabled onDelete={() => {}}>Disabled</AppChip>
          </div>
          <div className="w-[110px]"><AppChip onDelete={() => {}}>A very long country name that does not fit</AppChip></div>
        </div>
      </Demo>
    </>
  );
};

export default InputsSection;
