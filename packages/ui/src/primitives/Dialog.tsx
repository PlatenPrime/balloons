import type { ReactNode } from 'react';
import { Modal } from '@heroui/react';

import { Button } from './Button.js';

export function Dialog({
  triggerLabel,
  title,
  children,
  footer,
}: {
  triggerLabel: string;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Modal>
      <Button variant="secondary">{triggerLabel}</Button>
      <Modal.Backdrop variant="blur">
        <Modal.Container>
          <Modal.Dialog className="bb-glass max-w-lg rounded-2xl p-0">
            <Modal.CloseTrigger />
            <Modal.Header className="border-b border-surface-border px-4 py-3">
              <Modal.Heading className="text-base font-semibold text-foreground">
                {title}
              </Modal.Heading>
            </Modal.Header>
            <Modal.Body className="px-4 py-3 text-sm text-foreground">{children}</Modal.Body>
            {footer ? (
              <Modal.Footer className="border-t border-surface-border px-4 py-3">
                {footer}
              </Modal.Footer>
            ) : null}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
