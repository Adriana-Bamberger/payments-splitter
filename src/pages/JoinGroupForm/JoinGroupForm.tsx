import { Button, HelperText } from 'flowbite-react';
import { ApiKey, User } from 'flowbite-react-icons/outline';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { ClearableTextInput } from '../../components/ClearableTextInput';
import { formatGroupCodeInput, isValidGroupCodeFormat } from '../../lib/groupCode';
import { setSession, store } from '../../lib/store';
import { isValidPersonName } from '../../lib/validation';

export function JoinGroupForm() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setNameError(null);
    setCodeError(null);
    setFormError(null);

    const trimmedName = name.trim();
    if (!isValidPersonName(trimmedName)) {
      setNameError('Please enter your first and last name.');
      return;
    }
    if (!isValidGroupCodeFormat(code)) {
      setCodeError('That code doesn’t look right — it should look like j6d-8gh-skd.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await store.joinGroup(code, trimmedName);
      if (!result.ok) {
        if (result.error === 'not_found') {
          setCodeError('We couldn’t find a group with that code.');
        } else {
          setNameError('That name’s already taken in this group — try a different one.');
        }
        return;
      }

      setSession({ groupCode: result.group.code, userName: result.person.name });
      navigate(`/group/${result.group.code}`);
    } catch {
      setFormError('Something went wrong — check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <label
          htmlFor="join-name"
          className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
        >
          What&rsquo;s your name?
        </label>
        <ClearableTextInput
          id="join-name"
          icon={User}
          value={name}
          onChange={setName}
          onClear={() => setName('')}
          placeholder="Enter your first and last name"
          color={nameError ? 'failure' : undefined}
        />
        {nameError && <HelperText color="failure">{nameError}</HelperText>}
      </div>

      <div>
        <label
          htmlFor="join-code"
          className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
        >
          What&rsquo;s your group/event&rsquo;s code?
        </label>
        <ClearableTextInput
          id="join-code"
          icon={ApiKey}
          value={code}
          onChange={value => setCode(formatGroupCodeInput(value))}
          onClear={() => setCode('')}
          placeholder="Enter the 9 digit code of your group or event"
          color={codeError ? 'failure' : undefined}
        />
        {codeError ? (
          <HelperText color="failure">{codeError}</HelperText>
        ) : (
          <HelperText>It should look something like j6d-8gh-skd</HelperText>
        )}
      </div>

      {formError && <p className="text-sm text-red-600 dark:text-red-400">{formError}</p>}

      <Button type="submit" color="default" pill className="w-full" disabled={submitting}>
        Join group &rarr;
      </Button>
    </form>
  );
}
