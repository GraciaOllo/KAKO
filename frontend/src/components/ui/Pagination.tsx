import { secondaryButton } from "./styles";

interface PaginationProps {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}

// Boutons « Précédent / Suivant » communs à toutes les listes paginées
function Pagination({ page, pages, onChange }: PaginationProps) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-3">
      <button type="button" className={secondaryButton} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Précédent
      </button>
      <span className="text-sm text-space-cadet/70">
        Page {page} sur {pages}
      </span>
      <button type="button" className={secondaryButton} disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Suivant
      </button>
    </nav>
  );
}

export default Pagination;
