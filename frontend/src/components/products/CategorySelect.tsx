import type { Category } from "../../types";
import { inputClass } from "../ui/styles";

interface CategorySelectProps {
  id?: string;
  categories: Category[];
  value: string;
  onChange: (value: string) => void;
  /** libellé de l'option vide (ex. « Toutes les catégories ») ; absent = choix obligatoire */
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
}

// Liste déroulante des catégories : les sous-catégories sont indentées sous leur parent
function CategorySelect({ id, categories, value, onChange, placeholder, required, disabled }: CategorySelectProps) {
  return (
    <select
      id={id}
      className={inputClass}
      value={value}
      required={required}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{placeholder ?? "Choisir une catégorie"}</option>
      {categories.map((root) => [
        <option key={root._id} value={root._id}>
          {root.nom}
        </option>,
        ...(root.enfants ?? []).map((child) => (
          <option key={child._id} value={child._id}>
            {"\u00a0\u00a0\u00a0↳ "}
            {child.nom}
          </option>
        )),
      ])}
    </select>
  );
}

export default CategorySelect;
