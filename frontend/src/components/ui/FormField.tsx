import { useId } from "react";
import type { InputHTMLAttributes } from "react";
import { inputClass } from "./styles";

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

function FormField({ label, hint, ...inputProps }: FormFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-space-cadet">
        {label}
      </label>
      <input id={id} className={inputClass} {...inputProps} />
      {hint && <p className="mt-1 text-xs text-space-cadet/60">{hint}</p>}
    </div>
  );
}

export default FormField;
