import { Button, Modal, ModalBody } from 'flowbite-react';

type SettleUpConfirmModalProps = {
  show: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function SettleUpConfirmModal({ show, onCancel, onConfirm }: SettleUpConfirmModalProps) {
  return (
    <Modal show={show} onClose={onCancel} size="md" popup>
      <ModalBody className="pt-6">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">Are you sure?</h3>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          Have you added all the transactions for this group? You will not be able to go and change
          it.
        </p>
        <div className="mt-6 flex gap-3">
          <Button color="default" outline pill onClick={onCancel}>
            Cancel
          </Button>
          <Button color="default" pill onClick={onConfirm}>
            Yes, Settle Up
          </Button>
        </div>
      </ModalBody>
    </Modal>
  );
}
