import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const isEditableTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof Element)) return false;
  const editable = target.closest(
    'input, textarea, [contenteditable="true"], [contenteditable=""]'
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
