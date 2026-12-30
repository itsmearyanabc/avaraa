/** Something didn't work, said once and next to what caused it. */
export const Fault = ({ children }: { children?: string }) =>
  children ? (
    <p role="alert" className="border-l-4 border-sunset bg-paper px-4 py-3 font-medium">
      {children}
    </p>
  ) : null;
