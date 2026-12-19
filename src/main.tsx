import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const isEditableTarget = (target: EventTarget | null): boolean => {
  const element =
    target instanceof Element
      ? target
      : target instanceof Node
        ? target.parentElement
        : null;
  if (!element) return false;
  const editable = element.closest(
    'input, textarea, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]'
  );
  if (!editable) return false;
  if (editable instanceof HTMLInputElement) {
    const nonTextTypes = new Set([
      'button',
      'checkbox',
      'color',
      'file',
      'hidden',
      'image',
      'radio',
      'range',
      'reset',
      'submit',
    ]);
    return !nonTextTypes.has(editable.type.toLowerCase());
  }
  return true;
};

const preventUnlessEditable = (event: Event) => {
  if (!isEditableTarget(event.target)) {
    event.preventDefault();
  }
};

document.addEventListener('selectstart', preventUnlessEditable);
document.addEventListener('copy', preventUnlessEditable);
document.addEventListener('cut', preventUnlessEditable);
document.addEventListener('contextmenu', preventUnlessEditable);

createRoot(document.getElementById('root')!).render(<App />);
