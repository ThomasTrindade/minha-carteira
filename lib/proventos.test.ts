import { describe, expect, it } from "vitest";
import { isProventosSchemaError } from "./proventos";

describe("isProventosSchemaError", () => {
  it("reconhece tabela ausente, grant faltando e cache do schema", () => {
    expect(isProventosSchemaError("42P01", "relation does not exist")).toBe(
      true,
    );
    expect(isProventosSchemaError("42501", "permission denied")).toBe(true);
    expect(isProventosSchemaError("PGRST205", "Could not find the table")).toBe(
      true,
    );
    expect(
      isProventosSchemaError(
        undefined,
        "Could not find the table 'public.proventos' in the schema cache",
      ),
    ).toBe(true);
  });

  it("não trata erro comum de consulta como schema ausente", () => {
    expect(isProventosSchemaError("57014", "canceling statement")).toBe(false);
  });
});
