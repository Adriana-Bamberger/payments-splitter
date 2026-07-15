import { Button, HelperText } from 'flowbite-react';
import { Tag, User } from 'flowbite-react-icons/outline';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { CodeRevealModal } from '../../components/CodeRevealModal';
import { ClearableTextInput } from '../../components/ClearableTextInput';
import { setSession, store } from '../../lib/store';
import type { Group } from '../../lib/types';
import { isValidPersonName } from '../../lib/validation';

export function CreateGroupForm() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [groupName, setGroupName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [groupNameError, setGroupNameError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdGroup, setCreatedGroup] = useState<Group | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setNameError(null);
    setGroupNameError(null);
    setFormError(null);

    const trimmedName = name.trim();
    const trimmedGroupName = groupName.trim();
    let hasError = false;

    if (!isValidPersonName(trimmedName)) {
      setNameError('Please enter your first and last name.');
      hasError = true;
    }
    if (!trimmedGroupName) {
      setGroupNameError('Please give your group a name.');
      hasError = true;
    }
    if (hasError) return;

    setSubmitting(true);
    try {
      const { group, person } = await store.createGroup(trimmedGroupName, trimmedName);
      setSession({ groupCode: group.code, userName: person.name });
      setCreatedGroup(group);
    } catch {
      setFormError('Something went wrong — check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label
            htmlFor="create-name"
            className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
          >
            What&rsquo;s your name?
          </label>
          <ClearableTextInput
            id="create-name"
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
            htmlFor="create-group-name"
            className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
          >
            What&rsquo;s your group/event&rsquo;s name?
          </label>
          <ClearableTextInput
            id="create-group-name"
            icon={Tag}
            value={groupName}
            onChange={setGroupName}
            onClear={() => setGroupName('')}
            placeholder="Enter the name of your group or event"
            color={groupNameError ? 'failure' : undefined}
          />
          {groupNameError && <HelperText color="failure">{groupNameError}</HelperText>}
        </div>

        {formError && <p className="text-sm text-red-600 dark:text-red-400">{formError}</p>}

        <Button type="submit" color="default" pill className="w-full" disabled={submitting}>
          Create group &rarr;
        </Button>
      </form>

      {createdGroup && (
        <CodeRevealModal
          show
          groupName={createdGroup.name}
          code={createdGroup.code}
          onContinue={() => navigate(`/group/${createdGroup.code}`)}
        />
      )}
    </>
  );
}
