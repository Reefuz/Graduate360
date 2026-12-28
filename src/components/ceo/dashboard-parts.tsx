import { DASHBOARD_PARTS } from "@/data/framework";

/** Section 10: the purpose of each dashboard part and the question it answers. */
export function DashboardParts() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr className="border-b border-white/8">
            <th className="py-2.5 pr-3 font-medium">Part</th>
            <th className="px-3 py-2.5 font-medium">Mainly for</th>
            <th className="py-2.5 pl-3 font-medium">The question it answers</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/6">
          {DASHBOARD_PARTS.map((p) => (
            <tr key={p.key}>
              <td className="py-3 pr-3 font-medium text-white"><span className="mr-2 font-mono text-sand">{p.key}.</span>{p.name}</td>
              <td className="px-3 py-3 text-muted-foreground">{p.audience}</td>
              <td className="py-3 pl-3 text-white/90">{p.question}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
