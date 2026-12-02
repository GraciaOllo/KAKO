interface AlertProps {
  kind: "error" | "success";
  children: string;
}

function Alert({ kind, children }: AlertProps) {
  const style =
    kind === "error"
      ? "border-rose-200 bg-rose-50 text-rose-800"
      : "border-emerald-200 bg-emerald-50 text-emerald-800";
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${style}`}>
      {children}
    </p>
  );
}

export default Alert;
