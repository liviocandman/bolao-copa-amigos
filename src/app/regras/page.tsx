import { Medal, Scale, Trophy } from "lucide-react";
import { requireProfile } from "@/lib/auth";

const scoringRules = [
  ["Cravou vitoria", "5 pontos"],
  ["Cravou empate", "4 pontos"],
  ["Acertou vencedor", "3 pontos"],
  ["Acertou empate sem cravar", "2 pontos"],
  ["Errou", "0 pontos"]
];

const multipliers = [
  ["Grupos", "x1"],
  ["Oitavas e quartas", "x2"],
  ["Semi e final", "x3"]
];

export default async function RegrasPage() {
  await requireProfile();

  return (
    <main className="page-shell">
      <section className="page-title">
        <h1>Regras</h1>
        <p>Pontuação oficial do bolão e critérios de desempate.</p>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <article className="card">
          <div className="flex items-center gap-2 text-pitch">
            <Trophy size={20} aria-hidden="true" />
            <h2 className="text-lg font-bold text-ink">Pontuação</h2>
          </div>
          <dl className="mt-4 grid gap-3">
            {scoringRules.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="text-sm font-bold text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </article>

        <article className="card">
          <div className="flex items-center gap-2 text-ocean">
            <Scale size={20} aria-hidden="true" />
            <h2 className="text-lg font-bold text-ink">Multiplicador</h2>
          </div>
          <dl className="mt-4 grid gap-3">
            {multipliers.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="text-sm font-bold text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </article>

        <article className="card">
          <div className="flex items-center gap-2 text-coral">
            <Medal size={20} aria-hidden="true" />
            <h2 className="text-lg font-bold text-ink">Desempate</h2>
          </div>
          <ol className="mt-4 grid list-decimal gap-3 pl-5 text-sm text-muted">
            <li>Maior total de pontos.</li>
            <li>Mais placares cravados.</li>
            <li>Mais resultados certos.</li>
            <li>Nome em ordem alfabética.</li>
          </ol>
        </article>
      </section>
    </main>
  );
}
