import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Tema = "terang" | "gelap";

const KonteksTema = createContext<{ tema: Tema; setTema: (t: Tema) => void }>({
  tema: "terang",
  setTema: () => undefined,
});

export function PenyediaTema({ children }: { children: ReactNode }) {
  const [tema, setNilai] = useState<Tema>("terang");

  useEffect(() => {
    try {
      if (localStorage.getItem("at-tema") === "gelap") setNilai("gelap");
    } catch {
      // penyimpanan tidak tersedia: tetap tema terang
    }
  }, []);

  const setTema = (t: Tema) => {
    setNilai(t);
    try {
      localStorage.setItem("at-tema", t);
    } catch {
      // abaikan
    }
  };

  return (
    <KonteksTema.Provider value={{ tema, setTema }}>
      <div className={`at-akar min-h-screen ${tema === "gelap" ? "at-gelap" : ""}`}>{children}</div>
    </KonteksTema.Provider>
  );
}

export function useTema() {
  return useContext(KonteksTema);
}

export function PilihTema({ label = "Tema" }: { label?: string }) {
  const { tema, setTema } = useTema();
  return (
    <div className="at-pilih" role="group" aria-label={label}>
      <button type="button" aria-pressed={tema === "terang"} onClick={() => setTema("terang")}>
        Terang
      </button>
      <button type="button" aria-pressed={tema === "gelap"} onClick={() => setTema("gelap")}>
        Gelap
      </button>
    </div>
  );
}
