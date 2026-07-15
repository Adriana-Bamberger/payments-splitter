import { TextInput } from 'flowbite-react';
import { Close } from 'flowbite-react-icons/outline';
import type { ComponentProps, ComponentType, FC } from 'react';

type ClearableTextInputProps = {
  id: string;
  icon: FC<ComponentProps<'svg'>>;
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  placeholder: string;
  color?: 'gray' | 'failure';
};

// Flowbite's TextInput `rightIcon` slot is rendered inside a pointer-events-none
// wrapper, so a plain icon there can't be clickable. Wrapping it in a <button>
// with pointer-events-auto opts back in, giving us a real clear (×) control
// without reimplementing TextInput's layout/padding from scratch.
export function ClearableTextInput({
  id,
  icon,
  value,
  onChange,
  onClear,
  placeholder,
  color,
}: ClearableTextInputProps) {
  const ClearIcon: ComponentType<ComponentProps<'svg'>> = svgProps => (
    <button
      type="button"
      onClick={onClear}
      aria-label="Clear"
      className="pointer-events-auto -m-1 rounded p-1 text-gray-500 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-gray-400 dark:hover:text-gray-200"
    >
      <Close {...svgProps} />
    </button>
  );

  return (
    <TextInput
      id={id}
      icon={icon}
      rightIcon={value ? ClearIcon : undefined}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      color={color}
      className="[&_input]:!rounded-full"
    />
  );
}
