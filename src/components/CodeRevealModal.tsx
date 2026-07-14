import { Button, Modal, ModalBody } from 'flowbite-react';
import { Clipboard, ClipboardCheck } from 'flowbite-react-icons/outline';
import { useState } from 'react';

type CodeRevealModalProps = {
  show: boolean;
  groupName: string;
  code: string;
  onContinue: () => void;
};

export function CodeRevealModal({ show, groupName, code, onContinue }: CodeRevealModalProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      // Clipboard access can be denied by the browser/environment; the button
      // simply won't flip to "Copied" and the user can select the code manually.
    }
  }

  return (
    <Modal show={show} size="md" dismissible={false} popup>
      <ModalBody>
        <div className="text-center">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{groupName} is ready</h2>
          <p className="mt-2 text-gray-500 dark:text-gray-400">
            Share this code so others can join your group.
          </p>
          <p className="mt-6 rounded-full bg-primary-50 px-6 py-3 font-mono text-2xl font-bold tracking-wider text-primary-700 dark:bg-primary-950 dark:text-primary-300">
            {code}
          </p>
          <Button color="alternative" className="mx-auto mt-4" onClick={handleCopy}>
            {copied ? (
              <>
                <ClipboardCheck className="mr-2 h-5 w-5" /> Copied
              </>
            ) : (
              <>
                <Clipboard className="mr-2 h-5 w-5" /> Copy code
              </>
            )}
          </Button>
          <Button color="default" pill className="mx-auto mt-6 w-full" onClick={onContinue}>
            Continue to group
          </Button>
        </div>
      </ModalBody>
    </Modal>
  );
}
